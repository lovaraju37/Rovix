# Rovix deployment

Rovix uses a Vite/React frontend and an Express/MongoDB API. The supported deployment setup is Vercel for the frontend and Render for the API.

## 1. Deploy the API to Render

1. Create a Render Blueprint from this repository; Render will read [`render.yaml`](./render.yaml) and use `server/` as the service root.
2. Set `MONGODB_URI` to the production MongoDB connection string.
3. Set `EMAIL_FROM` and `EMAIL_APP_PASSWORD` to the Gmail account and app password used for verification emails.
4. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` from your Cloudinary dashboard to enable community icon and backdrop uploads. Keep the API secret only in Render, never in the frontend.
5. Deploy the service and note its public URL, for example `https://rovix-api.onrender.com`.

Render generates `JWT_SECRET` for the service. `PORT` is assigned by Render.

## 2. Deploy the frontend to Vercel

1. Import the repository and set the Vercel project Root Directory to `client`.
2. Set the build command to `npm run build` and the output directory to `dist`.
3. Add `VITE_API_URL` with your Render API URL, for example `https://rovix-backend-2dik.onrender.com/api`. The frontend appends `/api` if it is omitted.
4. Deploy and note the production frontend origin, for example `https://rovix.vercel.app`.

[`client/vercel.json`](./client/vercel.json) rewrites client-side routes to `index.html`. The build fails if `VITE_API_URL` is missing.

## 3. Finish API configuration

The Render Blueprint allows the current frontend origin, `https://rovix-hazel.vercel.app`. If the Vercel domain changes, update `CORS_ORIGIN` in `render.yaml` to the exact origin (including `https://`, without a trailing slash) and redeploy the API. Multiple allowed origins can be comma-separated.

For local development, set `VITE_API_URL=http://localhost:5000/api` in `client/.env`. Configure `server/.env` with `MONGODB_URI`, `JWT_SECRET`, `EMAIL_FROM`, `EMAIL_APP_PASSWORD`, and `CORS_ORIGIN=http://localhost:5173`. Set the Cloudinary credentials there as well to test community image uploads locally. Keep real credentials in provider environment settings or local ignored `.env` files; do not commit them.

The API health check is available at `/health`. MongoDB must be connected for it to return HTTP 200.

## Deployment notes

- Use Node.js 22.12.0 or newer for both services.
- Configure MongoDB Atlas network access so the Render service can connect.
- Pending email registrations are stored in memory for up to 10 minutes. They are lost on API restarts, so a user may need to request a new verification code after a restart. Keep the API at one instance until pending registration state is moved to persistent storage.
