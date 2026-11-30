/**
 * Renders every email in every language to ./email-previews so you can check them in a browser.
 *   npm run email:preview  →  open email-previews/index.html
 */
import { mkdirSync, writeFileSync } from 'fs';
import { LOGO_PNG } from './logo-data';
import { ICON_PNG } from './icon-data';
import { join } from 'path';
import { Lang } from '../entities';
import * as T from './templates';
import type { EmailJob } from './layout';

const site = 'https://loonsseek.lk';
const out = join(process.cwd(), 'email-previews');
mkdirSync(out, { recursive: true });
mkdirSync(join(out, 'icons'), { recursive: true });
writeFileSync(join(out, 'icons', 'brand-logo.png'), Buffer.from(LOGO_PNG, 'base64'));
for (const [n, b64] of Object.entries(ICON_PNG)) writeFileSync(join(out, 'icons', `${n}.png`), Buffer.from(b64, 'base64'));

const jobs: EmailJob[] = [
  { id: 'a1', title: 'Senior Full Stack Developer (React / Node.js)', company: 'Ceylon Tech Labs', district: 'Colombo', city: 'Colombo 03', salary: 'Rs. 450k – 650k', type: 'Full time', featured: true },
  { id: 'a2', title: 'QA Automation Engineer', company: 'Ceylon Tech Labs', district: 'Colombo', city: 'Colombo 07', salary: 'Rs. 250k – 380k', type: 'Full time' },
  { id: 'a3', title: 'Accounts Executive', company: 'Serendib Finance PLC', district: 'Kandy', salary: 'Rs. 95k – 125k', type: 'Full time' },
  { id: 'a4', title: 'Front Office Executive', company: 'Lanka Bay Resorts', district: 'Galle', city: 'Unawatuna', salary: 'Rs. 85k – 110k', type: 'Full time' },
];
const interviewAt = new Date('2026-12-03T04:30:00Z'); // 10:00 AM Sri Lanka

