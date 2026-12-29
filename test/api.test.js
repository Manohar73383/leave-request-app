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
const leave = { from_date: "2027-01-10", to_date: "2027-01-12", reason: "Family function", leave_type: "CASUAL" };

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

test("balances count pending and approved days", async () => {
  const [casual] = await (await call("/balances?year=2027", "GET", null, asha)).json();
  assert.deepStrictEqual([casual.used, casual.remaining], [3, 9]);
});

test("refuses more days than the balance, and unknown types", async () => {
  const long = { ...leave, from_date: "2027-03-01", to_date: "2027-03-10" };
  assert.strictEqual((await call("/leaves", "POST", long, asha)).status, 409);
  assert.strictEqual((await call("/leaves", "POST", { ...long, leave_type: "HOLIDAY" }, asha)).status, 400);
  assert.strictEqual((await call("/leaves", "POST", { ...long, leave_type: "EARNED" }, asha)).status, 201);
});

test("a rejected request gives the days back", async () => {
  const request = { from_date: "2027-05-01", to_date: "2027-05-04", reason: "Fever", leave_type: "SICK" };
  const { id } = await (await call("/leaves", "POST", request, asha)).json();
  await call(`/leaves/${id}`, "PATCH", { status: "REJECTED" }, meera);
  const balances = await (await call("/balances?year=2027", "GET", null, asha)).json();
  assert.strictEqual(balances.find((b) => b.type === "SICK").remaining, 10);
});

test("one request cannot cross two years", async () => {
  const request = { ...leave, from_date: "2027-12-30", to_date: "2028-01-02" };
  assert.strictEqual((await call("/leaves", "POST", request, asha)).status, 400);
});

test("only a manager gets the dashboard, with totals", async () => {
  assert.strictEqual((await call("/dashboard?year=2027", "GET", null, asha)).status, 403);
  const data = await (await call("/dashboard?year=2027", "GET", null, meera)).json();
  assert.strictEqual(data.byType.find((row) => row.label === "Casual leave").value, 3);
  assert.deepStrictEqual(data.byEmployee.map((row) => [row.label, row.value]), [["Asha", 3]]);
  assert.strictEqual(data.byStatus.find((row) => row.label === "Rejected").value, 1);
});
