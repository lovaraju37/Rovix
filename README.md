# Rovix deployment

Rovix uses a Vite/React frontend and an Express/MongoDB API. The supported deployment setup is Vercel for the frontend and Render for the API.

## 1. Deploy the API to Render

1. Create a Render Blueprint from this repository; Render will read [`render.yaml`](./render.yaml) and use `server/` as the service root.
2. Set `MONGODB_URI` to the production MongoDB connection string.
3. Set `EMAIL_FROM` and `EMAIL_APP_PASSWORD` to the Gmail account and app password used for verification emails.
4. Deploy the service and note its public URL, for example `https://rovix-api.onrender.com`.

Render generates `JWT_SECRET` for the service. `PORT` is assigned by Render.

## 2. Deploy the frontend to Vercel

1. Import the repository and set the Vercel project Root Directory to `client`.
2. Set the build command to `npm run build` and the output directory to `dist`.
3. Add `VITE_API_URL` with the API URL plus `/api`, for example `https://rovix-api.onrender.com/api`.
4. Deploy and note the production frontend origin, for example `https://rovix.vercel.app`.

[`client/vercel.json`](./client/vercel.json) rewrites client-side routes to `index.html`. The build fails if `VITE_API_URL` is missing.

## 3. Finish API configuration

In the Render service environment, set `CORS_ORIGIN` to the exact Vercel origin, including `https://` and without a trailing slash. Multiple allowed origins can be comma-separated. Redeploy the API after changing the value.

For local development, copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`, then replace the MongoDB and email placeholders. Keep real credentials in provider environment settings or local ignored `.env` files; do not commit them.

The API health check is available at `/health`. MongoDB must be connected for it to return HTTP 200.

## Deployment notes

- Use Node.js 22.12.0 or newer for both services.
- Configure MongoDB Atlas network access so the Render service can connect.
- Pending email registrations are stored in memory for up to 10 minutes. They are lost on API restarts, so a user may need to request a new verification code after a restart. Keep the API at one instance until pending registration state is moved to persistent storage.
