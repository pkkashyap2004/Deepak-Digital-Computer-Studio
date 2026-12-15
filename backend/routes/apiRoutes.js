const express = require("express");
const { registerApiController } = require("../controllers/apiController");
const { registerKamalController } = require("../controllers/kamalController");
const { registerAuthController } = require("../controllers/authController");
const { registerWhatsAppAuthController } = require("../controllers/whatsappAuthController");
const { registerWhatsAppWebhookController } = require("../controllers/whatsappWebhookController");
const { registerContactController } = require("../controllers/contactController");
const { registerProductController } = require("../controllers/productController");
const { registerAccountController } = require("../controllers/accountController");

function registerRoutes() {
  const router = express.Router();
  registerApiController(router);
  registerKamalController(router);
  registerAuthController(router);
  registerWhatsAppAuthController(router);
  registerWhatsAppWebhookController(router);
  registerContactController(router);
  registerProductController(router);
  registerAccountController(router);
  return router;
}

module.exports = { registerRoutes };
