const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const { verifySignature } = require("../controllers/whatsappWebhookController");
const { normalizeIndianPhone } = require("../controllers/whatsappAuthController");

test("normalizes valid Indian mobile numbers", () => {
  assert.equal(normalizeIndianPhone("9876543210"), "919876543210");
  assert.equal(normalizeIndianPhone("+91 98765 43210"), "919876543210");
  assert.equal(normalizeIndianPhone("12345"), null);
});

test("accepts valid Meta HMAC signature and rejects tampering", () => {
  const body = Buffer.from(JSON.stringify({ object: "whatsapp_business_account" }));
  const secret = "test-app-secret";
  const signature = "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");
  assert.equal(verifySignature(body, signature, secret), true);
  assert.equal(verifySignature(Buffer.from(body.toString() + " "), signature, secret), false);
  assert.equal(verifySignature(body, signature, ""), false);
});
