const express = require("express");
const { registerApiController } = require("../controllers/apiController");
const { registerKamalController } = require("../controllers/kamalController");
const { registerAuthController } = require("../controllers/authController");

function registerRoutes() {
  const router = express.Router();
  registerApiController(router);
  registerKamalController(router);
  registerAuthController(router);
  return router;
}

module.exports = { registerRoutes };
