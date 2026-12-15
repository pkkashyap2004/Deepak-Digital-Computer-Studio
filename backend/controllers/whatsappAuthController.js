const crypto = require("crypto");
const { db } = require("../services/database");
const { User, WhatsAppOtp } = require("../models");
const { token, auth } = require("../middleware/auth");
const { sendAuthenticationOtp } = require("../services/whatsappService");

const PHONE_RE = /^91[6-9][0-9]{9}$/;
const OTP_TTL_MS = 5 * 60 * 1000;
const RESEND_MS = 60 * 1000;
const WINDOW_MS = 60 * 60 * 1000;
const MAX_REQUESTS = 5;
const MAX_ATTEMPTS = 5;

function normalizeIndianPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  const phone = digits.length === 10 ? "91" + digits : digits;
  return PHONE_RE.test(phone) ? phone : null;
}
function hashOtp(phone, code) {
  return crypto.createHmac("sha256", process.env.OTP_SECRET)
    .update(phone + ":" + code).digest("hex");
}
function safeEqualHex(a, b) {
  const left = Buffer.from(String(a || ""), "hex");
  const right = Buffer.from(String(b || ""), "hex");
  return left.length === right.length && left.length > 0 && crypto.timingSafeEqual(left, right);
}
function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email && !String(user.email).endsWith(".invalid") ? user.email : null, phone: user.phone || null, phoneVerified: !!user.phoneVerified, role: user.role };
}

