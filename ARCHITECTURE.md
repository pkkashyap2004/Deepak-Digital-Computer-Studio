# DDCS application architecture

This branch is the staged MERN/MVC modernization of the existing DDCS site. It preserves current public content, API contracts, candidate intake, payment integration, and deployment entry points while introducing clearer boundaries.

## Stack
- Frontend: React + Vite (`client/`)
- Backend: Node.js + Express (`api/`)
- Database: MongoDB Atlas + Mongoose
- Integrations: PayPal hosted checkout, Resend email, optional Meta WhatsApp Cloud API

## Frontend structure
- `client/src/main.jsx`: Vite/React bootstrap only.
- `client/src/pages/StorePage.jsx`: storefront page composition.
- `client/src/pages/KamalYojanaPage.jsx`: scheme information and candidate intake page.
- `client/src/components/ErrorBoundary.jsx`: reusable application error boundary.
- `client/src/models/storeModel.js`: cart persistence and currency helpers.
- `client/src/styles.css` and `client/src/KamalYojana.css`: responsive styles.

## Backend structure
- `server.js`: Express server process entry point.
- `api/index.js`: Express app and security middleware.
- `backend/routes/apiRoutes.js`: Express router composition and feature route registration.
- `backend/controllers/apiController.js`: request handlers and validation.
- `backend/models/index.js`: Mongoose schemas and models.
- `backend/middleware/auth.js`: JWT and admin authorization.
- `backend/services/`: database connection, catalogue seeding, email and WhatsApp integrations.

## Candidate WhatsApp workflow
1. Candidate submits the DDCS intake form and separately opts in to WhatsApp updates.
2. Express validates and saves the application in MongoDB.
3. If opt-in is true, the WhatsApp service submits an approved template with applicant name and DDCS reference.
4. Notification errors are logged and do not roll back the saved application.

WhatsApp requires a Meta Business setup, phone-number ID, access token, and an approved template. The DDCS form is not an official government application or approval.

## Local development
- Install root dependencies: `npm install`
- Install frontend dependencies: `npm --prefix client install`
- Configure `.env.example` values in your local environment.
- Start backend + Vite: `npm run dev`
- Build frontend: `npm --prefix client run build`

## Release safety
Work on this feature branch and its preview deployment only. Do not merge or deploy production until build, API, checkout, auth, forms, WhatsApp opt-in behavior, and responsive navigation are verified.
