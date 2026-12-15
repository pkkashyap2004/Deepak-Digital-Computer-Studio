const express = require("express");
const { registerApiController } = require("../controllers/apiController");

function registerRoutes() {
  const router = express.Router();
  registerApiController(router);
  return router;
}

module.exports = { registerRoutes };
