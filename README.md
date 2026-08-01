# Dawn's Cookies — Backend

A small Express API that:
- Receives order submissions from `order.html` and saves them to a database
- Receives suggestion submissions from `contact.html` and saves them
- Emails you a notification for each one
- Serves a password-protected dashboard at `/dashboard` where you can view everything

This README walks through every setup step, in order. It's written assuming
you've never done this before — skip ahead if something's already familiar.

---

## How the pieces fit together

```
Browser (order.html)  --POST-->  Express API  --insert-->  Supabase (Postgres)
                                       |
                                       +--email-->  Resend --> your inbox

You, later  --login-->  /dashboard (Express, same server)  --GET-->  Supabase
```

The frontend (your HTML/CSS/JS site) and this backend are two **separate**
things that can be hosted separately. The frontend can stay on something
like Netlify or GitHub Pages; this backend runs on Render.

---

## 1. Create a Supabase project (the database)

1. Go to https://supabase.com, sign up free, click "New project".
2. Pick any name/region, set a database password (save it somewhere — you
   won't need it directly, but good to have).
3. Once the project finishes provisioning, go to **SQL Editor** in the left
   sidebar, click **New query**, paste in the contents of `sql/schema.sql`
   from this folder, and click **Run**. This creates the `orders` and
   `suggestions` tables.
4. Go to **Project Settings -> API**. You'll need two values for later:
   - **Project URL** (e.g. `https://abcxyz.supabase.co`)
   - **service_role secret key** (NOT the "anon public" key — scroll to find
     the `service_role` one, click to reveal it)

Keep the service_role key private — it has full access to your database
and should only ever be pasted into your backend's environment variables,
never into any frontend code.

---

## 2. Create a Resend account (sending you emails)

1. Go to https://resend.com, sign up free.
2. Go to **API Keys**, click **Create API Key**, copy it.
3. For now, you can send FROM `onboarding@resend.dev` with zero extra setup
   (great for testing). Once you buy your domain, come back to Resend,
   verify your domain, and switch `FROM_EMAIL` to something like
   `orders@dawnscookies.com`.

---

## 3. Run it locally first

1. Install Node.js if you don't have it: https://nodejs.org (LTS version).
2. In this folder, run:
   ```
   npm install
   cp .env.example .env
   ```
3. Open `.env` and fill in the real values:
   - `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` from step 1
   - `RESEND_API_KEY` from step 2
   - `NOTIFY_EMAIL` = your real email address
   - `DASHBOARD_USER` / `DASHBOARD_PASS` = pick your own login for `/dashboard`
   - Leave `FROM_EMAIL=onboarding@resend.dev` for now
4. Start the server:
   ```
   npm start
   ```
   You should see `Dawn's Cookies backend running on port 3000`.
5. Visit `http://localhost:3000` in a browser — you should see a small JSON
   status message. Visit `http://localhost:3000/dashboard` — it should
   prompt you to log in with the DASHBOARD_USER/PASS you set.

### Testing the API without the real frontend yet

You can send a fake order with curl (run in a second terminal, server still running):
```
curl -X POST http://localhost:3000/api/orders \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Person","contactMethod":"phone","contact":"555-1234","location":"Test Hall","date":"2026-08-01","time":"14:00","notes":"","items":[{"flavorId":"sugar","flavorName":"Sugar","individual":2,"batches":0}],"total":2,"orderText":"2 x Sugar cookies"}'
```
Then refresh `http://localhost:3000/dashboard` and you should see it appear,
and check your email for the notification.

---

## 4. Connect your actual frontend, locally

1. Copy the 3 files from `dawns-cookies-updates/` (in this delivery) over
   your existing site files: `config.js` goes into your `js/` folder,
   and `order.js` / `contact.js` **replace** your current ones.
2. In `order.html` and `contact.html`, add this line **before** the
   `order.js` / `contact.js` script tags:
   ```html
   <script src="js/config.js"></script>
   ```
   So in `order.html` it becomes:
   ```html
   <script src="js/flavors-data.js"></script>
   <script src="js/staggered-menu.js"></script>
   <script src="js/cart.js"></script>
   <script src="js/main.js"></script>
   <script src="js/config.js"></script>
   <script src="js/order.js"></script>
   ```
   And similarly add it right before `js/contact.js` in `contact.html`.
3. In `js/config.js`, leave `API_BASE_URL = "http://localhost:3000"` while
   testing locally.
4. Open your site (e.g. with VS Code's "Live Server" extension, usually
   `http://127.0.0.1:5500`), and make sure that URL is listed in your
   backend's `.env` under `ALLOWED_ORIGINS`. Restart the backend after
   editing `.env`.
5. Submit a test order or suggestion on the real pages and confirm it shows
   up in `/dashboard` and in your email.

---

## 5. Deploy the backend (Render)

1. Push this `dawns-cookies-backend` folder to a new GitHub repository
   (it can be private).
2. Go to https://render.com, sign up free, click **New -> Web Service**,
   connect your GitHub repo.
3. Settings:
   - Build command: `npm install`
   - Start command: `npm start`
   - Instance type: Free
4. Under **Environment**, add every variable from your `.env` file
   (SUPABASE_URL, SUPABASE_SERVICE_KEY, RESEND_API_KEY, NOTIFY_EMAIL,
   FROM_EMAIL, DASHBOARD_USER, DASHBOARD_PASS, ALLOWED_ORIGINS). For
   ALLOWED_ORIGINS, include the URL your frontend will actually be hosted
   at (you can update this later once you know it).
5. Click **Create Web Service**. Render will build and deploy it, then give
   you a URL like `https://dawns-cookies-backend.onrender.com`.

Note: Render's free tier spins the server down after inactivity, so the
first request after a quiet period takes ~30-50 seconds to wake up. That's
fine for a low-traffic order form; just know it's not instant.

---

## 6. Point your live frontend at the deployed backend

1. In `js/config.js`, change:
   ```js
   const API_BASE_URL = "https://dawns-cookies-backend.onrender.com";
   ```
   (using your actual Render URL).
2. Deploy your frontend (Netlify, Vercel, GitHub Pages — whichever you pick).
3. Add that frontend's real URL to `ALLOWED_ORIGINS` in Render's environment
   variables and redeploy.
4. Once you get a domain, point it at your frontend host (they'll each have
   their own instructions for connecting a custom domain), and add the new
   domain to `ALLOWED_ORIGINS` too.

---

## What to look at if you want to keep learning

- `server.js` — the entry point; start reading here
- `routes/orders.js` and `routes/suggestions.js` — the actual logic per endpoint
- `auth.js` — how the dashboard login works
- `supabaseClient.js` / `emailer.js` — talking to external services
- `public/dashboard.js` — a small example of a frontend calling a protected API

A good next exercise once this is working: add a `DELETE /api/orders/:id`
route so you can remove test orders from the dashboard.