const build = (lang: Lang): Record<string, T.Email> => ({
  '01-welcome-seeker': T.welcomeEmail({ lang, site, name: 'Nimal Perera', role: 'SEEKER' }),
  '02-welcome-employer': T.welcomeEmail({ lang, site, name: 'Dilani Fernando', role: 'EMPLOYER', company: 'Ceylon Tech Labs' }),
  '03-password-reset': T.passwordResetEmail({ lang, site, name: 'Nimal Perera', email: 'nimal@example.lk', link: `${site}/reset-password?token=3f9a1c0e7b5d4e2f8a6b1c3d5e7f9a0b2c4d6e8f0a1b3c5d7e9f1a2b4c6d8e0f` }),
  '04-password-changed': T.passwordChangedEmail({ lang, site, name: 'Nimal Perera', email: 'nimal@example.lk', when: new Date('2026-11-30T03:15:00Z') }),
  '05-job-alert-digest': T.jobAlertEmail({ lang, site, name: 'Nimal Perera', alertLabel: 'developer · Colombo', jobs, allUrl: `${site}/jobs?q=developer&district=Colombo` }),
  '06-job-alert-single': T.jobAlertEmail({ lang, site, name: 'Nimal Perera', alertLabel: 'accountant', jobs: [jobs[2]], allUrl: `${site}/jobs` }),
  '07-application-sent': T.applicationSentEmail({ lang, site, name: 'Nimal Perera', job: jobs[1] }),
  '08-new-applicant': T.newApplicantEmail({ lang, site, employerName: 'Dilani Fernando', job: jobs[1], jobId: 'a2', applicant: { name: 'Nimal Perera', headline: 'Full stack developer', district: 'Colombo', experience: 4, skills: ['React', 'Node.js', 'PostgreSQL', 'Playwright'] } }),
  '09-shortlisted': T.statusEmail({ lang, site, name: 'Nimal Perera', status: 'SHORTLISTED', job: jobs[1] }),
  '10-interview-invite': T.interviewEmail({ lang, site, name: 'Nimal Perera', job: jobs[1], when: interviewAt, location: 'Level 5, 123 Galle Road, Colombo 03', note: 'Please bring your NIC and original certificates. Ask for Dilani at reception.', applicationId: 'demo', organizerEmail: 'interviews@loonslab.com' }),
  '11-hired': T.statusEmail({ lang, site, name: 'Nimal Perera', status: 'HIRED', job: jobs[1] }),
  '12-not-selected': T.statusEmail({ lang, site, name: 'Nimal Perera', status: 'REJECTED', job: jobs[1] }),
  '13-job-approved': T.jobApprovedEmail({ lang, site, name: 'Dilani Fernando', job: jobs[1], days: 30 }),
  '14-job-needs-changes': T.jobRejectedEmail({ lang, site, name: 'Dilani Fernando', job: jobs[1], reason: 'Please add a salary range and remove the personal phone number from the description.' }),
  '14b-job-taken-down': T.jobRejectedEmail({ lang, site, name: 'Dilani Fernando', job: jobs[1], reason: 'Several applicants reported being asked to pay a registration fee. Charging candidates is not allowed.', takenDown: true }),
  '19-company-invite': T.companyInviteEmail({ lang, site, company: 'Lanka Bay Resorts', contactName: 'Kasun Jayasuriya', inviter: 'Sanduni', note: 'We met at the Galle hospitality fair. Happy to help you post your first roles.', link: `${site}/join?token=EXAMPLE`, expiresAt: new Date(Date.now() + 14 * 864e5) }),
  '15-payment-receipt': T.receiptEmail({ lang, site, name: 'Dilani Fernando', jobTitle: jobs[0].title, orderId: 'RL1796001234A1B2', amount: 2500, currency: 'LKR', days: 30, paidAt: new Date('2026-11-30T03:20:00Z'), featuredUntil: new Date('2026-12-30T03:20:00Z'), ref: '320025123456' }),
  '16-admin-job-pending': T.adminPendingJobEmail({ lang, site, name: 'Sanduni Admin', job: { ...jobs[3], featured: false }, reason: 'new', postedBy: { name: 'Kasun Jayasuriya', email: 'kasun@lankabay.lk' }, category: 'Hospitality & Tourism', queue: 3 }),
  '17-admin-daily-report': T.adminDailyReportEmail({ lang, site, name: 'Sanduni Admin', date: new Date('2026-12-01T02:30:00Z'), r: { seekers: 42, employers: 6, jobs: 18, applications: 137, approved: 11, rejected: 2, payments: 3, revenue: 7500, pending: 4, oldestPendingHours: 30, failedPayments: 1, liveJobs: 214, expiringSoon: 9, unverifiedCompanies: 5 } }),
  '18-admin-daily-quiet': T.adminDailyReportEmail({ lang, site, name: 'Sanduni Admin', date: new Date('2026-12-01T02:30:00Z'), r: { seekers: 0, employers: 0, jobs: 0, applications: 0, approved: 0, rejected: 0, payments: 0, revenue: 0, pending: 0, oldestPendingHours: null, failedPayments: 0, liveJobs: 14, expiringSoon: 0, unverifiedCompanies: 0 } }),
});

const rows: string[] = [];
for (const lang of ['EN', 'SI', 'TA'] as Lang[]) {
  for (const [name, email] of Object.entries(build(lang))) {
    const file = `${name}.${lang.toLowerCase()}.html`;
    writeFileSync(join(out, file), email.html.replace(/cid:icon-([a-z]+)/g, 'icons/$1.png').replace(/cid:brand-logo/g, 'icons/brand-logo.png'));
    writeFileSync(join(out, `${name}.${lang.toLowerCase()}.txt`), `Subject: ${email.subject}\n\n${email.text}\n`);
    if (email.icalEvent) writeFileSync(join(out, `${name}.ics`), email.icalEvent.content);
    rows.push(`<tr><td>${lang}</td><td><a href="${file}">${name}</a></td><td>${email.subject.replace(/</g, '&lt;')}</td><td><a href="${file.replace('.html', '.txt')}">text</a></td></tr>`);
  }
}
writeFileSync(
  join(out, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>Loons Seek emails</title><style>body{font-family:system-ui;margin:40px}td{padding:6px 12px;border-bottom:1px solid #eee}</style><h1>Loons Seek email previews</h1><table>${rows.join('')}</table>`,
);
console.log(`Wrote ${rows.length} previews to ${out}/index.html`);
