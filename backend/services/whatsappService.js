const GRAPH_VERSION = String(process.env.WHATSAPP_API_VERSION || "v22.0").trim();

function isConfigured() {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

async function sendTemplateMessage({ to, templateName, language = "en", parameters = [] }) {
  if (!isConfigured()) return { sent: false, skipped: true, reason: "WhatsApp Cloud API is not configured." };
  const rawPhone = String(to || "").replace(/\D/g, "");
  const phone = rawPhone.length === 10 ? "91" + rawPhone : rawPhone;
  if (!/^\d{10,15}$/.test(phone)) return { sent: false, skipped: true, reason: "A valid WhatsApp phone number is required." };
  if (!templateName) return { sent: false, skipped: true, reason: "An approved WhatsApp template name is required." };

  const response = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: phone,
        type: "template",
        template: {
          name: templateName,
          language: { code: language },
          ...(parameters.length ? {
            components: [{
              type: "body",
              parameters: parameters.map(text => ({ type: "text", text: String(text).slice(0, 1024) }))
            }]
          } : {})
        }
      })
    }
  );
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload?.error?.message || `WhatsApp API returned HTTP ${response.status}`);
    error.code = payload?.error?.code || "WHATSAPP_SEND_FAILED";
    throw error;
  }
  return { sent: true, messageId: payload?.messages?.[0]?.id || null };
}

async function sendAuthenticationOtp({ to, code }) {
  if (!isConfigured()) return { sent: false, skipped: true, reason: "WhatsApp Cloud API is not configured." };
  const digits = String(to || "").replace(/\\D/g, "");
  const phone = digits.length === 10 ? "91" + digits : digits;
  if (!/^91[6-9][0-9]{9}$/.test(phone)) return { sent: false, skipped: true, reason: "A valid Indian mobile number is required." };
  const templateName = String(process.env.WHATSAPP_OTP_TEMPLATE || "").trim();
  if (!templateName) return { sent: false, skipped: true, reason: "An approved WhatsApp authentication template is required." };
  const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", recipient_type: "individual", to: phone, type: "template",
      template: {
        name: templateName,
        language: { code: process.env.WHATSAPP_OTP_TEMPLATE_LANGUAGE || "en_US" },
        components: [
          { type: "body", parameters: [{ type: "text", text: String(code) }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: String(code) }] }
        ]
      }
    })
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(payload?.error?.message || `WhatsApp API returned HTTP ${response.status}`);
    error.code = payload?.error?.code || "WHATSAPP_SEND_FAILED";
    throw error;
  }
  return { sent: true, messageId: payload?.messages?.[0]?.id || null };
}

async function sendKamalConfirmation({ phone, name, reference }) {
  return sendTemplateMessage({
    to: phone,
    templateName: process.env.WHATSAPP_KAMAL_TEMPLATE || "ddcs_kamal_confirmation",
    language: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "hi",
    parameters: [name, reference]
  });
}

module.exports = { isConfigured, sendTemplateMessage, sendAuthenticationOtp, sendKamalConfirmation };
