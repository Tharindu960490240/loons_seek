/**
 * Every transactional email Loons Seek sends. Each function returns subject + HTML + plain text
 * in the recipient's language. Run `npm run email:preview` to see them all in a browser.
 */
import { Lang } from '../entities';
import { featuredEnabled } from '../common/constants';
import { LOGO_PNG } from './logo-data';
import { ICON_PNG } from './icon-data';
import { C, button, details, esc, h1, icon, iconLine, jobCard, layout, panel, p, spacer, toText, type EmailJob } from './layout';
import { S, common } from './strings';

export interface Email {
  subject: string;
  html: string;
  text: string;
  /** Calendar invite (.ics) for interview emails. */
  icalEvent?: { filename: string; method: 'REQUEST'; content: string };
  /** Embedded icon images referenced as cid:icon-NAME in the HTML. */
  attachments: { filename: string; content: Buffer; contentType: 'image/png'; cid: string; contentDisposition: 'inline' }[];
}

type Vars = Record<string, string | number>;

/** Look up copy and fill {placeholders}. Values are HTML-escaped unless raw is set. */
function tr(lang: Lang, key: string, vars: Vars = {}, raw = false) {
  let s = S[lang][key] ?? S.EN[key] ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(raw ? String(v) : esc(v));
  return s;
}

