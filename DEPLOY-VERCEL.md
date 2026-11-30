# Deploy Rassa.lk on Vercel (everything on Vercel)

You'll create **two Vercel projects from the same GitHub repo**, plus two storage services in Vercel:

| Piece | Where | Folder |
|---|---|---|
| Website (Next.js) | Vercel project `rassa-web` | `frontend/` |
| API (NestJS) | Vercel project `rassa-api` | `backend/` |
| Database | Neon Postgres (Vercel Marketplace) | — |
| CVs & logos | Vercel Blob (**private** store) | — |
| Scheduled jobs | Vercel Cron (`backend/vercel.json`) | — |

Time needed: about 20 minutes.

---

## 1. Push the code to GitHub

Unzip the project, create a **private** GitHub repo and push the whole folder (it contains `frontend/` and `backend/`).
If you started on Railway, delete that Railway project so it stops trying to build.

## 2. Create the API project

1. Go to **vercel.com/new** → import your repo.
2. **Root Directory** → click *Edit* → choose `backend`. Vercel detects **NestJS** automatically. Leave build settings empty.
3. Open **Environment Variables** and add:
   - `JWT_SECRET` — a long random string (e.g. run `openssl rand -hex 32`)
   - `CRON_SECRET` — another long random string (Vercel sends it when it runs the scheduled job)
   - `ADMIN_EMAILS` (optional) — extra inboxes for admin emails, comma-separated, e.g. `ops@rassa.lk`. Every admin account already gets them. Admins are emailed when a job needs approval, plus a daily report at 8:00 AM Sri Lanka time. Turn them off with `ADMIN_PENDING_EMAILS=false` / `ADMIN_DAILY_REPORT=false`.
4. Click **Deploy**. The first deploy may show errors because there's no database yet. That's expected.
5. Copy the project URL, e.g. `https://rassa-api.vercel.app`.

## 3. Add the database and file storage (API project)

In the **rassa-api** project → **Storage** tab:

1. **Neon (Postgres)** → *Create* → choose region **Singapore (ap-southeast-1)**, the closest to Sri Lanka → connect it to the project.
   This adds `DATABASE_URL` automatically. Tables are created automatically on first start.
2. **Blob** → *Create* → set access to **Private** → connect it to the project.
   This adds `BLOB_READ_WRITE_TOKEN` automatically. CVs stay private and are only streamed to logged-in owners/employers.
3. **Settings → Functions → Function Region** → pick **Singapore (sin1)** so the API sits next to the database.
4. **Deployments** → ⋯ on the latest deployment → **Redeploy**.
5. Check it works: open `https://rassa-api.vercel.app/api/meta/stats` → you should see `{"jobs":0,...}`.

## 4. Create the website project

1. **vercel.com/new** → import the **same** repo again.
2. **Root Directory** → `frontend` (Next.js is detected).
3. Environment Variables:
   - `NEXT_PUBLIC_API_URL` = `https://rassa-api.vercel.app`
   - `API_INTERNAL_URL` = `https://rassa-api.vercel.app`
4. **Deploy**, then copy the URL, e.g. `https://rassa-web.vercel.app`.

## 5. Connect the API to the website

In **rassa-api** → Settings → Environment Variables, add:

- `FRONTEND_URL` = `https://rassa-web.vercel.app` (allows the site to call the API, and is used for links in emails)
- `API_PUBLIC_URL` = `https://rassa-api.vercel.app` (used for the PayHere payment callback)

Then **Redeploy** the API. Open your website. It should load.

## 6. (Optional) Load the demo data

From your computer, inside `backend/`:

```bash
npm install
DATABASE_URL="<paste the Neon URL from rassa-api → Settings → Environment Variables>" npm run seed
```

Demo logins (password `Password123`): `seeker@rassa.lk`, `employer1@rassa.lk`, `admin@rassa.lk`.
**Change or delete these accounts before going public.**

## 7. Your own domain

1. **rassa-web** → Settings → Domains → add `rassa.lk` (and `www.rassa.lk`).
2. **rassa-api** → Settings → Domains → add `api.rassa.lk`.
3. Add the DNS records Vercel shows you at your domain registrar.
4. Update the variables, then **redeploy both projects**. The website bakes `NEXT_PUBLIC_API_URL` in at build time, so it must be rebuilt.
   - rassa-web: `NEXT_PUBLIC_API_URL` and `API_INTERNAL_URL` = `https://api.rassa.lk`
   - rassa-api: `FRONTEND_URL` = `https://rassa.lk`, `API_PUBLIC_URL` = `https://api.rassa.lk`

## 8. Turn on emails, SMS, WhatsApp and payments

Add these to **rassa-api** (see `backend/.env.example`), then redeploy. Until a key is set, that channel just writes to the logs.

| Feature | Variables |
|---|---|
| Email (SMTP, e.g. Brevo, Amazon SES, Gmail) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` |
| SMS (Notify.lk) | `NOTIFYLK_USER_ID`, `NOTIFYLK_API_KEY`, `NOTIFYLK_SENDER_ID` |
| WhatsApp (Meta Cloud API) | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE` |
| PayHere | `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_SANDBOX` (`false` when live) |

In your PayHere dashboard, add your website domain to the allowed domains.

---

## How the scheduled jobs work

`backend/vercel.json` tells Vercel to call `GET /api/cron/run` every day at **02:30 UTC = 8:00 AM Sri Lanka**.
It ends expired "featured" listings and sends the **daily job-alert digests**.

- **Hobby (free) plan:** cron jobs can run only once a day, and Vercel may start them any time within that hour.
  So everyone's daily digest arrives at about 8 AM, and the website hides the "pick a time" option automatically (`DIGEST_MODE=daily`).
- **Pro plan:** let users choose their own digest time. Change the schedule in `backend/vercel.json` to `"0,30 * * * *"`,
  add the variable `DIGEST_MODE=scheduled`, and redeploy.

Instant alerts (sent when a job is approved) don't need cron. They work on every plan.

## Limits to know

- **CV size: 4 MB max.** Vercel Functions accept request bodies up to 4.5 MB.
- Cold starts: the first request after a quiet period takes a second or two longer.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Website loads but shows no jobs / "Failed to fetch" | `FRONTEND_URL` on the API must exactly match the website URL (no trailing slash). Redeploy the API after changing it. |
| API logs say `password authentication failed` / can't connect | Reconnect Neon in the API's Storage tab, then redeploy. |
| Uploading a CV fails with "Private store" or token errors | The Blob store must be **Private** and connected to **rassa-api** (not rassa-web). |
| Daily digest never arrives | Cron runs only on **production** deployments. Check rassa-api → Settings → Cron Jobs, and make sure `CRON_SECRET` is set. |
| Changed a `NEXT_PUBLIC_…` variable but nothing changed | Redeploy **rassa-web**. These values are fixed at build time. |
