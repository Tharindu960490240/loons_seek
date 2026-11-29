/**
 * Rassa.lk email layout + building blocks.
 *
 * Built for real inboxes: table layout, inline styles, no images required (the logo is
 * pure HTML so it shows even when images are blocked), 600px max width that collapses on
 * phones, bulletproof buttons that work in Outlook, and a dark-mode palette for clients
 * that support it (Apple Mail, iOS, Outlook.com).
 */
import { Lang } from '../entities';
import { common } from './strings';
import type { IconName } from './icon-paths';

export const C = {
  blue: '#2563EB',
  blueDark: '#1D4ED8',
  sky: '#0EA5E9',
  teal: '#14B8A6',
  amber: '#F59E0B',
  green: '#059669',
  red: '#E11D48',
  ink: '#0F172A',
  slate: '#475569',
  muted: '#94A3B8',
  line: '#E2E8F0',
  bg: '#F1F5F9',
  soft: '#F8FAFC',
};

const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans Sinhala', 'Noto Sans Tamil', 'Iskoola Pota', 'Latha', Helvetica, Arial, sans-serif`;

/** Escape user-provided text (names, job titles, notes) before putting it in HTML. */
export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const p = (html: string, style = '') =>
  `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:26px;color:${C.slate};${style}">${html}</p>`;

export const h1 = (html: string) =>
  `<h1 class="dm-text" style="margin:0 0 12px;font-family:${FONT};font-size:26px;line-height:34px;font-weight:800;letter-spacing:-0.3px;color:${C.ink};">${html}</h1>`;

export const h2 = (html: string) =>
  `<h2 class="dm-text" style="margin:28px 0 12px;font-family:${FONT};font-size:18px;line-height:26px;font-weight:700;color:${C.ink};">${html}</h2>`;

/** Light tile colour behind the header icon, per accent (Outlook can't do transparent colours). */
const TINT: Record<string, string> = { '#2563EB': '#DBEAFE', '#E11D48': '#FFE4E6', '#059669': '#D1FAE5', '#F59E0B': '#FEF3C7', '#14B8A6': '#CCFBF1' };

/**
 * An icon image. Icons are embedded in the email (cid:icon-NAME), so they show even with
 * images switched off; templates.ts attaches the PNGs automatically.
 */
export const icon = (name: IconName, size = 18, style = '') =>
  `<img src="cid:icon-${name}" width="${size}" height="${size}" alt="" style="display:inline-block;width:${size}px;height:${size}px;border:0;outline:none;vertical-align:-3px;${style}">`;

/** A short line led by an inline icon (tips, notes). */
export const iconLine = (name: IconName, html: string, style = '') =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;"><tr>
    <td valign="top" width="28" style="width:28px;padding-top:2px;">${icon(name, 20)}</td>
    <td valign="top" style="font-family:${FONT};font-size:14px;line-height:22px;color:${C.slate};${style}">${html}</td>
  </tr></table>`;

export const spacer = (h = 16) => `<div style="height:${h}px;line-height:${h}px;font-size:1px;">&nbsp;</div>`;

/** Bulletproof button: VML for Outlook desktop, a padded link everywhere else. */
export function button(label: string, href: string, color = C.blue) {
  const safe = esc(href);
  return `
<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="btn-wrap" style="margin:8px 0 8px;">
  <tr><td align="center" bgcolor="${color}" style="border-radius:999px;background:${color};">
    <!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${safe}" style="height:50px;v-text-anchor:middle;width:260px;" arcsize="50%" stroke="f" fillcolor="${color}"><w:anchorlock/><center style="color:#ffffff;font-family:Arial,sans-serif;font-size:16px;font-weight:bold;">${esc(label)}</center></v:roundrect><![endif]-->
    <!--[if !mso]><!-->
    <a href="${safe}" class="btn" target="_blank" style="display:inline-block;padding:15px 34px;font-family:${FONT};font-size:16px;font-weight:700;line-height:20px;color:#ffffff;text-decoration:none;border-radius:999px;">${esc(label)}</a>
    <!--<![endif]-->
  </td></tr>
</table>`;
}

/** A soft panel, e.g. for interview details or a receipt. */
export function panel(inner: string, accent = C.blue, bg = '#EFF6FF') {
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 20px;">
  <tr><td class="dm-panel" style="background:${bg};border-left:4px solid ${accent};border-radius:12px;padding:18px 20px;">${inner}</td></tr>
</table>`;
}

