const crypto = require("crypto");
const { db } = require("../services/database");
const { WhatsAppMessageStatus, WhatsAppOtp } = require("../models");

function verifySignature(rawBody, signature, appSecret) {
  if (!Buffer.isBuffer(rawBody) || !signature || !appSecret || !/^sha256=[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = "sha256=" + crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function registerWhatsAppWebhookController(router) {
  router.get("/api/webhooks/whatsapp", (req, res) => {
    const mode = req.query["hub.mode"];
    const challenge = req.query["hub.challenge"];
    const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN;
    if (mode === "subscribe" && verifyToken && req.query["hub.verify_token"] === verifyToken && typeof challenge === "string") return res.status(200).type("text/plain").send(challenge);
    return res.sendStatus(403);
  });

  router.post("/api/webhooks/whatsapp", async (req, res) => {
    if (!verifySignature(req.rawBody, req.get("x-hub-signature-256"), process.env.META_APP_SECRET)) return res.sendStatus(401);
    try {
      await db();
      const entries = Array.isArray(req.body?.entry) ? req.body.entry : [];
      const writes = [];
      for (const entry of entries) {
        for (const change of (entry.changes || [])) {
          for (const status of (change.value?.statuses || [])) {
            if (!status.id || !status.status) continue;
            const timestamp = Number(status.timestamp || 0);
            const eventKey = [status.id, status.status, timestamp, status.recipient_id || ""].join(":");
            const eventDate = timestamp ? new Date(timestamp * 1000) : new Date();
            writes.push(WhatsAppOtp.updateOne({ messageId: String(status.id) }, { $set: { messageStatus: String(status.status), messageStatusAt: eventDate } }));
            writes.push(WhatsAppMessageStatus.updateOne(
              { eventKey },
              { $setOnInsert: {
                eventKey, messageId: String(status.id), recipientId: String(status.recipient_id || ""),
                status: String(status.status), timestamp: eventDate,
                errors: Array.isArray(status.errors) ? status.errors.map(e => ({ code: e.code, title: e.title, message: e.message })) : []
              } },
              { upsert: true }
            ));
          }
        }
      }
      if (writes.length) await Promise.all(writes);
      return res.sendStatus(200);
    } catch (error) {
      console.error("WhatsApp webhook processing failed:", error.name);
      return res.sendStatus(500);
    }
  });
}

module.exports = { registerWhatsAppWebhookController, verifySignature };
