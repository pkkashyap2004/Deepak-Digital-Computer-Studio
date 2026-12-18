# Deepak Digital Computer Studio — MERN Commerce

A production-oriented e-commerce foundation for Deepak Digital Computer Studio using MongoDB, Express, React and Node.js.

## Included
- Existing responsive storefront and full-site search across pages, sections, product names, categories, descriptions and offers
- Product category filters, sorting and animated card/section interactions
- MongoDB product/order models and catalog seed data
- Cart and PayPal hosted checkout flow
- JWT password authentication and optional email OTP authentication
- Resend transactional email adapter
- Site visit counter and recorded product rating/review summary endpoints
- Vercel-ready React + Express deployment
- Backend MVC-style separation into models, controllers, routes, middleware and services

## Local development
Install the root and client dependencies with `npm install` and `npm --prefix client install`. Create a root `.env` with `MONGODB_URI`, `JWT_SECRET` and `OTP_SECRET`, and make sure MongoDB is reachable. Start the API and frontend together with `npm run dev`; the Vite development server proxies `/api` requests to the Express API on port 5000. The storefront shows starter products if the live catalogue is unavailable, but checkout requires live inventory.

## Email OTP setup
Configure these environment variables in the deployment environment:
- `MONGODB_URI`: MongoDB Atlas connection string
- `JWT_SECRET`: a long random secret used to sign sessions
- `OTP_SECRET`: a separate long random secret used to hash OTP codes
- `RESEND_API_KEY`: API key from Resend
- `FROM_EMAIL`: sender address allowed by your Resend account
- `CONTACT_EMAIL`: optional destination for contact form notifications

The email OTP expires after 10 minutes, allows at most five verification attempts, enforces a 60-second resend cooldown and limits requests to five per email per hour. OTP hashes and throttle data are stored in MongoDB, with expired records removed using a TTL index.

Resend currently advertises a free transactional tier with up to 3,000 emails per month and 100 per day. The provider can change its limits. For sending to real customers, verify a sender domain in Resend and set `FROM_EMAIL` to that verified address. The `onboarding@resend.dev` value is intended for testing and may be restricted to verified test recipients. Never commit API keys.

## Deployment and verification
The website's existing frontend entry point, `server.js`, `backend/app.js` Express entry point with a single `api/index.js` Vercel adapter, Vercel rewrites and current UI theme are preserved. This feature branch must pass the frontend production build and functional checks for search, catalogue visibility, mobile navigation, OTP, existing login, contact forms and checkout before it is merged or deployed.

Build with `npm run build`; the React output is `client/dist`.

Never commit real API keys or database credentials.


## WhatsApp Cloud API confirmation
The backend includes an optional WhatsApp Cloud API template sender for Kamal Yojana candidate intake. It sends only when the applicant explicitly checks the separate WhatsApp-notification consent box. Configure `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_API_VERSION`, `WHATSAPP_KAMAL_TEMPLATE` and `WHATSAPP_TEMPLATE_LANGUAGE` in the backend environment. Create and get Meta approval for a WhatsApp message template named `ddcs_kamal_confirmation` with two body placeholders in this order: applicant name, DDCS reference. Set the language code to the approved template language. The form is a DDCS assistance-intake form, not a government application or approval. Message delivery is best-effort: a WhatsApp provider failure does not discard a successfully saved application. Never commit access tokens.
