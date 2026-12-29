// Mounts the API inside the UI5 dev server so UI and API share one port.
const express = require("express");
const { createRouter } = require("./app");
const { createDb } = require("./db");

module.exports = function () {
  const app = express();
  app.use("/api", createRouter(createDb(process.env.DB_FILE || "portal.db")));
  return app;
};
