const { test, before, after } = require("node:test");
const assert = require("node:assert");
const express = require("express");
const { createRouter } = require("../srv/app");
const { createDb } = require("../srv/db");

let server, base;
before(async () => {
  const app = express();
  app.use("/api", createRouter(createDb()));
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${server.address().port}/api/leaves`;
});
after(() => server.close());

const send = (url, method, body) =>
  fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const leave = { employee: "Asha", from_date: "2027-01-10", to_date: "2027-01-12", reason: "Family function" };

test("creates a pending request", async () => {
  const res = await send(base, "POST", leave);
  assert.strictEqual(res.status, 201);
  assert.strictEqual((await res.json()).status, "PENDING");
});

test("rejects overlapping dates", async () => {
  assert.strictEqual((await send(base, "POST", leave)).status, 409);
});

test("rejects bad input", async () => {
  assert.strictEqual((await send(base, "POST", { ...leave, from_date: "2027-02-30" })).status, 400);
  assert.strictEqual((await send(base, "POST", { ...leave, to_date: "2027-01-01" })).status, 400);
});

test("approves only once", async () => {
  assert.strictEqual((await send(`${base}/1`, "PATCH", { status: "APPROVED" })).status, 200);
  assert.strictEqual((await send(`${base}/1`, "PATCH", { status: "REJECTED" })).status, 404);
});