function registerWhatsAppAuthController(router) {
  router.post("/api/auth/whatsapp/request", async (req, res) => {
    try {
      if (!process.env.JWT_SECRET || !process.env.OTP_SECRET) return res.status(503).json({ message: "WhatsApp sign-in security is not configured." });
      if (!process.env.WHATSAPP_OTP_TEMPLATE) return res.status(503).json({ message: "Set WHATSAPP_OTP_TEMPLATE to your approved Meta authentication template." });
      const phone = normalizeIndianPhone(req.body?.phone);
      const name = String(req.body?.name || "").trim();
      if (!phone) return res.status(400).json({ message: "Enter a valid Indian mobile number." });
      if (name.length > 100) return res.status(400).json({ message: "Name must be 100 characters or fewer." });
      await db();
      const now = new Date();
      const prior = await WhatsAppOtp.findOne({ phone });
      if (prior && now.getTime() - new Date(prior.lastSentAt).getTime() < RESEND_MS) return res.status(429).json({ message: "Please wait 60 seconds before requesting another code." });
      const inWindow = prior && now.getTime() - new Date(prior.windowStartedAt).getTime() < WINDOW_MS;
      if (inWindow && Number(prior.requestsInWindow || 0) >= MAX_REQUESTS) return res.status(429).json({ message: "Too many codes requested. Try again in about an hour." });

      const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
      const codeHash = hashOtp(phone, code);
      const windowStartedAt = inWindow ? prior.windowStartedAt : now;
      const requestsInWindow = inWindow ? Number(prior.requestsInWindow || 0) + 1 : 1;
      await WhatsAppOtp.findOneAndUpdate({ phone }, { $set: {
        phone, name: name || prior?.name || "", purpose: "login", userId: null, codeHash,
        codeExpiresAt: new Date(now.getTime() + OTP_TTL_MS),
        expiresAt: new Date(now.getTime() + 2 * WINDOW_MS),
        lastSentAt: now, windowStartedAt, requestsInWindow, attempts: 0
      } }, { upsert: true, new: true, setDefaultsOnInsert: true });

      try {
        const sent = await sendAuthenticationOtp({ to: phone, code });
        if (!sent.sent) throw new Error(sent.reason || "WhatsApp OTP could not be sent.");
        await WhatsAppOtp.updateOne({ phone, codeHash }, { $set: { messageId: sent.messageId || null } });
        return res.json({ success: true, message: "If this number can receive DDCS verification messages, a code has been sent.", expiresInSeconds: OTP_TTL_MS / 1000, retryAfterSeconds: RESEND_MS / 1000 });
      } catch (sendError) {
        await WhatsAppOtp.deleteOne({ phone, codeHash }).catch(() => {});
        console.error("WhatsApp OTP delivery request failed:", sendError.code || sendError.name);
        return res.status(502).json({ message: "WhatsApp could not accept the verification message. Check the approved authentication template and Meta configuration, then try again." });
      }
    } catch (error) {
      console.error("WhatsApp OTP request failed:", error.name);
      return res.status(500).json({ message: "Could not request a WhatsApp code right now." });
    }
  });

  router.post("/api/auth/whatsapp/verify", async (req, res) => {
    try {
      if (!process.env.JWT_SECRET || !process.env.OTP_SECRET) return res.status(503).json({ message: "WhatsApp sign-in security is not configured." });
      const phone = normalizeIndianPhone(req.body?.phone);
      const code = String(req.body?.code || "").trim();
      if (!phone || !/^[0-9]{6}$/.test(code)) return res.status(400).json({ message: "Enter a valid mobile number and six-digit code." });
      await db();
      const record = await WhatsAppOtp.findOne({ phone });
      if (!record || record.purpose !== "login" || !record.codeHash || new Date(record.codeExpiresAt).getTime() <= Date.now()) return res.status(400).json({ message: "That code has expired or is no longer valid. Request a new code." });
      if (Number(record.attempts || 0) >= MAX_ATTEMPTS) return res.status(429).json({ message: "Too many incorrect attempts. Request a new code." });
      const expected = hashOtp(phone, code);
      if (!safeEqualHex(record.codeHash, expected)) {
        record.attempts = Number(record.attempts || 0) + 1;
        if (record.attempts >= MAX_ATTEMPTS) { record.codeHash = ""; record.codeExpiresAt = new Date(0); }
        await record.save();
        return res.status(record.attempts >= MAX_ATTEMPTS ? 429 : 400).json({ message: record.attempts >= MAX_ATTEMPTS ? "Too many incorrect attempts. Request a new code." : "Incorrect code. Please try again." });
      }

      let user = await User.findOne({ phone, phoneVerified: true });
      if (!user) {
        // Phone-only accounts use a non-deliverable internal alias until the customer adds and verifies an email.
        user = await User.create({
          name: String(record.name || req.body?.name || "DDCS Customer").trim().slice(0, 100) || "DDCS Customer",
          email: "wa-" + phone + "@accounts.ddcs.invalid",
          phone, phoneVerified: true, passwordHash: null, role: "customer"
        });
      }
      record.codeHash = "";
      record.codeExpiresAt = new Date(0);
      await record.save();
      return res.json({ token: token(user), user: publicUser(user) });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ message: "This mobile number is already linked to another account. Sign in using that account or contact support." });
      console.error("WhatsApp OTP verification failed:", error.name);
      return res.status(500).json({ message: "Could not verify this code right now." });
    }
  });
  router.post("/api/auth/whatsapp/link/request", auth, async (req, res) => {
    try {
      if (!process.env.JWT_SECRET || !process.env.OTP_SECRET || !process.env.WHATSAPP_OTP_TEMPLATE) return res.status(503).json({ message: "WhatsApp account linking is not configured." });
      const phone = normalizeIndianPhone(req.body?.phone);
      if (!phone) return res.status(400).json({ message: "Enter a valid Indian mobile number." });
      await db();
      const owner = await User.findOne({ phone, phoneVerified: true });
      if (owner && String(owner._id) !== String(req.user.id)) return res.status(409).json({ message: "This mobile number is already linked to another account." });
      const now = new Date();
      const prior = await WhatsAppOtp.findOne({ phone });
      if (prior && now.getTime() - new Date(prior.lastSentAt).getTime() < RESEND_MS) return res.status(429).json({ message: "Please wait 60 seconds before requesting another code." });
      const inWindow = prior && now.getTime() - new Date(prior.windowStartedAt).getTime() < WINDOW_MS;
      if (inWindow && Number(prior.requestsInWindow || 0) >= MAX_REQUESTS) return res.status(429).json({ message: "Too many codes requested. Try again in about an hour." });
      const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
      const codeHash = hashOtp(phone, code);
      await WhatsAppOtp.findOneAndUpdate({ phone }, { $set: {
        phone, name: "", purpose: "link", userId: String(req.user.id), codeHash,
        codeExpiresAt: new Date(now.getTime() + OTP_TTL_MS),
        expiresAt: new Date(now.getTime() + 2 * WINDOW_MS),
        lastSentAt: now, windowStartedAt: inWindow ? prior.windowStartedAt : now,
        requestsInWindow: inWindow ? Number(prior.requestsInWindow || 0) + 1 : 1, attempts: 0
      } }, { upsert: true, new: true, setDefaultsOnInsert: true });
      const sent = await sendAuthenticationOtp({ to: phone, code });
      if (!sent.sent) throw new Error(sent.reason || "WhatsApp send was not accepted.");
      await WhatsAppOtp.updateOne({ phone, codeHash }, { $set: { messageId: sent.messageId || null } });
      return res.json({ success: true, message: "A verification code was sent to your WhatsApp number.", expiresInSeconds: OTP_TTL_MS / 1000 });
    } catch (error) {
      console.error("WhatsApp link OTP request failed:", error.code || error.name);
      return res.status(502).json({ message: "Could not send the account-link verification code." });
    }
  });

  router.post("/api/auth/whatsapp/link/verify", auth, async (req, res) => {
    try {
      const phone = normalizeIndianPhone(req.body?.phone);
      const code = String(req.body?.code || "").trim();
      if (!phone || !/^[0-9]{6}$/.test(code)) return res.status(400).json({ message: "Enter a valid mobile number and six-digit code." });
      await db();
      const record = await WhatsAppOtp.findOne({ phone });
      if (!record || record.purpose !== "link" || record.userId !== String(req.user.id) || !record.codeHash || new Date(record.codeExpiresAt).getTime() <= Date.now()) return res.status(400).json({ message: "That account-link code is expired or invalid. Request a new code." });
      if (Number(record.attempts || 0) >= MAX_ATTEMPTS) return res.status(429).json({ message: "Too many incorrect attempts. Request a new code." });
      if (!safeEqualHex(record.codeHash, hashOtp(phone, code))) {
        record.attempts = Number(record.attempts || 0) + 1;
        if (record.attempts >= MAX_ATTEMPTS) { record.codeHash = ""; record.codeExpiresAt = new Date(0); }
        await record.save();
        return res.status(record.attempts >= MAX_ATTEMPTS ? 429 : 400).json({ message: "Incorrect verification code." });
      }
      const other = await User.findOne({ phone, phoneVerified: true, _id: { $ne: req.user.id } });
      if (other) return res.status(409).json({ message: "This mobile number is already linked to another account." });
      const user = await User.findByIdAndUpdate(req.user.id, { $set: { phone, phoneVerified: true } }, { new: true, runValidators: true });
      if (!user) return res.status(404).json({ message: "Account not found." });
      record.codeHash = ""; record.codeExpiresAt = new Date(0); await record.save();
      return res.json({ success: true, user: publicUser(user) });
    } catch (error) {
      console.error("WhatsApp account linking failed:", error.name);
      return res.status(500).json({ message: "Could not link this WhatsApp number right now." });
    }
  });

}

module.exports = { registerWhatsAppAuthController, normalizeIndianPhone };
