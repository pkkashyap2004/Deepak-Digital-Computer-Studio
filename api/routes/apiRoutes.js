const express = require("express");
const { registerApiController } = require("../controllers/apiController");
const { registerKamalController } = require("../controllers/kamalController");

function registerRoutes() {
  const router = express.Router();
  registerApiController(router);
  registerKamalController(router);
  return router;
}

module.exports = { registerRoutes };