const LOCALE: Record<Lang, string> = { EN: 'en-LK', SI: 'si-LK', TA: 'ta-LK' };
const TZ = 'Asia/Colombo';
export const fmtDate = (d: Date, lang: Lang) => new Intl.DateTimeFormat(LOCALE[lang], { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
export const fmtTime = (d: Date, lang: Lang) => new Intl.DateTimeFormat(LOCALE[lang], { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(d);
const fmtShort = (d: Date, lang: Lang) => new Intl.DateTimeFormat(LOCALE[lang], { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' }).format(d);

function finish(lang: Lang, subject: string, opts: Parameters<typeof layout>[0]): Email {
  const html = layout({ ...opts, lang });
  // Attach only the icons this email actually uses
  const used = [...new Set([...html.matchAll(/cid:icon-([a-z]+)/g)].map((m) => m[1]))];
  const attachments = used.map((n) => ({
    filename: `${n}.png`, content: Buffer.from(ICON_PNG[n], 'base64'), contentType: 'image/png' as const, cid: `icon-${n}`, contentDisposition: 'inline' as const,
  }));
  // The loon logo in the header, embedded like the icons so it shows with images off
  if (html.includes('cid:brand-logo')) {
    attachments.push({ filename: 'loons-seek.png', content: Buffer.from(LOGO_PNG, 'base64'), contentType: 'image/png' as const, cid: 'brand-logo', contentDisposition: 'inline' as const });
  }
  return { subject, html, text: toText(html), attachments };
}

const steps = (items: string[]) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 20px;">
  ${items
    .map(
      (html, i) => `<tr>
    <td valign="top" width="40" style="width:40px;padding:8px 0;">
      <div style="width:28px;height:28px;border-radius:50%;background:#DBEAFE;color:${C.blueDark};font-family:Arial,sans-serif;font-size:14px;font-weight:800;line-height:28px;text-align:center;">${i + 1}</div>
    </td>
    <td valign="top" style="padding:10px 0 8px;font-family:-apple-system,'Segoe UI',Roboto,'Noto Sans Sinhala','Noto Sans Tamil',Arial,sans-serif;font-size:15px;line-height:22px;color:${C.slate};">${html}</td>
  </tr>`,
    )
    .join('')}
</table>`;

const signoff = (lang: Lang) => p(`${common[lang].thanks}<br><b style="color:${C.ink};">${common[lang].team}</b>`, 'margin-top:24px;margin-bottom:0;');

// ---------------------------------------------------------------- Account

export function welcomeEmail(o: { lang: Lang; site: string; name: string; role: 'SEEKER' | 'EMPLOYER'; company?: string }): Email {
  const { lang, site } = o;
  const first = o.name.split(' ')[0];
  const seeker = o.role === 'SEEKER';
  const body =
    h1(tr(lang, 'welcome.title', { name: first })) +
    p(seeker ? tr(lang, 'welcome.seeker') : tr(lang, 'welcome.employer', { company: o.company ?? '' })) +
    steps(seeker ? [tr(lang, 'welcome.step1s'), tr(lang, 'welcome.step2s'), tr(lang, 'welcome.step3s')] : [tr(lang, 'welcome.step1e'), tr(lang, 'welcome.step2e'), tr(lang, featuredEnabled() ? 'welcome.step3e' : 'welcome.step3eFree')]) +
    button(tr(lang, seeker ? 'welcome.ctaS' : 'welcome.ctaE', {}, true), seeker ? `${site}/dashboard/profile` : `${site}/employer/jobs/new`) +
    signoff(lang);
  return finish(lang, tr(lang, 'welcome.subject', { name: first }, true), { lang, siteUrl: site, preheader: tr(lang, 'welcome.pre', {}, true), icon: 'welcome', body });
}

export function passwordResetEmail(o: { lang: Lang; site: string; name: string; email: string; link: string }): Email {
  const { lang, site } = o;
  const body =
    h1(tr(lang, 'reset.title')) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, 'reset.body', { email: o.email })) +
    button(tr(lang, 'reset.cta', {}, true), o.link) +
    spacer(8) +
    panel(p(tr(lang, 'reset.expiry'), 'margin:0;font-size:14px;line-height:22px;'), C.amber, '#FFFBEB') +
    p(tr(lang, 'reset.ignore'), 'font-size:14px;line-height:22px;') +
    p(`${tr(lang, 'reset.fallback')}<br><a href="${esc(o.link)}" style="color:${C.blue};word-break:break-all;font-size:13px;">${esc(o.link)}</a>`, 'font-size:13px;line-height:20px;color:#94A3B8;margin-bottom:0;');
  return finish(lang, tr(lang, 'reset.subject', {}, true), { lang, siteUrl: site, preheader: tr(lang, 'reset.pre', {}, true), icon: 'key', body });
}

export function passwordChangedEmail(o: { lang: Lang; site: string; name: string; email: string; when: Date }): Email {
  const { lang, site } = o;
  const body =
    h1(tr(lang, 'changed.title')) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, 'changed.body', { email: o.email, when: `${fmtShort(o.when, lang)}, ${fmtTime(o.when, lang)}` })) +
    panel(p(tr(lang, 'changed.notYou'), 'margin:0;font-size:15px;line-height:23px;'), C.red, '#FFF1F2') +
    button(tr(lang, 'changed.cta', {}, true), `${site}/forgot-password`, C.red) +
    signoff(lang);
  return finish(lang, tr(lang, 'changed.subject', {}, true), { lang, siteUrl: site, preheader: tr(lang, 'changed.pre', {}, true), icon: 'shield', accent: C.red, body });
}

// ---------------------------------------------------------------- Job seekers

export function jobAlertEmail(o: { lang: Lang; site: string; name: string; alertLabel: string; jobs: EmailJob[]; allUrl: string }): Email {
  const { lang, site, jobs } = o;
  const one = jobs.length === 1;
  const shown = jobs.slice(0, 10);
  const body =
    h1(one ? tr(lang, 'alert.title1') : tr(lang, 'alert.titleN', { n: jobs.length })) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, 'alert.intro', { alert: o.alertLabel })) +
    spacer(4) +
    shown.map((j) => jobCard(j, `${site}/jobs/${j.id}`, common[lang].featured)).join('') +
    spacer(4) +
    button(tr(lang, 'alert.cta', {}, true) + (jobs.length > shown.length ? ` (${jobs.length})` : ''), one ? `${site}/jobs/${jobs[0].id}` : o.allUrl);
  const subject = one ? tr(lang, 'alert.subject1', { title: jobs[0].title, company: jobs[0].company }, true) : tr(lang, 'alert.subjectN', { n: jobs.length }, true);
  return finish(lang, subject, {
    lang, siteUrl: site, preheader: tr(lang, 'alert.pre', { alert: o.alertLabel }, true), icon: 'bell', body,
    footerNote: tr(lang, 'alert.footer'), manageUrl: `${site}/dashboard/alerts`, manageLabel: tr(lang, 'alert.manage'),
  });
}

export function applicationSentEmail(o: { lang: Lang; site: string; name: string; job: EmailJob }): Email {
  const { lang, site, job } = o;
  const body =
    h1(tr(lang, 'applied.title')) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, 'applied.body', { company: job.company, title: job.title })) +
    jobCard(job, `${site}/jobs/${job.id}`, common[lang].featured) +
    button(tr(lang, 'applied.cta', {}, true), `${site}/dashboard`) +
    spacer(8) +
    panel(iconLine('bulb', tr(lang, 'applied.tip'), 'padding:0;').replace('margin:0 0 16px', 'margin:0'), C.teal, '#F0FDFA');
  return finish(lang, tr(lang, 'applied.subject', { title: job.title }, true), { lang, siteUrl: site, preheader: tr(lang, 'applied.pre', { company: job.company }, true), icon: 'sent', accent: C.green, body });
}

export function statusEmail(o: { lang: Lang; site: string; name: string; status: 'SHORTLISTED' | 'HIRED' | 'REJECTED'; job: EmailJob }): Email {
  const { lang, site, job, status } = o;
  const vars = { company: job.company, title: job.title };
  const look = { SHORTLISTED: { icon: 'star' as const, accent: C.amber }, HIRED: { icon: 'trophy' as const, accent: C.green }, REJECTED: { icon: 'heart' as const, accent: C.blue } }[status];
  const body =
    h1(tr(lang, `status.${status}.title`)) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, `status.${status}.body`, vars)) +
    (status === 'REJECTED' ? p(tr(lang, 'status.REJECTED.encourage')) : '') +
    button(tr(lang, status === 'REJECTED' ? 'status.ctaJobs' : 'status.cta', {}, true), status === 'REJECTED' ? `${site}/jobs?q=${encodeURIComponent(job.title.split(' ')[0])}` : `${site}/dashboard`, look.accent === C.amber ? C.blue : look.accent) +
    signoff(lang);
  return finish(lang, tr(lang, `status.${status}.subject`, vars, true), { lang, siteUrl: site, preheader: tr(lang, `status.${status}.title`, {}, true), icon: look.icon, accent: look.accent, body });
}

/** RFC 5545 calendar invite so the interview drops straight into the candidate's calendar. */
export function interviewIcs(o: { uid: string; start: Date; minutes?: number; title: string; company: string; location?: string | null; note?: string | null; organizerEmail: string }) {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const fold = (line: string) => line.match(/.{1,73}/g)!.join('\r\n ');
  const txt = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const end = new Date(o.start.getTime() + (o.minutes ?? 45) * 60_000);
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Loons Seek//Interviews//EN', 'CALSCALE:GREGORIAN', 'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${o.uid}@demo.loonslab.com`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(o.start)}`,
    `DTEND:${stamp(end)}`,
    fold(`SUMMARY:${txt(`Interview: ${o.title} – ${o.company}`)}`),
    ...(o.location ? [fold(`LOCATION:${txt(o.location)}`)] : []),
    ...(o.note ? [fold(`DESCRIPTION:${txt(o.note)}`)] : []),
    `ORGANIZER;CN=${txt(o.company)}:mailto:${o.organizerEmail}`,
    'STATUS:CONFIRMED',
    'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Interview reminder', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

export function interviewEmail(o: { lang: Lang; site: string; name: string; job: EmailJob; when: Date; location?: string | null; note?: string | null; applicationId: string; organizerEmail: string }): Email {
  const { lang, site, job } = o;
  const vars = { company: job.company, title: job.title };
  const isLink = !!o.location && /^https?:\/\//i.test(o.location);
  const where = o.location ? (isLink ? `<a href="${esc(o.location)}" style="color:${C.blue};">${esc(o.location)}</a>` : esc(o.location)) : '—';
  const end = new Date(o.when.getTime() + 45 * 60_000);
  const g = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Interview: ${job.title} – ${job.company}`)}&dates=${g(o.when)}/${g(end)}&details=${encodeURIComponent(o.note ?? '')}&location=${encodeURIComponent(o.location ?? '')}`;

  const rows: [string, string][] = [
    [tr(lang, 'interview.date'), esc(fmtDate(o.when, lang))],
    [tr(lang, 'interview.time'), `${esc(fmtTime(o.when, lang))} <span style="color:#94A3B8;font-weight:500;">(Sri Lanka)</span>`],
    [tr(lang, 'interview.where'), where],
  ];
  if (o.note) rows.push([tr(lang, 'interview.message'), `<span style="font-weight:500;">${esc(o.note).replace(/\n/g, '<br>')}</span>`]);

  const body =
    h1(tr(lang, 'interview.title')) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, 'interview.body', vars)) +
    panel(details(rows)) +
    button(tr(lang, 'interview.google', {}, true), gcal) +
    p(`<a href="${esc(site)}/dashboard" style="color:${C.blue};font-weight:600;text-decoration:none;">${tr(lang, 'interview.cta')} →</a>`, 'margin-top:8px;font-size:15px;') +
    iconLine('calendar', tr(lang, 'interview.calendar')) +
    panel(iconLine('check', tr(lang, 'interview.tips')).replace('margin:0 0 16px', 'margin:0'), C.teal, '#F0FDFA') +
    signoff(lang);

  const email = finish(lang, tr(lang, 'interview.subject', vars, true), {
    lang, siteUrl: site, preheader: tr(lang, 'interview.pre', { when: `${fmtShort(o.when, lang)}, ${fmtTime(o.when, lang)}`, company: job.company }, true), icon: 'interview', accent: C.teal, body,
  });
  email.icalEvent = {
    filename: 'interview.ics',
    method: 'REQUEST',
    content: interviewIcs({ uid: o.applicationId, start: o.when, title: job.title, company: job.company, location: o.location, note: o.note, organizerEmail: o.organizerEmail }),
  };
  return email;
}

// ---------------------------------------------------------------- Employers

export function newApplicantEmail(o: {
  lang: Lang; site: string; employerName: string; job: EmailJob; jobId: string;
  applicant: { name: string; headline?: string | null; district?: string | null; experience?: number | null; skills?: string[] };
}): Email {
  const { lang, site, job, applicant: a } = o;
  const rows: [string, string][] = [];
  if (a.headline) rows.push([tr(lang, 'newapp.headline'), esc(a.headline)]);
  if (a.district) rows.push([tr(lang, 'newapp.location'), esc(a.district)]);
  if (a.experience != null) rows.push([tr(lang, 'newapp.experience'), tr(lang, 'newapp.years', { n: a.experience })]);
  const skills = (a.skills ?? []).slice(0, 8).map((s) => `<span style="display:inline-block;margin:0 6px 6px 0;padding:4px 10px;border-radius:999px;background:#F1F5F9;color:${C.slate};font-family:Arial,sans-serif;font-size:12px;font-weight:600;">${esc(s)}</span>`).join('');
  const body =
    h1(tr(lang, 'newapp.title')) +
    p(common[lang].hi(esc(o.employerName.split(' ')[0]))) +
    p(tr(lang, 'newapp.body', { name: a.name, title: job.title })) +
    (rows.length || skills ? panel((rows.length ? details(rows) : '') + (skills ? `<div style="margin-top:${rows.length ? 10 : 0}px;">${skills}</div>` : '')) : '') +
    button(tr(lang, 'newapp.cta', {}, true), `${site}/employer/jobs/${o.jobId}/applicants`);
  return finish(lang, tr(lang, 'newapp.subject', { title: job.title, name: a.name }, true), {
    lang, siteUrl: site, preheader: tr(lang, 'newapp.pre', { name: a.name, title: job.title }, true), icon: 'applicant', accent: C.green, body,
    manageUrl: `${site}/employer`, manageLabel: common[lang].account,
  });
}

export function jobApprovedEmail(o: { lang: Lang; site: string; name: string; job: EmailJob; days: number }): Email {
  const { lang, site, job } = o;
  const body =
    h1(tr(lang, 'approved.title')) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, 'approved.body', { title: job.title })) +
    jobCard(job, `${site}/jobs/${job.id}`, common[lang].featured) +
    button(tr(lang, 'approved.cta', {}, true), `${site}/jobs/${job.id}`) +
    // Suggest featuring only while paid featured listings are switched on
    (featuredEnabled() ? spacer(8) + panel(p(tr(lang, 'approved.feature', { days: o.days }), 'margin:0;font-size:14px;line-height:22px;'), C.amber, '#FFFBEB') : '');
  return finish(lang, tr(lang, 'approved.subject', { title: job.title }, true), { lang, siteUrl: site, preheader: tr(lang, 'approved.pre', { title: job.title }, true), icon: 'rocket', accent: C.green, body, manageUrl: `${site}/employer`, manageLabel: common[lang].account });
}

/** "Needs changes" for a job that was never live, or "taken down" for one that was (takenDown). */
export function jobRejectedEmail(o: { lang: Lang; site: string; name: string; job: EmailJob; reason?: string | null; takenDown?: boolean }): Email {
  const { lang, site, job } = o;
  const k = o.takenDown ? 'takendown' : 'rejected';
  const body =
    h1(tr(lang, `${k}.title`)) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, `${k}.body`, { title: job.title })) +
    (o.takenDown ? p(tr(lang, 'takendown.after')) : '') +
    (o.reason ? panel(details([[tr(lang, 'rejected.reason'), esc(o.reason)]]), o.takenDown ? C.red : C.amber, o.takenDown ? '#FFF1F2' : '#FFFBEB') : '') +
    button(tr(lang, 'rejected.cta', {}, true), `${site}/employer/jobs/${job.id}/edit`) +
    signoff(lang);
  return finish(lang, tr(lang, `${k}.subject`, { title: job.title }, true), {
    lang, siteUrl: site, preheader: tr(lang, `${k}.pre`, { title: job.title }, true), icon: o.takenDown ? 'warning' : 'edit', accent: o.takenDown ? C.red : C.amber, body,
    manageUrl: `${site}/employer`, manageLabel: common[lang].account,
  });
}

/** Invitation for a company to set up its own employer account. Nothing is created until they accept. */
export function companyInviteEmail(o: {
  lang: Lang; site: string; company: string; contactName?: string | null; inviter: string; note?: string | null; link: string; expiresAt: Date;
}): Email {
  const { lang, site } = o;
  const date = new Intl.DateTimeFormat(lang === 'SI' ? 'si-LK' : lang === 'TA' ? 'ta-LK' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' }).format(o.expiresAt);
  const greeting = o.contactName ? tr(lang, 'invite.hi', { name: o.contactName.split(' ')[0] }) : tr(lang, 'invite.hiTeam', { company: o.company });
  const body =
    h1(tr(lang, 'invite.title')) +
    p(greeting) +
    p(tr(lang, 'invite.body', { inviter: o.inviter, company: o.company })) +
    (o.note ? panel(p(`<b>${tr(lang, 'invite.noteFrom', { inviter: o.inviter })}</b><br>${esc(o.note).replace(/\n/g, '<br>')}`, 'margin:0;font-size:15px;line-height:24px;')) : '') +
    steps([tr(lang, 'invite.step1'), tr(lang, 'invite.step2'), tr(lang, 'invite.step3')]) +
    button(tr(lang, 'invite.cta', {}, true), o.link) +
    p(tr(lang, 'invite.how'), 'font-size:14px;line-height:22px;') +
    panel(p(tr(lang, 'invite.expiry', { date }), 'margin:0;font-size:14px;line-height:22px;'), C.amber, '#FFFBEB') +
    p(tr(lang, 'invite.ignore'), 'font-size:14px;line-height:22px;') +
    p(`${tr(lang, 'invite.fallback')}<br><a href="${esc(o.link)}" style="color:${C.blue};word-break:break-all;font-size:13px;">${esc(o.link)}</a>`, 'font-size:13px;line-height:20px;color:#94A3B8;margin-bottom:0;');
  return finish(lang, tr(lang, 'invite.subject', { company: o.company }, true), { lang, siteUrl: site, preheader: tr(lang, 'invite.pre', {}, true), icon: 'rocket', body });
}

export function receiptEmail(o: { lang: Lang; site: string; name: string; jobTitle: string; orderId: string; amount: number; currency: string; days: number; paidAt: Date; featuredUntil: Date; ref?: string | null }): Email {
  const { lang, site } = o;
  const amount = o.amount.toLocaleString('en-LK', { minimumFractionDigits: 2 });
  const rows: [string, string][] = [
    [tr(lang, 'receipt.order'), `<span style="font-family:Menlo,Consolas,monospace;">${esc(o.orderId)}</span>`],
    [tr(lang, 'receipt.item'), tr(lang, 'receipt.itemValue', { days: o.days })],
    [tr(lang, 'receipt.date'), esc(`${fmtShort(o.paidAt, lang)}, ${fmtTime(o.paidAt, lang)}`)],
    [tr(lang, 'receipt.until'), esc(fmtShort(o.featuredUntil, lang))],
  ];
  if (o.ref) rows.push([tr(lang, 'receipt.ref'), esc(o.ref)]);
  rows.push([tr(lang, 'receipt.amount'), `<span style="font-size:20px;color:${C.green};font-weight:800;">${esc(o.currency)} ${esc(amount)}</span>`]);
  const body =
    h1(tr(lang, 'receipt.title')) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, 'receipt.body', { title: o.jobTitle })) +
    panel(details(rows), C.green, '#F0FDF4') +
    button(tr(lang, 'receipt.cta', {}, true), `${site}/employer`);
  return finish(lang, tr(lang, 'receipt.subject', { amount, order: o.orderId }, true), {
    lang, siteUrl: site, preheader: tr(lang, 'receipt.pre', { until: fmtShort(o.featuredUntil, lang) }, true), icon: 'receipt', accent: C.green, body,
    footerNote: tr(lang, 'receipt.footer'), manageUrl: `${site}/employer`, manageLabel: common[lang].account,
  });
}

// ---------------------------------------------------------------- Helpers for services

export function toEmailJob(job: { id: string; title: string; district: string; city?: string | null; salaryMin?: number | null; salaryMax?: number | null; showSalary?: boolean; type?: string; featured?: boolean; company?: { name: string } | null }): EmailJob {
  const k = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));
  const salary = job.showSalary !== false && (job.salaryMin || job.salaryMax)
    ? job.salaryMin && job.salaryMax ? `Rs. ${k(job.salaryMin)} – ${k(job.salaryMax)}` : `Rs. ${k((job.salaryMin || job.salaryMax)!)}+`
    : null;
  const TYPES: Record<string, string> = { FULL_TIME: 'Full time', PART_TIME: 'Part time', CONTRACT: 'Contract', INTERNSHIP: 'Internship', TEMPORARY: 'Temporary' };
  return { id: job.id, title: job.title, company: job.company?.name ?? '', district: job.district, city: job.city, salary, type: job.type ? TYPES[job.type] : undefined, featured: job.featured };
}

// ---------------------------------------------------------------- Admins

export type PendingReason = 'new' | 'edited' | 'reopened';

/** Sent to admins as soon as a job from an unverified company needs approval. */
export function adminPendingJobEmail(o: {
  lang: Lang; site: string; name: string; job: EmailJob; reason: PendingReason;
  postedBy: { name: string; email: string }; category?: string | null; queue: number;
}): Email {
  const { lang, site, job } = o;
  const rows: [string, string][] = [
    [tr(lang, 'pending.postedBy'), `${esc(o.postedBy.name)}<br><a href="mailto:${esc(o.postedBy.email)}" style="color:${C.blue};font-weight:500;">${esc(o.postedBy.email)}</a>`],
    [tr(lang, 'pending.company'), `${esc(job.company)} <span style="display:inline-block;margin-left:4px;padding:1px 8px;border-radius:999px;background:#FEF3C7;color:#92400E;font-size:12px;font-weight:700;">${tr(lang, 'pending.unverified')}</span>`],
  ];
  if (o.category) rows.push([tr(lang, 'pending.category'), esc(o.category)]);
  rows.push([tr(lang, 'pending.queue'), tr(lang, 'pending.queueValue', { n: o.queue })]);
  const body =
    h1(tr(lang, 'pending.title')) +
    p(common[lang].hi(esc(o.name.split(' ')[0]))) +
    p(tr(lang, `pending.${o.reason}`, { company: job.company })) +
    jobCard(job, `${site}/jobs/${job.id}`, common[lang].featured) +
    panel(details(rows), C.amber, '#FFFBEB') +
    button(tr(lang, 'pending.cta', {}, true), `${site}/admin`) +
    spacer(4) +
    iconLine('bulb', tr(lang, 'pending.tip'));
  return finish(lang, tr(lang, 'pending.subject', { title: job.title, company: job.company }, true), {
    lang, siteUrl: site, preheader: tr(lang, 'pending.pre', { company: job.company }, true), icon: 'hourglass', accent: C.amber, body,
    footerNote: tr(lang, 'admin.footer'), manageUrl: `${site}/admin`, manageLabel: tr(lang, 'admin.manage'),
  });
}

export interface DailyReport {
  seekers: number; employers: number; jobs: number; applications: number;
  approved: number; rejected: number; payments: number; revenue: number;
  pending: number; oldestPendingHours: number | null;
  failedPayments: number; liveJobs: number; expiringSoon: number; unverifiedCompanies: number;
}

/** 4-column grid of big numbers with labels (collapses neatly on phones because cells are fixed 25%). */
function statGrid(cells: { value: string; label: string; highlight?: boolean }[]) {
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 4) {
    rows.push(`<tr>${cells
      .slice(i, i + 4)
      .map(
        (c) => `<td width="25%" align="center" valign="top" class="dm-panel" style="width:25%;padding:16px 6px 14px;border:1px solid ${C.line};background:${c.highlight ? '#EFF6FF' : C.soft};">
          <div class="dm-text" style="font-family:Arial,sans-serif;font-size:26px;line-height:32px;font-weight:800;color:${c.highlight ? C.blueDark : C.ink};">${c.value}</div>
          <div style="font-family:-apple-system,'Segoe UI',Roboto,'Noto Sans Sinhala','Noto Sans Tamil',Arial,sans-serif;font-size:12px;line-height:16px;color:${C.slate};margin-top:4px;">${c.label}</div>
        </td>`,
      )
      .join('')}</tr>`);
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:4px 0 22px;border-radius:12px;">${rows.join('')}</table>`;
}

/** Morning summary of the last 24 hours, plus anything that needs an admin's attention. */
export function adminDailyReportEmail(o: { lang: Lang; site: string; name: string; date: Date; r: DailyReport }): Email {
  const { lang, site, r } = o;
  const n = (v: number) => v.toLocaleString('en-LK');
  const activity = r.seekers + r.employers + r.jobs + r.applications + r.approved + r.rejected + r.payments;
  const quiet = activity === 0;
  const dateLabel = fmtShort(o.date, lang);

  const queue =
    r.pending > 0
      ? panel(
          `<div class="dm-text" style="font-family:Arial,sans-serif;font-size:16px;line-height:22px;font-weight:700;color:${C.ink};margin-bottom:4px;">${icon('hourglass', 18, 'margin-right:6px;')}${r.pending === 1 ? tr(lang, 'report.queueTitle1') : tr(lang, 'report.queueTitle', { n: r.pending })}</div>` +
            p(r.oldestPendingHours && r.oldestPendingHours >= 1 ? tr(lang, 'report.queueOldest', { h: r.oldestPendingHours }) : tr(lang, 'report.queueOldestNew'), 'margin:0;font-size:14px;line-height:22px;'),
          C.amber,
          '#FFFBEB',
        )
      : iconLine('check', tr(lang, 'report.queueEmpty'), 'font-size:15px;');

  const payments = r.failedPayments > 0 ? iconLine('warning', r.failedPayments === 1 ? tr(lang, 'report.failed1') : tr(lang, 'report.failed', { n: r.failedPayments }), 'font-size:15px;') : iconLine('check', tr(lang, 'report.allGood'), 'font-size:15px;');

  const body =
    h1(quiet ? tr(lang, 'report.titleQuiet') : tr(lang, 'report.titleBusy')) +
    p(`${tr(lang, 'report.sub')} <span style="color:${C.muted};">${esc(dateLabel)}</span>`) +
    statGrid([
      { value: n(r.seekers), label: tr(lang, 'report.seekers') },
      { value: n(r.employers), label: tr(lang, 'report.employers') },
      { value: n(r.jobs), label: tr(lang, 'report.jobs') },
      { value: n(r.applications), label: tr(lang, 'report.apps') },
      { value: n(r.approved), label: tr(lang, 'report.approved') },
      { value: n(r.rejected), label: tr(lang, 'report.rejected') },
      { value: n(r.payments), label: tr(lang, 'report.payments') },
      { value: n(Math.round(r.revenue)), label: tr(lang, 'report.revenue'), highlight: r.revenue > 0 },
    ]) +
    queue +
    payments +
    p(tr(lang, 'report.health', { live: n(r.liveJobs), expiring: n(r.expiringSoon), unverified: n(r.unverifiedCompanies) }), `font-size:14px;line-height:22px;color:${C.muted};`) +
    button(r.pending > 0 ? tr(lang, 'report.ctaQueue', {}, true) : tr(lang, 'report.cta', {}, true), `${site}/admin`);

  const subject = r.pending > 0 ? tr(lang, 'report.subjectQueue', { date: dateLabel, n: r.pending }, true) : tr(lang, 'report.subject', { date: dateLabel }, true);
  return finish(lang, subject, {
    lang, siteUrl: site, preheader: tr(lang, 'report.pre', { seekers: r.seekers, jobs: r.jobs, apps: r.applications }, true), icon: 'insights', body,
    footerNote: tr(lang, 'report.footer'), manageUrl: `${site}/admin`, manageLabel: tr(lang, 'admin.manage'),
  });
}