/** Label / value rows (interview details, receipts). */
export function details(rows: [string, string][]) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows
    .map(
      ([k, v]) => `
  <tr>
    <td valign="top" class="stack" style="padding:6px 12px 6px 0;width:130px;font-family:${FONT};font-size:14px;line-height:22px;color:${C.muted};font-weight:600;">${k}</td>
    <td valign="top" class="stack dm-text" style="padding:6px 0;font-family:${FONT};font-size:15px;line-height:22px;color:${C.ink};font-weight:600;">${v}</td>
  </tr>`,
    )
    .join('')}</table>`;
}

const AVATAR_COLORS = ['#2563EB', '#0D9488', '#7C3AED', '#EA580C', '#0284C7', '#DB2777', '#16A34A', '#CA8A04'];
const initials = (name: string) => name.split(/\s+/).filter((w) => /^\p{L}/u.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';
const colorFor = (s: string) => AVATAR_COLORS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_COLORS.length];

export interface EmailJob {
  id: string;
  title: string;
  company: string;
  district: string;
  city?: string | null;
  salary?: string | null;
  type?: string;
  featured?: boolean;
}

/** A job "card" row with company initials, title, location, salary and type pills. */
export function jobCard(job: EmailJob, href: string, featuredLabel = 'Featured') {
  const pill = (text: string, fg: string, bg: string) =>
    `<span style="display:inline-block;margin:6px 6px 0 0;padding:3px 10px;border-radius:999px;background:${bg};color:${fg};font-family:${FONT};font-size:12px;font-weight:600;line-height:18px;">${text}</span>`;
  return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 12px;">
  <tr><td class="dm-card" style="border:1px solid ${job.featured ? '#FCD34D' : C.line};border-radius:14px;padding:16px;background:#ffffff;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td valign="top" width="52" style="width:52px;padding-right:14px;">
        <div style="width:44px;height:44px;border-radius:12px;background:${colorFor(job.company)};color:#ffffff;font-family:${FONT};font-size:16px;font-weight:800;line-height:44px;text-align:center;">${esc(initials(job.company))}</div>
      </td>
      <td valign="top">
        ${job.featured ? pill(icon('bolt', 13, 'vertical-align:-2px;margin-right:3px;') + esc(featuredLabel), '#92400E', '#FEF3C7') + '<br>' : ''}
        <a href="${esc(href)}" target="_blank" class="dm-text" style="font-family:${FONT};font-size:17px;line-height:24px;font-weight:700;color:${C.ink};text-decoration:none;">${esc(job.title)}</a>
        <div style="font-family:${FONT};font-size:14px;line-height:21px;color:${C.slate};margin-top:2px;">${esc(job.company)} · ${esc(job.city ? `${job.city}, ${job.district}` : job.district)}</div>
        ${job.salary ? pill(esc(job.salary), '#065F46', '#D1FAE5') : ''}${job.type ? pill(esc(job.type), C.blueDark, '#DBEAFE') : ''}
      </td>
    </tr></table>
  </td></tr>
</table>`;
}

export interface LayoutOptions {
  lang: Lang;
  siteUrl: string;
  /** Hidden preview line shown next to the subject in the inbox. */
  preheader: string;
  /** Header icon (Material icon name) and accent colour at the top of the card. */
  icon?: IconName;
  accent?: string;
  body: string;
  /** Why the user is getting this email + where to manage it. */
  footerNote?: string;
  manageUrl?: string;
  manageLabel?: string;
}

