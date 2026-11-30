# Deploy Loons Seek on Vercel (everything on Vercel)

You'll create **two Vercel projects from the same GitHub repo**, plus two storage services in Vercel:

| Piece | Where | Folder |
|---|---|---|
| Website (Next.js) | Vercel project `loons-seek-web` | `frontend/` |
| API (NestJS) | Vercel project `loons-seek-api` | `backend/` |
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
   - `ADMIN_EMAILS` (optional) — extra inboxes for admin emails, comma-separated, e.g. `ops@loonslab.com`. Every admin account already gets them. Admins are emailed when a job needs approval, plus a daily report at 8:00 AM Sri Lanka time. Turn them off with `ADMIN_PENDING_EMAILS=false` / `ADMIN_DAILY_REPORT=false`.
   - `ALERT_CHANNELS` (optional) — `EMAIL` by default, so job alerts go by email only. When Notify.lk and WhatsApp are set up, change it to `EMAIL,SMS,WHATSAPP` and redeploy; the SMS and WhatsApp options reappear on the alerts page.
   - `FEATURED_ENABLED` (optional) — leave unset (off) while posting is free for everyone. Set `true` together with the PayHere keys to bring back paid featured listings.
4. Click **Deploy**. The first deploy may show errors because there's no database yet. That's expected.
5. Copy the project URL, e.g. `https://loons-seek-api.vercel.app`.

## 3. Add the database and file storage (API project)

In the **loons-seek-api** project → **Storage** tab:

1. **Neon (Postgres)** → *Create* → choose region **Singapore (ap-southeast-1)**, the closest to Sri Lanka → connect it to the project.
   This adds `DATABASE_URL` automatically. Tables are created automatically on first start.
2. **Blob** → *Create* → set access to **Private** → connect it to the project.
   This adds `BLOB_READ_WRITE_TOKEN` automatically. CVs stay private and are only streamed to logged-in owners/employers.
3. **Settings → Functions → Function Region** → pick **Singapore (sin1)** so the API sits next to the database.
4. **Deployments** → ⋯ on the latest deployment → **Redeploy**.
5. Check it works: open `https://loons-seek-api.vercel.app/api/meta/stats` → you should see `{"jobs":0,...}`.

## 4. Create the website project

1. **vercel.com/new** → import the **same** repo again.
2. **Root Directory** → `frontend` (Next.js is detected).
3. Environment Variables:
   - `NEXT_PUBLIC_API_URL` = `https://loons-seek-api.vercel.app`
   - `API_INTERNAL_URL` = `https://loons-seek-api.vercel.app`
4. **Deploy**, then copy the URL, e.g. `https://loons-seek-web.vercel.app`.

## 5. Connect the API to the website

In **loons-seek-api** → Settings → Environment Variables, add:

- `FRONTEND_URL` = `https://loons-seek-web.vercel.app` (allows the site to call the API, and is used for links in emails)
- `API_PUBLIC_URL` = `https://loons-seek-api.vercel.app` (used for the PayHere payment callback)

Then **Redeploy** the API. Open your website. It should load.

## 6. (Optional) Load the demo data

Only for a test or demo database. **Seeding deletes everything first**, then loads a full demo set:
8 companies (5 verified, 3 with logos), 30 jobs in every status (live, waiting for review, rejected, closed, expired),
10 job seekers with real PDF CVs, 26 applications in every stage including 5 interviews, saved jobs, job alerts,
company invites and payment history, with users in English, Sinhala and Tamil.

From your computer, inside `backend/`:

```bash
npm install
DATABASE_URL="<Neon URL>" BLOB_READ_WRITE_TOKEN="<Blob token>" npm run seed
```

Pass the Blob token too, so the demo CVs and logos are stored where the live site can read them.
If the database has any account that isn't a demo account, the seed stops instead of deleting it.
Add `-- --force` only if you are sure (`npm run seed -- --force`).

Demo logins (password `Password123`):

| Who | Email |
|---|---|
| Admin | `admin@demo.loonslab.com` (also `moderator@demo.loonslab.com`, Sinhala) |
| Job seeker with an interview, saved jobs and alerts | `seeker@demo.loonslab.com` |
| Job seekers in Sinhala / Tamil / brand new | `kavindi@`, `tharshan@` (hired), `ashan@` (empty profile) `demo.loonslab.com` |
| Employer with many applicants | `employer1@demo.loonslab.com` (Ceylon Tech Labs) |
| Unverified employers with pending and rejected jobs | `employer3@demo.loonslab.com` (Island Apparel), `employer5@demo.loonslab.com` (Jaffna Fresh Foods, Tamil) |

**Never run the seed on the live database once real people have signed up.**

## 7. Your own domain

1. **loons-seek-web** → Settings → Domains → add `loonsseek.lk` (and `www.loonsseek.lk`).
2. **loons-seek-api** → Settings → Domains → add `api.loonsseek.lk`.
3. Add the DNS records Vercel shows you at your domain registrar.
4. Update the variables, then **redeploy both projects**. The website bakes `NEXT_PUBLIC_API_URL` in at build time, so it must be rebuilt.
   - loons-seek-web: `NEXT_PUBLIC_API_URL` and `API_INTERNAL_URL` = `https://api.loonsseek.lk`
   - loons-seek-api: `FRONTEND_URL` = `https://loonsseek.lk`, `API_PUBLIC_URL` = `https://api.loonsseek.lk`

## 8. Turn on emails, SMS, WhatsApp and payments

Add these to **loons-seek-api** (see `backend/.env.example`), then redeploy. Until a key is set, that channel just writes to the logs.

| Feature | Variables |
|---|---|
| Email (SMTP, e.g. Brevo, Amazon SES, Gmail) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` |
| SMS (Notify.lk) | `NOTIFYLK_USER_ID`, `NOTIFYLK_API_KEY`, `NOTIFYLK_SENDER_ID` |
| WhatsApp (Meta Cloud API) | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE` |
| PayHere (only when `FEATURED_ENABLED=true`) | `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_SANDBOX` (`false` when live) |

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
| Uploading a CV fails with "Private store" or token errors | The Blob store must be **Private** and connected to **loons-seek-api** (not loons-seek-web). |
| Daily digest never arrives | Cron runs only on **production** deployments. Check loons-seek-api → Settings → Cron Jobs, and make sure `CRON_SECRET` is set. |
| Changed a `NEXT_PUBLIC_…` variable but nothing changed | Redeploy **loons-seek-web**. These values are fixed at build time. |
