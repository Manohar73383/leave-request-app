const { test, before, after } = require("node:test");
const assert = require("node:assert");
const express = require("express");
const { createRouter } = require("../srv/app");
const { createDb } = require("../srv/db");

let server, base, asha, ravi, meera;

const call = (path, method = "GET", body, token) =>
  fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
  });
const login = async (username) =>
  (await (await call("/login", "POST", { username, password: "demo123" })).json()).token;
const leave = { from_date: "2027-01-10", to_date: "2027-01-12", reason: "Family function" };

before(async () => {
  const app = express();
  app.use("/api", createRouter(createDb()));
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${server.address().port}/api`;
  [asha, ravi, meera] = await Promise.all(["asha", "ravi", "meera"].map(login));
});
after(() => server.close());

test("refuses a wrong password", async () => {
  const res = await call("/login", "POST", { username: "asha", password: "nope" });
  assert.strictEqual(res.status, 401);
});

test("needs a token", async () => {
  assert.strictEqual((await call("/leaves")).status, 401);
});

test("creates a pending request for the logged-in user", async () => {
  const res = await call("/leaves", "POST", { ...leave, user_id: 2 }, asha);
  assert.strictEqual(res.status, 201);
  const created = await res.json();
  assert.strictEqual(created.employee, "Asha");
  assert.strictEqual(created.status, "PENDING");
});

test("rejects overlapping dates and bad input", async () => {
  assert.strictEqual((await call("/leaves", "POST", leave, asha)).status, 409);
  assert.strictEqual((await call("/leaves", "POST", { ...leave, from_date: "2027-02-30" }, asha)).status, 400);
  assert.strictEqual((await call("/leaves", "POST", { ...leave, to_date: "2027-01-01" }, asha)).status, 400);
});

test("employees see only their own requests, managers see all", async () => {
  assert.strictEqual((await (await call("/leaves", "GET", null, ravi)).json()).length, 0);
  assert.strictEqual((await (await call("/leaves", "GET", null, meera)).json()).length, 1);
});

test("only a manager can decide, and only once", async () => {
  assert.strictEqual((await call("/leaves/1", "PATCH", { status: "APPROVED" }, asha)).status, 403);
  assert.strictEqual((await call("/leaves/1", "PATCH", { status: "APPROVED" }, meera)).status, 200);
  assert.strictEqual((await call("/leaves/1", "PATCH", { status: "REJECTED" }, meera)).status, 404);
});

test("a manager cannot approve their own request", async () => {
  const own = await (await call("/leaves", "POST", leave, meera)).json();
  assert.strictEqual((await call(`/leaves/${own.id}`, "PATCH", { status: "APPROVED" }, meera)).status, 404);
});

test("logout ends the session", async () => {
  assert.strictEqual((await call("/logout", "POST", null, ravi)).status, 200);
  assert.strictEqual((await call("/leaves", "GET", null, ravi)).status, 401);
});