export function layout(o: LayoutOptions) {
  const t = common[o.lang];
  const accent = o.accent ?? C.blue;
  const htmlLang = o.lang === 'SI' ? 'si' : o.lang === 'TA' ? 'ta' : 'en';
  return `<!DOCTYPE html>
<html lang="${htmlLang}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>Rassa.lk</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
  body,table,td,a { -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
  table,td { mso-table-lspace:0pt; mso-table-rspace:0pt; }
  body { margin:0 !important; padding:0 !important; width:100% !important; }
  a { color:${C.blue}; }
  .btn:hover { opacity:.92; }
  @media screen and (max-width:620px) {
    .container { width:100% !important; }
    .px { padding-left:20px !important; padding-right:20px !important; }
    .outer { padding:12px 8px !important; }
    .btn-wrap, .btn-wrap td { width:100% !important; }
    .btn { display:block !important; text-align:center !important; }
    .stack { display:block !important; width:100% !important; padding:0 !important; }
    .stack + .stack { padding-bottom:10px !important; }
    h1 { font-size:23px !important; line-height:31px !important; }
  }
  @media (prefers-color-scheme: dark) {
    .dm-bg { background:#0B1220 !important; }
    .dm-card { background:#111A2E !important; border-color:#1E293B !important; }
    .dm-panel { background:#16213A !important; }
    .dm-tile { background:#E2E8F0 !important; }
    .dm-text, .dm-text a { color:#E2E8F0 !important; }
    .dm-card p, .dm-card td { color:#CBD5E1 !important; }
    .dm-card b, .dm-card h1, .dm-card h2 { color:#F1F5F9 !important; }
    .dm-card a { color:#7AA2FF !important; }
    .dm-card a.btn { color:#ffffff !important; }
  }
</style>
</head>
<body class="dm-bg" style="margin:0;padding:0;background:${C.bg};">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.bg};opacity:0;">${esc(o.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="dm-bg" style="background:${C.bg};">
    <tr><td align="center" class="outer" style="padding:32px 16px;">
      <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="container" style="max-width:600px;">

        <!-- Logo -->
        <tr><td align="left" class="px" style="padding:0 8px 20px;">
          <a href="${esc(o.siteUrl)}" target="_blank" style="text-decoration:none;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
              <td width="38" height="38" align="center" bgcolor="${C.blue}" style="width:38px;height:38px;border-radius:11px;background:${C.blue};background-image:linear-gradient(135deg,${C.blue} 0%,${C.sky} 60%,${C.teal} 100%);font-family:${FONT};font-size:21px;font-weight:900;color:#ffffff;line-height:38px;">R</td>
              <td class="dm-text" style="padding-left:10px;font-family:${FONT};font-size:21px;font-weight:800;letter-spacing:-0.4px;color:${C.ink};">Rassa<span style="color:${C.blue};">.lk</span></td>
            </tr></table>
          </a>
        </td></tr>

        <!-- Card -->
        <tr><td class="dm-card" style="background:#ffffff;border-radius:20px;border:1px solid ${C.line};overflow:hidden;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
            <tr><td height="6" style="height:6px;line-height:6px;font-size:1px;background:${accent};background-image:linear-gradient(90deg,${accent},${C.sky},${C.teal});">&nbsp;</td></tr>
            ${o.icon ? `<tr><td class="px" style="padding:32px 40px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
                <td width="56" height="56" align="center" valign="middle" bgcolor="${TINT[accent] ?? '#DBEAFE'}" class="dm-tile" style="width:56px;height:56px;border-radius:16px;background:${TINT[accent] ?? '#DBEAFE'};">${icon(o.icon, 30, 'vertical-align:middle;')}</td>
              </tr></table>
            </td></tr>` : ''}
            <tr><td class="px" style="padding:${o.icon ? '20px' : '36px'} 40px 36px;">
              ${o.body}
            </td></tr>
          </table>
        </td></tr>

        <!-- Footer -->
        <tr><td class="px" style="padding:24px 24px 8px;text-align:center;">
          ${o.footerNote ? `<p style="margin:0 0 10px;font-family:${FONT};font-size:13px;line-height:20px;color:${C.muted};">${o.footerNote}</p>` : ''}
          <p style="margin:0 0 10px;font-family:${FONT};font-size:13px;line-height:20px;">
            <a href="${esc(o.siteUrl)}/jobs" style="color:${C.slate};text-decoration:none;font-weight:600;">${t.findJobs}</a>
            &nbsp;·&nbsp;
            <a href="${esc(o.manageUrl ?? o.siteUrl + '/dashboard')}" style="color:${C.slate};text-decoration:none;font-weight:600;">${o.manageLabel ?? t.account}</a>
            &nbsp;·&nbsp;
            <a href="mailto:support@rassa.lk" style="color:${C.slate};text-decoration:none;font-weight:600;">${t.help}</a>
          </p>
          <p style="margin:0;font-family:${FONT};font-size:12px;line-height:18px;color:${C.muted};">© ${new Date().getFullYear()} Rassa.lk · Colombo, Sri Lanka</p>
        </td></tr>
      </table>
      <!--[if mso]></td></tr></table><![endif]-->
    </td></tr>
  </table>
</body>
</html>`;
}

/** Plain-text version for clients that don't render HTML (and better spam scores). */
export function toText(html: string) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(style|head|title)[\s\S]*?<\/\1>/gi, '')
    .replace(/<div style="display:none[\s\S]*?<\/div>/i, '')
    .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_m, href, text) => {
      const label = text.replace(/<[^>]+>/g, '').trim();
      return label && !href.includes(label) ? `${label} (${href})` : href;
    })
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h1|h2|tr|div|table)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#\d+;/g, '')
    .replace(/[ \t]+/g, ' ')
    .split('\n').map((l) => l.trim()).join('\n')
    .replace(/^R\nRassa\.lk/, 'Rassa.lk')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
