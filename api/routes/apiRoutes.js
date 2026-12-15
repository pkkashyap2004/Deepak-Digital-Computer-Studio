const express = require("express");
const { registerApiController } = require("../controllers/apiController");
const { registerKamalController } = require("../controllers/kamalController");
const { registerAuthController } = require("../controllers/authController");
const { registerContactController } = require("../controllers/contactController");
const { registerProductController } = require("../controllers/productController");

function registerRoutes() {
  const router = express.Router();
  registerApiController(router);
  registerKamalController(router);
  registerAuthController(router);
  registerContactController(router);
  registerProductController(router);
  return router;
}

module.exports = { registerRoutes };
