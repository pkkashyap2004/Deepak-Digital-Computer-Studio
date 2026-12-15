# DDCS Phase 1 — Authentication and Security

## WhatsApp OTP API

- `POST /api/auth/whatsapp/request` — accepts `{ phone, name? }`; normalizes Indian numbers, enforces 60-second resend cooldown and 5 requests per hour, stores an HMAC-SHA256 OTP hash, and requests a Meta authentication-template send.
- `POST /api/auth/whatsapp/verify` — accepts `{ phone, code }`; expires after five minutes, permits at most five attempts, consumes the code on success, and returns the existing DDCS JWT response shape.
- New phone-only users receive an internal `@accounts.ddcs.invalid` email alias because the existing User schema requires a unique email. This is not a customer email address. Do not send mail to it.
- `POST /api/auth/whatsapp/link/request` and `POST /api/auth/whatsapp/link/verify` let an already authenticated customer link a WhatsApp number to their existing account. The number must be verified and cannot be linked to a different account.

## WhatsApp webhook

- `GET /api/webhooks/whatsapp` performs Meta's `hub.challenge` verification using `WHATSAPP_WEBHOOK_VERIFY_TOKEN`.
- `POST /api/webhooks/whatsapp` validates `X-Hub-Signature-256` against the exact raw request body and `META_APP_SECRET`, then stores message status events idempotently by event key.
- The endpoint records status callbacks and updates the matching OTP record when its message ID is known; it does not treat API acceptance as proof of delivery.

## Required environment

- `JWT_SECRET` — strong random secret, minimum 32 bytes recommended.
- `OTP_SECRET` — a different strong random secret.
- `WHATSAPP_ACCESS_TOKEN` — Meta Cloud API token.
- `WHATSAPP_PHONE_NUMBER_ID` — sending phone number ID.
- `WHATSAPP_OTP_TEMPLATE` — approved Meta AUTHENTICATION template using a COPY_CODE OTP button.
- `WHATSAPP_OTP_TEMPLATE_LANGUAGE` — approved template language, e.g. `en_US`.
- `WHATSAPP_API_VERSION` — supported Graph API version.
- `META_APP_SECRET` — Meta app secret used to validate webhook signatures.
- `WHATSAPP_WEBHOOK_VERIFY_TOKEN` — private random webhook verification token.

## Meta authentication template

Create/approve an AUTHENTICATION template with BODY, FOOTER expiry, and a COPY_CODE OTP button. Sending the template requires the OTP as a body text parameter and again as the URL button parameter (index 0). Confirm the actual approved template name and language before enabling production traffic.

## Manual release checks

1. Configure the environment variables in Vercel Preview (not Production) and redeploy.
2. Configure Meta callback URL as `https://<preview-host>/api/webhooks/whatsapp`; subscribe the WhatsApp Business Account to the `messages` field.
3. Verify webhook handshake, then send a real test OTP to an opted-in test number.
4. Test invalid/expired/reused OTP, resend cooldown, hourly cap and five wrong attempts.
5. Verify delivered/read/failed status events appear in the WhatsAppMessageStatus collection.
6. Test password login and email OTP regression.
7. Only after acceptance, decide whether to promote to production.

## Important limitation

Rate limits are enforced per phone in MongoDB. Add edge/IP-level rate limiting at the hosting layer before broad public release to reduce distributed abuse. The existing SPA continues to store its seven-day bearer JWT in localStorage for compatibility; migrate to Secure, HttpOnly, SameSite cookies (with CSRF protection and a revocation strategy) as a separate session-hardening task. This implementation deliberately does not claim Meta delivery until a signed status callback is received.
