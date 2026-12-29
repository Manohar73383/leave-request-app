const { test, before, after } = require("node:test");
const assert = require("node:assert");
const express = require("express");
const { createRouter } = require("../srv/app");
const { createDb } = require("../srv/db");
const { seedDemoData } = require("../srv/seed");

let server, base, asha, ravi, meera;
const call = (path, method = "GET", body, token) =>
  fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
  });
const login = async (username) =>
  (await (await call("/login", "POST", { username, password: "demo123" })).json()).token;
const claim = { expense_date: "2026-01-15", category: "FOOD", amount: 450.75, description: "Team lunch" };

before(async () => {
  const app = express();
  app.use("/api", createRouter(createDb()));
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://localhost:${server.address().port}/api`;
  [asha, ravi, meera] = await Promise.all(["asha", "ravi", "meera"].map(login));
});
after(() => server.close());

test("saves a claim with the exact amount", async () => {
  const res = await call("/expenses", "POST", claim, asha);
  assert.strictEqual(res.status, 201);
  assert.strictEqual((await res.json()).amount, 450.75);
});

test("refuses bad claims", async () => {
  for (const bad of [{ amount: 0 }, { amount: "abc" }, { amount: 200000 }, { category: "X" }, { expense_date: "2999-01-01" }]) {
    assert.strictEqual((await call("/expenses", "POST", { ...claim, ...bad }, asha)).status, 400);
  }
});

test("employees see only their own claims", async () => {
  assert.strictEqual((await (await call("/expenses", "GET", null, ravi)).json()).length, 0);
  assert.strictEqual((await (await call("/expenses", "GET", null, meera)).json()).length, 1);
});

test("only a manager can decide a claim", async () => {
  assert.strictEqual((await call("/expenses/1", "PATCH", { status: "APPROVED" }, asha)).status, 403);
  assert.strictEqual((await call("/expenses/1", "PATCH", { status: "APPROVED" }, meera)).status, 200);
});

test("demo data is added only once", () => {
  const db = createDb();
  seedDemoData(db);
  seedDemoData(db);
  assert.strictEqual(db.prepare("SELECT COUNT(*) AS n FROM leave_request").get().n, 3);
});
