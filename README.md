# Loons Seek – a Seek-style job portal for Sri Lanka

**Stack:** Next.js 15 + Material UI 7 + MUI X Date Pickers (frontend) · NestJS 11 + TypeORM (backend) · PostgreSQL 16

## Features

**Job seekers**
- Search by keyword, district (all 25), category, job type, work mode and minimum salary
- Apply with a CV upload (PDF/Word) or a saved profile CV, plus a cover letter
- Track applications (Submitted → Viewed → Shortlisted → Hired)
- Save jobs and share them on WhatsApp
- **Job alerts by WhatsApp, SMS and email**, sent instantly or as a daily digest at a time the user picks with a **TimePicker**
- "Available to start from" date on the profile (DatePicker), shown to employers
- Full UI in **English, සිංහල and தமிழ்**, with light and dark mode

**Employers**
- Company profile with logo, post and edit jobs, close and reopen them
- Pick the application closing date with a **DatePicker**
- **Schedule interviews with a DateTimePicker**. The candidate gets an email, SMS and WhatsApp invite, and sees it on their dashboard
- See applicants, download CVs, change their status (the candidate is notified by email or SMS)
- **Featured jobs paid through PayHere**: pinned to the top of search results with a badge

**Admin**
- Approve or reject jobs from unverified companies, verify companies, view revenue and stats

**Dates & times**
- All pickers use MUI X (`@mui/x-date-pickers` + dayjs) and follow the site language (EN/SI/TA)
- Everything is picked and shown in **Sri Lanka time (Asia/Colombo)**, even for users abroad, and stored in UTC

**Accounts & passwords**
- Forgot / reset password by email: single-use link, expires after 30 minutes, doesn't reveal which emails are registered
- Change password from the profile or company settings page
- **Live password strength checker**: 4-step meter (Too weak → Strong), rule checklist, Caps Lock warning and show/hide.
  The same rules are enforced by the API (`backend/src/common/password.ts`)
- Resetting or changing a password signs the account out on every other device

**Emails** (`backend/src/emails/`)
- 15 branded email types in English, Sinhala and Tamil (the user's chosen language): welcome, password reset, password changed,
  job alerts, application sent, new applicant (employer), shortlisted / hired / not selected, interview invite, job approved,
  job needs changes, payment receipt
- Works in Gmail, Outlook, Apple Mail and phones: table layout, inline styles, Outlook-safe buttons, 600px layout that collapses on
  phones, dark-mode support, and an HTML logo that shows even when images are blocked
- Every email has a plain-text version, and interview invites include a **calendar invite (.ics)** plus an "Add to Google Calendar" button
- Preview them all without sending anything: `cd backend && npm run email:preview`, then open `email-previews/index.html`

**Mobile app experience**
- App-style **bottom tab bar** on phones (different tabs for job seekers, employers and admins)
- Sticky **Apply bar** on job pages, within thumb reach
- Dialogs open full-screen on phones; date/time pickers switch to their phone layout automatically
- **Installable app (PWA)**: "Add to Home Screen" prompt (Android one-tap install, iPhone hint), app icons, offline page, cached assets for slow mobile data
- Safe-area support for notched iPhones; every page checked for horizontal overflow at 360px in English and Tamil

**UI kit**
- Custom snackbar (`components/Toast.tsx`): stacked, coloured by type, pauses on hover, with a countdown bar. Use `const toast = useToast(); toast('Saved')`
- Custom branded spinner (`components/Loader.tsx`): `<Loader />` for pages and sections, and every `<Button loading>` shows the brand spinner automatically

**Built in**
- JWT auth with roles · rate limiting · Helmet · validation on every input
- CVs are never public. They're only downloadable by the job owner through an authenticated endpoint
- Google for Jobs structured data (JSON-LD) on every job page for SEO
- Swagger API docs at `/api/docs`

## Deploy

- **Everything on Vercel:** follow [DEPLOY-VERCEL.md](DEPLOY-VERCEL.md) (two Vercel projects + Neon + private Vercel Blob + Vercel Cron).
- **Any server with Docker** (Railway, Render, a VPS): `backend/Dockerfile` and `frontend/Dockerfile`, or `docker compose up`.

The backend switches automatically: on Vercel it stores files in Vercel Blob and relies on Vercel Cron;
elsewhere it uses the local disk and its own built-in scheduler.

## Quick start (Docker)

```bash
docker compose up --build
docker compose exec backend npm run seed:prod   # demo data
```
Open http://localhost:3000. Demo logins (password `Password123`):
`seeker@demo.loonslab.com`, `employer1@demo.loonslab.com`, `admin@demo.loonslab.com`

## Quick start (without Docker)

Requirements: Node 20+, PostgreSQL 14+.

```bash
# Database
createuser -s rassa -P          # password: rassa
createdb -O rassa rassa

# Backend (http://localhost:4000)
cd backend
cp .env.example .env
npm install
npm run seed                     # runs migrations and adds demo data
npm run start:dev

# Frontend (http://localhost:3000), in a second terminal
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

## Going live: services to connect

All of these are optional. While a key is empty, that channel just prints to the backend console, so everything works in development.

| Feature | Service | `.env` keys |
|---|---|---|
| Featured job payments | [PayHere](https://www.payhere.lk) (sandbox first) | `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_SANDBOX` |
| SMS alerts | [Notify.lk](https://notify.lk) | `NOTIFYLK_USER_ID`, `NOTIFYLK_API_KEY`, `NOTIFYLK_SENDER_ID` |
| WhatsApp alerts | Meta WhatsApp Cloud API | `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TEMPLATE` |
| Email | Any SMTP (Brevo, SES, Gmail…) | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` |

Notes:
- **PayHere** calls `API_PUBLIC_URL/api/payments/payhere/notify`, so that URL has to be reachable from the internet. Use ngrok when testing locally. With no PayHere keys, the "Feature" button simulates a payment.
- **WhatsApp** business-initiated messages must use an approved template. Create one called `job_alert` with three body variables: name, headline and link.
- Set a long random `JWT_SECRET` in production.

## Project structure

```
backend/src
  entities.ts            all database tables (TypeORM)
  migrations/            schema migrations (run automatically on start)
  auth/                  register, login, JWT guard, roles
  jobs/                  search, CRUD, save, employer stats
  applications/          apply with CV upload, applicant management
  alerts/                job alerts + SMS / WhatsApp / email sender + cron jobs
  payments/              PayHere checkout and notify callback
  admin/                 moderation
  seed.ts                demo data
frontend/src
  app/                   pages (home, jobs, job detail, dashboards, admin)
  components/            Header, JobCard, SearchBar, JobForm…
  lib/                   api client, auth, i18n (EN/SI/TA), MUI theme
```

## Changing the database schema

Edit `backend/src/entities.ts`, then run:
```bash
npm run migration:generate   # creates a new file in src/migrations
npm run migration:run
```

## Ideas for the next version
- Mobile app with React Native or Flutter on the same API
- Meilisearch for faster, typo-tolerant search once you have many thousands of jobs
- Move CV storage to S3 or Cloudflare R2 (swap `diskStorage` in `common/upload.ts`)
- Email verification and password reset
