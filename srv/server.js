const express = require("express");
const { createRouter } = require("./app");
const { createDb } = require("./db");

const app = express();
app.use("/api", createRouter(createDb(process.env.DB_FILE || "portal.db")));
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API on http://localhost:${port}/api/leaves`));
