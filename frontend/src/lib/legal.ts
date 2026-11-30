/**
 * Privacy Policy and Terms of Use content, in English, Sinhala and Tamil.
 *
 * DRAFT: written to match how Loons Seek actually handles data, but it has NOT been reviewed by a lawyer.
 * Have a Sri Lankan lawyer check it (especially against the Personal Data Protection Act, No. 9 of 2022)
 * before launch, and have a native speaker check the Sinhala and Tamil.
 *
 * To change your business details, edit LEGAL below; the text picks them up through {placeholders}.
 * When you publish a new version, change LEGAL.version AND TERMS_VERSION in backend/src/common/constants.ts
 * so new sign-ups are recorded against the right version.
 */
import type { Lang } from './api';

export const LEGAL = {
  /** Registered business name, as on your business registration certificate. */
  company: 'Loons Lab',
  /** Registered business address. Leave empty to hide the line until you have one. */
  address: '',
  /** Inbox that answers privacy and data requests. Make sure someone reads it. */
  email: 'privacy@loonslab.com',
  site: 'Loons Seek',
  /** Date this version takes effect (YYYY-MM-DD). Also used as the version id stored on each account. */
  version: '2026-12-01',
};

/** A paragraph is a string; an array of strings renders as a bullet list. */
export type Block = string | string[];
export type Section = { id: string; h: string; p: Block[] };
export type LegalDoc = { title: string; intro: string; sections: Section[] };
export type DocKey = 'privacy' | 'terms';

/** Replaces {company}, {email}, {site} with the values in LEGAL. */
export function fill(s: string) {
  return s.replace(/\{(company|email|site)\}/g, (_, k: 'company' | 'email' | 'site') => LEGAL[k]);
}

// ───────────────────────────────── PRIVACY ─────────────────────────────────

const privacyEn: LegalDoc = {
  title: 'Privacy Policy',
  intro:
    'This policy explains what personal information {company} collects when you use {site}, why we collect it, who we share it with and the choices you have.',
  sections: [
    {
      id: 'who',
      h: 'Who we are',
      p: [
        '{company} runs {site}, a job portal for Sri Lanka. For the purposes of the Personal Data Protection Act, No. 9 of 2022, we are the controller of the personal data described here. You can reach us at {email}.',
      ],
    },
    {
      id: 'collect',
      h: 'Information we collect',
      p: [
        'We collect only what we need to run the service:',
        [
          'Account details: your name, email address, optional mobile number, preferred language and a securely hashed password (we never store or see your actual password).',
          'Job seeker profile: headline, summary, district, skills, years of experience, availability date and any CV you upload.',
          'Employer details: company name, description, industry, website, logo and the job advertisements you post.',
          'Applications: the jobs you apply for, your cover note, the status the employer sets and any interview times.',
          'Job alerts: the keywords, categories, districts and channels (email, SMS, WhatsApp) you choose.',
          'Payments: for featured listings, the order number, amount, date and result. Your card or bank details are entered on PayHere\'s page and never reach us.',
          'Technical data: our hosting provider records IP addresses, browser type and request logs to keep the site secure and working.',
        ],
      ],
    },
    {
      id: 'use',
      h: 'How we use it',
      p: [
        [
          'To create and secure your account and let you sign in.',
          'To show job ads and company pages to visitors.',
          'To send your application to the employer you applied to, and tell you when its status changes.',
          'To send the job alerts you set up, by the channels you choose.',
          'To review job ads before they go live and to prevent fake jobs, fraud and abuse.',
          'To process payments for featured listings and keep accounting records.',
          'To send messages you need, such as password reset links and important service notices.',
        ],
        'We do not sell your personal information, and we do not use it for third-party advertising.',
      ],
    },
    {
      id: 'share',
      h: 'Who can see your information',
      p: [
        [
          'Employers: when you apply for a job, that employer can see your name, contact details, profile, CV and cover note. Employers you have not applied to cannot see them. Each employer is responsible for how it uses your application.',
          'The public: job ads and company profiles are public. Seeker profiles and CVs are not.',
          'Our administrators: a small team can access records to moderate content, help with support requests and keep the service safe.',
          'Service providers: companies that run parts of the service for us (listed below), only for that purpose.',
          'Authorities: when the law requires it, or to protect someone\'s safety or our legal rights.',
        ],
      ],
    },
    {
      id: 'providers',
      h: 'Service providers and transfers outside Sri Lanka',
      p: [
        'We use these providers. Some of them store or process data outside Sri Lanka, mainly in Singapore and the United States:',
        [
          'Vercel: website hosting and private file storage for CVs and logos (servers in Singapore).',
          'Neon: database hosting (servers in Singapore).',
          'Our email delivery provider: sends account emails and job alerts.',
          'Notify.lk: sends SMS alerts in Sri Lanka.',
          'Meta (WhatsApp Business): sends WhatsApp alerts if you choose them.',
          'PayHere: processes payments for featured listings.',
        ],
        'We choose providers that protect data with security measures and contractual commitments, and we only give them what they need.',
      ],
    },
    {
      id: 'alerts',
      h: 'Messages and job alerts',
      p: [
        'Job alerts are optional. You can pause or delete any alert, or change its channel, from your dashboard at any time. Each alert email also links back to these settings. We will still send messages that relate to your account, such as password resets and application updates.',
      ],
    },
    {
      id: 'storage',
      h: 'Cookies and storage on your device',
      p: [
        'We do not use advertising or tracking cookies. The site stores a few items in your browser\'s local storage: your sign-in session, your language and your light or dark mode choice. If you install the site as an app, it keeps a copy of some pages so they open offline. Clearing your browser data removes all of these.',
      ],
    },
    {
      id: 'retention',
      h: 'How long we keep it',
      p: [
        [
          'Account and profile: while your account is open. When you ask us to delete your account, we delete or anonymise it within 30 days.',
          'Applications: while the account is open, so you and the employer can refer back to them, unless you ask us to delete them sooner.',
          'Payment records: for as long as Sri Lankan tax and accounting laws require.',
          'Server logs: for a short period, normally no more than 30 days.',
        ],
        'Copies already sent to an employer (for example, a CV they downloaded) are held by that employer under its own policies.',
      ],
    },
    {
      id: 'security',
      h: 'How we protect it',
      p: [
        'Passwords are hashed with bcrypt. All traffic is encrypted with HTTPS. CVs are kept in private storage and are only given to signed-in users who are allowed to see them. Password reset links expire after 30 minutes, and changing your password signs out your other sessions. No system is perfectly secure, so please use a strong password that you do not use elsewhere.',
      ],
    },
    {
      id: 'rights',
      h: 'Your rights',
      p: [
        'Under the Personal Data Protection Act you can ask us to:',
        [
          'give you a copy of the personal data we hold about you;',
          'correct data that is wrong or incomplete;',
          'delete your data, or stop using it, where the law allows;',
          'withdraw consent you have given (this does not affect what we did before);',
          'review a decision made only by automated means that significantly affects you.',
        ],
        'You can update most of your details yourself in your dashboard. For anything else, email {email} from the address on your account. We will reply within 21 working days. If you are not satisfied with our answer, you can complain to the Data Protection Authority of Sri Lanka.',
      ],
    },
    {
      id: 'children',
      h: 'Age limit',
      p: [
        'You must be at least 16 to use {site}. If you are under 18, please make sure a parent or guardian agrees before you create an account. If we learn that a child under 16 has an account, we will delete it.',
      ],
    },
    {
      id: 'changes',
      h: 'Changes to this policy',
      p: [
        'If we change this policy, we will update the date at the top of this page. If the change is significant, we will also email you or show a notice on the site before it takes effect.',
      ],
    },
    {
      id: 'contact',
      h: 'Contact us',
      p: ['Questions or requests about your personal data: {email}.'],
    },
  ],
};

const privacySi: LegalDoc = {
  title: 'පෞද්ගලිකත්ව ප්‍රතිපත්තිය',
  intro:
    'ඔබ {site} භාවිත කරන විට {company} එකතු කරන පුද්ගලික තොරතුරු මොනවාද, ඒවා එකතු කරන්නේ ඇයි, ඒවා බෙදා ගන්නේ කා සමඟද සහ ඔබට ඇති තේරීම් මොනවාද යන්න මෙම ප්‍රතිපත්තිය පැහැදිලි කරයි.',
  sections: [
    {
      id: 'who',
      h: 'අපි කවුරුද',
      p: [
        '{company} විසින් ශ්‍රී ලංකාව සඳහා වූ රැකියා වෙබ් අඩවියක් වන {site} පවත්වාගෙන යයි. 2022 අංක 9 දරන පුද්ගලික දත්ත ආරක්ෂණ පනතේ අරමුණු සඳහා, මෙහි විස්තර කර ඇති පුද්ගලික දත්තවල පාලකයා අපයි. ඔබට {email} හරහා අප හා සම්බන්ධ විය හැක.',
      ],
    },
    {
      id: 'collect',
      h: 'අප එකතු කරන තොරතුරු',
      p: [
        'සේවාව ක්‍රියාත්මක කිරීමට අවශ්‍ය දේ පමණක් අපි එකතු කරමු:',
        [
          'ගිණුම් විස්තර: ඔබේ නම, ඊමේල් ලිපිනය, අත්‍යවශ්‍ය නොවන ජංගම අංකය, කැමති භාෂාව සහ ආරක්ෂිතව hash කළ මුරපදය (ඔබේ සැබෑ මුරපදය අපි කිසිවිටෙක ගබඩා කරන්නේ හෝ දකින්නේ නැත).',
          'රැකියා අපේක්ෂක පැතිකඩ: මාතෘකාව, සාරාංශය, දිස්ත්‍රික්කය, කුසලතා, පළපුරුදු වසර ගණන, ලබා ගත හැකි දිනය සහ ඔබ උඩුගත කරන CV පත්‍රය.',
          'සේවා යෝජක විස්තර: සමාගමේ නම, විස්තරය, කර්මාන්තය, වෙබ් අඩවිය, ලාංඡනය සහ ඔබ පළ කරන රැකියා දැන්වීම්.',
          'අයදුම්පත්: ඔබ අයදුම් කරන රැකියා, ඔබේ ආවරණ සටහන, සේවා යෝජකයා සකසන තත්ත්වය සහ සම්මුඛ පරීක්ෂණ වේලාවන්.',
          'රැකියා ඇඟවීම්: ඔබ තෝරන මූල පද, ප්‍රවර්ග, දිස්ත්‍රික්ක සහ මාධ්‍ය (ඊමේල්, SMS, WhatsApp).',
          'ගෙවීම්: විශේෂාංගගත දැන්වීම් සඳහා ඇණවුම් අංකය, මුදල, දිනය සහ ප්‍රතිඵලය. ඔබේ කාඩ්පත් හෝ බැංකු විස්තර ඇතුළත් කරන්නේ PayHere පිටුවේ වන අතර ඒවා කිසිවිටෙක අප වෙත නොපැමිණේ.',
          'තාක්ෂණික දත්ත: අඩවිය ආරක්ෂිතව හා නිසි ලෙස ක්‍රියාත්මක කිරීමට අපගේ සත්කාරක සේවාව IP ලිපින, බ්‍රවුසර වර්ගය සහ ඉල්ලීම් ලොග සටහන් කරයි.',
        ],
      ],
    },
    {
      id: 'use',
      h: 'අපි එය භාවිත කරන ආකාරය',
      p: [
        [
          'ඔබේ ගිණුම සෑදීමට, ආරක්ෂා කිරීමට සහ ඔබට පිවිසීමට ඉඩ දීමට.',
          'අමුත්තන්ට රැකියා දැන්වීම් සහ සමාගම් පිටු පෙන්වීමට.',
          'ඔබ අයදුම් කළ සේවා යෝජකයාට ඔබේ අයදුම්පත යැවීමට සහ එහි තත්ත්වය වෙනස් වූ විට ඔබට දැනුම් දීමට.',
          'ඔබ සකසන රැකියා ඇඟවීම් ඔබ තෝරන මාධ්‍යයෙන් යැවීමට.',
          'රැකියා දැන්වීම් සජීවී වීමට පෙර සමාලෝචනය කිරීමට සහ ව්‍යාජ රැකියා, වංචා හා අපයෝජන වැළැක්වීමට.',
          'විශේෂාංගගත දැන්වීම් සඳහා ගෙවීම් සැකසීමට සහ ගිණුම් වාර්තා තබා ගැනීමට.',
          'මුරපද යළි සැකසීමේ සබැඳි සහ වැදගත් සේවා දැනුම්දීම් වැනි ඔබට අවශ්‍ය පණිවිඩ යැවීමට.',
        ],
        'අපි ඔබේ පුද්ගලික තොරතුරු විකුණන්නේ නැති අතර, තෙවන පාර්ශ්ව වෙළඳ දැන්වීම් සඳහා භාවිත කරන්නේ ද නැත.',
      ],
    },
    {
      id: 'share',
      h: 'ඔබේ තොරතුරු දැකිය හැක්කේ කාටද',
      p: [
        [
          'සේවා යෝජකයින්: ඔබ රැකියාවකට අයදුම් කළ විට, එම සේවා යෝජකයාට ඔබේ නම, සම්බන්ධතා විස්තර, පැතිකඩ, CV පත්‍රය සහ ආවරණ සටහන දැකිය හැක. ඔබ අයදුම් නොකළ සේවා යෝජකයින්ට ඒවා දැකිය නොහැක. ඔබේ අයදුම්පත භාවිත කරන ආකාරය පිළිබඳ වගකීම එක් එක් සේවා යෝජකයා සතුය.',
          'මහජනතාව: රැකියා දැන්වීම් සහ සමාගම් පැතිකඩ ප්‍රසිද්ධය. අපේක්ෂක පැතිකඩ සහ CV ප්‍රසිද්ධ නොවේ.',
          'අපගේ පරිපාලකයින්: අන්තර්ගතය මධ්‍යස්ථ කිරීමට, සහාය ඉල්ලීම්වලට උදව් කිරීමට සහ සේවාව ආරක්ෂිතව තබා ගැනීමට කුඩා කණ්ඩායමකට වාර්තා වෙත ප්‍රවේශ විය හැක.',
          'සේවා සපයන්නන්: අප වෙනුවෙන් සේවාවේ කොටස් ක්‍රියාත්මක කරන සමාගම් (පහත ලැයිස්තුගත කර ඇත), එම අරමුණ සඳහා පමණි.',
          'බලධාරීන්: නීතියෙන් අවශ්‍ය වූ විට, හෝ යමෙකුගේ ආරක්ෂාව හෝ අපගේ නීතිමය අයිතිවාසිකම් ආරක්ෂා කිරීමට.',
        ],
      ],
    },
    {
      id: 'providers',
      h: 'සේවා සපයන්නන් සහ ශ්‍රී ලංකාවෙන් පිටත දත්ත යැවීම',
      p: [
        'අපි මෙම සේවා සපයන්නන් භාවිත කරමු. ඔවුන්ගෙන් සමහරක් ප්‍රධාන වශයෙන් සිංගප්පූරුවේ සහ එක්සත් ජනපදයේ, ශ්‍රී ලංකාවෙන් පිටත දත්ත ගබඩා කරයි හෝ සකසයි:',
        [
          'Vercel: වෙබ් අඩවි සත්කාරකත්වය සහ CV හා ලාංඡන සඳහා පෞද්ගලික ගොනු ගබඩාව (සිංගප්පූරුවේ සේවාදායක).',
          'Neon: දත්ත සමුදා සත්කාරකත්වය (සිංගප්පූරුවේ සේවාදායක).',
          'අපගේ ඊමේල් බෙදාහැරීමේ සේවාව: ගිණුම් ඊමේල් සහ රැකියා ඇඟවීම් යවයි.',
          'Notify.lk: ශ්‍රී ලංකාව තුළ SMS ඇඟවීම් යවයි.',
          'Meta (WhatsApp Business): ඔබ තෝරා ගන්නේ නම් WhatsApp ඇඟවීම් යවයි.',
          'PayHere: විශේෂාංගගත දැන්වීම් සඳහා ගෙවීම් සකසයි.',
        ],
        'ආරක්ෂක පියවර සහ ගිවිසුම්ගත බැඳීම් මගින් දත්ත ආරක්ෂා කරන සේවා සපයන්නන් අපි තෝරා ගන්නා අතර, ඔවුන්ට අවශ්‍ය දේ පමණක් ලබා දෙමු.',
      ],
    },
    {
      id: 'alerts',
      h: 'පණිවිඩ සහ රැකියා ඇඟවීම්',
      p: [
        'රැකියා ඇඟවීම් අත්‍යවශ්‍ය නොවේ. ඔබේ උපකරණ පුවරුවෙන් ඕනෑම වේලාවක ඕනෑම ඇඟවීමක් නවතා තැබීමට, මකා දැමීමට හෝ එහි මාධ්‍යය වෙනස් කිරීමට ඔබට හැකිය. සෑම ඇඟවීම් ඊමේල් පණිවිඩයකම මෙම සැකසුම් වෙත සබැඳියක් ඇත. මුරපද යළි සැකසීම් සහ අයදුම්පත් යාවත්කාලීන කිරීම් වැනි ඔබේ ගිණුමට අදාළ පණිවිඩ අපි තවදුරටත් යවන්නෙමු.',
      ],
    },
    {
      id: 'storage',
      h: 'Cookies සහ ඔබේ උපාංගයේ ගබඩා කිරීම',
      p: [
        'අපි වෙළඳ දැන්වීම් හෝ ලුහුබැඳීමේ cookies භාවිත නොකරමු. අඩවිය ඔබේ බ්‍රවුසරයේ local storage තුළ අයිතම කිහිපයක් ගබඩා කරයි: ඔබේ පිවිසුම් සැසිය, ඔබේ භාෂාව සහ ආලෝක හෝ අඳුරු ප්‍රකාරය. ඔබ අඩවිය යෙදුමක් ලෙස ස්ථාපනය කළහොත්, නොබැඳි ලෙස විවෘත වීම සඳහා සමහර පිටුවල පිටපතක් තබා ගනී. ඔබේ බ්‍රවුසර දත්ත හිස් කිරීමෙන් මේ සියල්ල ඉවත් වේ.',
      ],
    },
    {
      id: 'retention',
      h: 'අපි එය කොපමණ කාලයක් තබා ගන්නේද',
      p: [
        [
          'ගිණුම සහ පැතිකඩ: ඔබේ ගිණුම විවෘතව ඇති තාක් කල්. ඔබේ ගිණුම මකා දැමීමට ඔබ ඉල්ලූ විට, දින 30ක් ඇතුළත අපි එය මකා දමමු හෝ නිර්නාමික කරමු.',
          'අයදුම්පත්: ඔබට සහ සේවා යෝජකයාට ඒවා නැවත බැලීමට හැකි වන පරිදි ගිණුම විවෘතව ඇති තාක් කල්, ඔබ ඊට පෙර මකා දැමීමට ඉල්ලුවහොත් මිස.',
          'ගෙවීම් වාර්තා: ශ්‍රී ලංකාවේ බදු සහ ගිණුම්කරණ නීති අවශ්‍ය කරන කාලය සඳහා.',
          'සේවාදායක ලොග: කෙටි කාලයක් සඳහා, සාමාන්‍යයෙන් දින 30කට නොවැඩි.',
        ],
        'දැනටමත් සේවා යෝජකයෙකුට යවා ඇති පිටපත් (උදාහරණයක් ලෙස, ඔවුන් බාගත කළ CV පත්‍රයක්) එම සේවා යෝජකයා සිය ප්‍රතිපත්ති යටතේ තබා ගනී.',
      ],
    },
    {
      id: 'security',
      h: 'අපි එය ආරක්ෂා කරන ආකාරය',
      p: [
        'මුරපද bcrypt මගින් hash කරනු ලැබේ. සියලු ගමනාගමනය HTTPS මගින් සංකේතනය කෙරේ. CV පත්‍ර පෞද්ගලික ගබඩාවක තබා ඇති අතර ඒවා දැකීමට අවසර ඇති පිවිසි පරිශීලකයින්ට පමණක් ලබා දෙනු ලැබේ. මුරපද යළි සැකසීමේ සබැඳි මිනිත්තු 30කින් කල් ඉකුත් වන අතර, මුරපදය වෙනස් කිරීමෙන් ඔබේ අනෙකුත් සැසි වලින් ඉවත් වේ. කිසිදු පද්ධතියක් පරිපූර්ණ ලෙස ආරක්ෂිත නොවන බැවින්, වෙනත් තැනක භාවිත නොකරන ශක්තිමත් මුරපදයක් භාවිත කරන්න.',
      ],
    },
    {
      id: 'rights',
      h: 'ඔබේ අයිතිවාසිකම්',
      p: [
        'පුද්ගලික දත්ත ආරක්ෂණ පනත යටතේ ඔබට අපෙන් ඉල්ලා සිටිය හැක්කේ:',
        [
          'අප සතුව ඇති ඔබ පිළිබඳ පුද්ගලික දත්තවල පිටපතක් ලබා දෙන ලෙස;',
          'වැරදි හෝ අසම්පූර්ණ දත්ත නිවැරදි කරන ලෙස;',
          'නීතිය ඉඩ දෙන අවස්ථාවල ඔබේ දත්ත මකා දමන ලෙස හෝ භාවිතය නවත්වන ලෙස;',
          'ඔබ ලබා දී ඇති කැමැත්ත ඉල්ලා අස්කර ගැනීමට (මෙය අප කලින් කළ දෙයට බලපාන්නේ නැත);',
          'ඔබට සැලකිය යුතු ලෙස බලපාන, ස්වයංක්‍රීය ක්‍රම මගින් පමණක් ගත් තීරණයක් සමාලෝචනය කරන ලෙස.',
        ],
        'ඔබේ බොහෝ විස්තර ඔබේ උපකරණ පුවරුවෙන් ඔබටම යාවත්කාලීන කළ හැක. වෙනත් ඕනෑම දෙයක් සඳහා, ඔබේ ගිණුමේ ඊමේල් ලිපිනයෙන් {email} වෙත ලියන්න. අපි වැඩ කරන දින 21ක් ඇතුළත පිළිතුරු දෙන්නෙමු. අපගේ පිළිතුර ගැන ඔබ සෑහීමකට පත් නොවන්නේ නම්, ශ්‍රී ලංකා දත්ත ආරක්ෂණ අධිකාරියට පැමිණිලි කළ හැක.',
      ],
    },
    {
      id: 'children',
      h: 'වයස් සීමාව',
      p: [
        '{site} භාවිත කිරීමට ඔබ අවම වශයෙන් වයස අවුරුදු 16 විය යුතුය. ඔබ වයස අවුරුදු 18ට අඩු නම්, ගිණුමක් සෑදීමට පෙර දෙමාපියෙකු හෝ භාරකරුවෙකු එකඟ වන බවට වග බලා ගන්න. වයස අවුරුදු 16ට අඩු දරුවෙකුට ගිණුමක් ඇති බව අප දැනගතහොත්, අපි එය මකා දමන්නෙමු.',
      ],
    },
    {
      id: 'changes',
      h: 'මෙම ප්‍රතිපත්තියේ වෙනස්කම්',
      p: [
        'අපි මෙම ප්‍රතිපත්තිය වෙනස් කළහොත්, මෙම පිටුවේ ඉහළ ඇති දිනය යාවත්කාලීන කරන්නෙමු. වෙනස සැලකිය යුතු නම්, එය ක්‍රියාත්මක වීමට පෙර අපි ඔබට ඊමේල් කරන්නෙමු හෝ අඩවියේ දැනුම්දීමක් පෙන්වන්නෙමු.',
      ],
    },
    {
      id: 'contact',
      h: 'අප අමතන්න',
      p: ['ඔබේ පුද්ගලික දත්ත පිළිබඳ ප්‍රශ්න හෝ ඉල්ලීම්: {email}.'],
    },
  ],
};

const privacyTa: LegalDoc = {
  title: 'தனியுரிமைக் கொள்கை',
  intro:
    'நீங்கள் {site} ஐப் பயன்படுத்தும்போது {company} எந்தத் தனிப்பட்ட தகவல்களைச் சேகரிக்கிறது, ஏன் சேகரிக்கிறது, யாருடன் பகிர்கிறது, உங்களுக்கு உள்ள தெரிவுகள் என்ன என்பதை இந்தக் கொள்கை விளக்குகிறது.',
  sections: [
    {
      id: 'who',
      h: 'நாங்கள் யார்',
      p: [
        '{company} இலங்கைக்கான வேலைவாய்ப்பு இணையதளமான {site} ஐ நடத்துகிறது. 2022 ஆம் ஆண்டின் 9 ஆம் இலக்க தனிப்பட்ட தரவுப் பாதுகாப்புச் சட்டத்தின் நோக்கங்களுக்காக, இங்கு விவரிக்கப்பட்டுள்ள தனிப்பட்ட தரவின் கட்டுப்பாட்டாளர் நாங்களே. {email} மூலம் எங்களைத் தொடர்புகொள்ளலாம்.',
      ],
    },
    {
      id: 'collect',
      h: 'நாங்கள் சேகரிக்கும் தகவல்கள்',
      p: [
        'சேவையை நடத்தத் தேவையானவற்றை மட்டுமே சேகரிக்கிறோம்:',
        [
          'கணக்கு விவரங்கள்: உங்கள் பெயர், மின்னஞ்சல் முகவரி, விருப்பத்தேர்வான கைபேசி எண், விரும்பிய மொழி மற்றும் பாதுகாப்பாக hash செய்யப்பட்ட கடவுச்சொல் (உங்கள் உண்மையான கடவுச்சொல்லை நாங்கள் ஒருபோதும் சேமிப்பதோ பார்ப்பதோ இல்லை).',
          'வேலை தேடுபவர் சுயவிவரம்: தலைப்பு, சுருக்கம், மாவட்டம், திறன்கள், அனுபவ ஆண்டுகள், கிடைக்கும் தேதி மற்றும் நீங்கள் பதிவேற்றும் CV.',
          'வேலை வழங்குநர் விவரங்கள்: நிறுவனத்தின் பெயர், விளக்கம், தொழில்துறை, இணையதளம், சின்னம் மற்றும் நீங்கள் வெளியிடும் வேலை விளம்பரங்கள்.',
          'விண்ணப்பங்கள்: நீங்கள் விண்ணப்பிக்கும் வேலைகள், உங்கள் அறிமுகக் குறிப்பு, வேலை வழங்குநர் அமைக்கும் நிலை மற்றும் நேர்காணல் நேரங்கள்.',
          'வேலை எச்சரிக்கைகள்: நீங்கள் தேர்ந்தெடுக்கும் முக்கியச் சொற்கள், வகைகள், மாவட்டங்கள் மற்றும் வழிகள் (மின்னஞ்சல், SMS, WhatsApp).',
          'கொடுப்பனவுகள்: சிறப்பு விளம்பரங்களுக்கான ஆர்டர் எண், தொகை, தேதி மற்றும் முடிவு. உங்கள் அட்டை அல்லது வங்கி விவரங்கள் PayHere பக்கத்தில் உள்ளிடப்படுகின்றன; அவை ஒருபோதும் எங்களை வந்தடைவதில்லை.',
          'தொழில்நுட்பத் தரவு: தளத்தைப் பாதுகாப்பாகவும் சரியாகவும் இயங்க வைக்க எங்கள் ஹோஸ்டிங் வழங்குநர் IP முகவரிகள், உலாவி வகை மற்றும் கோரிக்கைப் பதிவுகளைப் பதிவு செய்கிறது.',
        ],
      ],
    },
    {
      id: 'use',
      h: 'அவற்றை எவ்வாறு பயன்படுத்துகிறோம்',
      p: [
        [
          'உங்கள் கணக்கை உருவாக்கவும், பாதுகாக்கவும், நீங்கள் உள்நுழையவும்.',
          'பார்வையாளர்களுக்கு வேலை விளம்பரங்களையும் நிறுவனப் பக்கங்களையும் காட்ட.',
          'நீங்கள் விண்ணப்பித்த வேலை வழங்குநருக்கு உங்கள் விண்ணப்பத்தை அனுப்பவும், அதன் நிலை மாறும்போது உங்களுக்குத் தெரிவிக்கவும்.',
          'நீங்கள் அமைக்கும் வேலை எச்சரிக்கைகளை நீங்கள் தேர்ந்தெடுக்கும் வழிகளில் அனுப்ப.',
          'வேலை விளம்பரங்கள் வெளியாகும் முன் மதிப்பாய்வு செய்யவும், போலி வேலைகள், மோசடி மற்றும் துஷ்பிரயோகத்தைத் தடுக்கவும்.',
          'சிறப்பு விளம்பரங்களுக்கான கொடுப்பனவுகளைச் செயல்படுத்தவும் கணக்குப் பதிவுகளை வைத்திருக்கவும்.',
          'கடவுச்சொல் மீட்டமைப்பு இணைப்புகள், முக்கிய சேவை அறிவிப்புகள் போன்ற உங்களுக்குத் தேவையான செய்திகளை அனுப்ப.',
        ],
        'உங்கள் தனிப்பட்ட தகவல்களை நாங்கள் விற்பதில்லை; மூன்றாம் தரப்பு விளம்பரங்களுக்குப் பயன்படுத்துவதும் இல்லை.',
      ],
    },
    {
      id: 'share',
      h: 'உங்கள் தகவல்களை யார் பார்க்கலாம்',
      p: [
        [
          'வேலை வழங்குநர்கள்: நீங்கள் ஒரு வேலைக்கு விண்ணப்பிக்கும்போது, அந்த வேலை வழங்குநர் உங்கள் பெயர், தொடர்பு விவரங்கள், சுயவிவரம், CV மற்றும் அறிமுகக் குறிப்பைப் பார்க்கலாம். நீங்கள் விண்ணப்பிக்காத வேலை வழங்குநர்களால் அவற்றைப் பார்க்க முடியாது. உங்கள் விண்ணப்பத்தை எவ்வாறு பயன்படுத்துகிறது என்பதற்கு ஒவ்வொரு வேலை வழங்குநரும் பொறுப்பாவார்.',
          'பொதுமக்கள்: வேலை விளம்பரங்களும் நிறுவனச் சுயவிவரங்களும் பொதுவானவை. வேலை தேடுபவர் சுயவிவரங்களும் CV களும் பொதுவானவை அல்ல.',
          'எங்கள் நிர்வாகிகள்: உள்ளடக்கத்தை நெறிப்படுத்தவும், உதவிக் கோரிக்கைகளுக்கு உதவவும், சேவையைப் பாதுகாப்பாக வைக்கவும் ஒரு சிறிய குழு பதிவுகளை அணுகலாம்.',
          'சேவை வழங்குநர்கள்: எங்களுக்காகச் சேவையின் பகுதிகளை இயக்கும் நிறுவனங்கள் (கீழே பட்டியலிடப்பட்டுள்ளன), அந்த நோக்கத்திற்காக மட்டும்.',
          'அதிகாரிகள்: சட்டம் கோரும்போது, அல்லது ஒருவரின் பாதுகாப்பையோ எங்கள் சட்ட உரிமைகளையோ பாதுகாக்க.',
        ],
      ],
    },
    {
      id: 'providers',
      h: 'சேவை வழங்குநர்களும் இலங்கைக்கு வெளியே தரவு அனுப்புதலும்',
      p: [
        'நாங்கள் இந்த வழங்குநர்களைப் பயன்படுத்துகிறோம். அவர்களில் சிலர் இலங்கைக்கு வெளியே, முக்கியமாக சிங்கப்பூர் மற்றும் அமெரிக்காவில், தரவைச் சேமிக்கின்றனர் அல்லது செயலாக்குகின்றனர்:',
        [
          'Vercel: இணையதள ஹோஸ்டிங் மற்றும் CV, சின்னங்களுக்கான தனிப்பட்ட கோப்புச் சேமிப்பு (சிங்கப்பூரில் உள்ள சேவையகங்கள்).',
          'Neon: தரவுத்தள ஹோஸ்டிங் (சிங்கப்பூரில் உள்ள சேவையகங்கள்).',
          'எங்கள் மின்னஞ்சல் விநியோக வழங்குநர்: கணக்கு மின்னஞ்சல்களையும் வேலை எச்சரிக்கைகளையும் அனுப்புகிறது.',
          'Notify.lk: இலங்கையில் SMS எச்சரிக்கைகளை அனுப்புகிறது.',
          'Meta (WhatsApp Business): நீங்கள் தேர்ந்தெடுத்தால் WhatsApp எச்சரிக்கைகளை அனுப்புகிறது.',
          'PayHere: சிறப்பு விளம்பரங்களுக்கான கொடுப்பனவுகளைச் செயல்படுத்துகிறது.',
        ],
        'பாதுகாப்பு நடவடிக்கைகள் மற்றும் ஒப்பந்தக் கடப்பாடுகள் மூலம் தரவைப் பாதுகாக்கும் வழங்குநர்களைத் தேர்ந்தெடுக்கிறோம்; அவர்களுக்குத் தேவையானதை மட்டுமே வழங்குகிறோம்.',
      ],
    },
    {
      id: 'alerts',
      h: 'செய்திகளும் வேலை எச்சரிக்கைகளும்',
      p: [
        'வேலை எச்சரிக்கைகள் விருப்பத்தேர்வானவை. உங்கள் டாஷ்போர்டிலிருந்து எந்த நேரத்திலும் எந்த எச்சரிக்கையையும் இடைநிறுத்தலாம், நீக்கலாம் அல்லது அதன் வழியை மாற்றலாம். ஒவ்வொரு எச்சரிக்கை மின்னஞ்சலிலும் இந்த அமைப்புகளுக்கான இணைப்பு உள்ளது. கடவுச்சொல் மீட்டமைப்பு, விண்ணப்பப் புதுப்பிப்புகள் போன்ற உங்கள் கணக்கு தொடர்பான செய்திகளை நாங்கள் தொடர்ந்து அனுப்புவோம்.',
      ],
    },
    {
      id: 'storage',
      h: 'Cookies மற்றும் உங்கள் சாதனத்தில் சேமிப்பு',
      p: [
        'நாங்கள் விளம்பர அல்லது கண்காணிப்பு cookies ஐப் பயன்படுத்துவதில்லை. தளம் உங்கள் உலாவியின் local storage இல் சில உருப்படிகளைச் சேமிக்கிறது: உங்கள் உள்நுழைவு அமர்வு, உங்கள் மொழி மற்றும் ஒளி அல்லது இருள் பயன்முறைத் தெரிவு. தளத்தை ஒரு செயலியாக நிறுவினால், ஆஃப்லைனில் திறக்க சில பக்கங்களின் நகலை வைத்திருக்கும். உங்கள் உலாவித் தரவை அழித்தால் இவை அனைத்தும் நீக்கப்படும்.',
      ],
    },
    {
      id: 'retention',
      h: 'எவ்வளவு காலம் வைத்திருக்கிறோம்',
      p: [
        [
          'கணக்கும் சுயவிவரமும்: உங்கள் கணக்கு திறந்திருக்கும் வரை. உங்கள் கணக்கை நீக்கக் கோரினால், 30 நாட்களுக்குள் அதை நீக்குவோம் அல்லது அடையாளமற்றதாக்குவோம்.',
          'விண்ணப்பங்கள்: நீங்களும் வேலை வழங்குநரும் மீண்டும் பார்க்கக்கூடியவாறு கணக்கு திறந்திருக்கும் வரை, அதற்கு முன் நீக்கக் கோரினால் தவிர.',
          'கொடுப்பனவுப் பதிவுகள்: இலங்கை வரி மற்றும் கணக்கியல் சட்டங்கள் கோரும் காலம் வரை.',
          'சேவையகப் பதிவுகள்: குறுகிய காலத்திற்கு, பொதுவாக 30 நாட்களுக்கு மேற்படாமல்.',
        ],
        'ஏற்கனவே ஒரு வேலை வழங்குநருக்கு அனுப்பப்பட்ட நகல்களை (உதாரணமாக, அவர்கள் பதிவிறக்கிய CV) அந்த வேலை வழங்குநர் தனது சொந்தக் கொள்கைகளின் கீழ் வைத்திருப்பார்.',
      ],
    },
    {
      id: 'security',
      h: 'அவற்றை எவ்வாறு பாதுகாக்கிறோம்',
      p: [
        'கடவுச்சொற்கள் bcrypt மூலம் hash செய்யப்படுகின்றன. அனைத்துப் போக்குவரத்தும் HTTPS மூலம் மறைகுறியாக்கப்படுகிறது. CV கள் தனிப்பட்ட சேமிப்பில் வைக்கப்பட்டு, அவற்றைப் பார்க்க அனுமதியுள்ள உள்நுழைந்த பயனர்களுக்கு மட்டுமே வழங்கப்படுகின்றன. கடவுச்சொல் மீட்டமைப்பு இணைப்புகள் 30 நிமிடங்களில் காலாவதியாகும்; கடவுச்சொல்லை மாற்றினால் உங்கள் பிற அமர்வுகளிலிருந்து வெளியேற்றப்படுவீர்கள். எந்த அமைப்பும் முழுமையாகப் பாதுகாப்பானது அல்ல, எனவே வேறு எங்கும் பயன்படுத்தாத வலுவான கடவுச்சொல்லைப் பயன்படுத்துங்கள்.',
      ],
    },
    {
      id: 'rights',
      h: 'உங்கள் உரிமைகள்',
      p: [
        'தனிப்பட்ட தரவுப் பாதுகாப்புச் சட்டத்தின் கீழ் நீங்கள் எங்களிடம் கோரலாம்:',
        [
          'உங்களைப் பற்றி நாங்கள் வைத்திருக்கும் தனிப்பட்ட தரவின் நகலைத் தருமாறு;',
          'தவறான அல்லது முழுமையற்ற தரவைத் திருத்துமாறு;',
          'சட்டம் அனுமதிக்கும் இடங்களில் உங்கள் தரவை நீக்குமாறு அல்லது பயன்பாட்டை நிறுத்துமாறு;',
          'நீங்கள் வழங்கிய ஒப்புதலைத் திரும்பப் பெற (இது முன்பு நாங்கள் செய்தவற்றைப் பாதிக்காது);',
          'உங்களைக் கணிசமாகப் பாதிக்கும், தானியங்கி முறையில் மட்டும் எடுக்கப்பட்ட முடிவை மறுபரிசீலனை செய்யுமாறு.',
        ],
        'உங்கள் பெரும்பாலான விவரங்களை உங்கள் டாஷ்போர்டில் நீங்களே புதுப்பிக்கலாம். வேறு எதற்கும், உங்கள் கணக்கின் மின்னஞ்சல் முகவரியிலிருந்து {email} க்கு எழுதுங்கள். 21 வேலை நாட்களுக்குள் பதிலளிப்போம். எங்கள் பதிலில் திருப்தி இல்லையெனில், இலங்கை தரவுப் பாதுகாப்பு அதிகாரசபையிடம் முறைப்பாடு செய்யலாம்.',
      ],
    },
    {
      id: 'children',
      h: 'வயது வரம்பு',
      p: [
        '{site} ஐப் பயன்படுத்த உங்களுக்குக் குறைந்தது 16 வயது இருக்க வேண்டும். நீங்கள் 18 வயதுக்குக் குறைவானவராக இருந்தால், கணக்கை உருவாக்கும் முன் பெற்றோர் அல்லது பாதுகாவலர் சம்மதிப்பதை உறுதிசெய்யுங்கள். 16 வயதுக்குக் குறைவான பிள்ளைக்குக் கணக்கு இருப்பது தெரியவந்தால், அதை நீக்குவோம்.',
      ],
    },
    {
      id: 'changes',
      h: 'இந்தக் கொள்கையில் மாற்றங்கள்',
      p: [
        'இந்தக் கொள்கையை மாற்றினால், இந்தப் பக்கத்தின் மேலுள்ள தேதியைப் புதுப்பிப்போம். மாற்றம் குறிப்பிடத்தக்கதாக இருந்தால், அது நடைமுறைக்கு வரும் முன் உங்களுக்கு மின்னஞ்சல் அனுப்புவோம் அல்லது தளத்தில் அறிவிப்பைக் காட்டுவோம்.',
      ],
    },
    {
      id: 'contact',
      h: 'எங்களைத் தொடர்புகொள்ள',
      p: ['உங்கள் தனிப்பட்ட தரவு தொடர்பான கேள்விகள் அல்லது கோரிக்கைகள்: {email}.'],
    },
  ],
};

// ────────────────────────────────── TERMS ──────────────────────────────────

const termsEn: LegalDoc = {
  title: 'Terms of Use',
  intro:
    'These terms are the agreement between you and {company} for using {site}. By creating an account or using the site, you agree to them. Please also read our Privacy Policy, which explains how we handle your personal information.',
  sections: [
    {
      id: 'service',
      h: 'Our service',
      p: [
        '{site} connects job seekers with employers in Sri Lanka. Employers post jobs; job seekers search, set alerts and apply. We are not an employment agency and we are not a party to any job offer or employment contract between you and anyone else.',
      ],
    },
    {
      id: 'accounts',
      h: 'Your account',
      p: [
        [
          'You must be at least 16. If you are under 18, you need a parent or guardian\'s permission.',
          'Give accurate information and keep it up to date.',
          'Keep your password private. You are responsible for what happens under your account; tell us straight away at {email} if you think someone else has used it.',
          'One person or business per account. Do not create accounts for other people without their permission.',
        ],
      ],
    },
    {
      id: 'seekers',
      h: 'If you are looking for work',
      p: [
        [
          'Your profile, CV and applications must be truthful and must be your own.',
          'When you apply, the employer receives your profile, CV and cover note. Only apply for jobs you are genuinely interested in.',
          'We do not guarantee interviews, job offers or that any employer will respond.',
          'A genuine employer will never ask you to pay to get a job. If one does, do not pay, and report the ad to us.',
        ],
      ],
    },
    {
      id: 'employers',
      h: 'If you are hiring',
      p: [
        [
          'Only post real, current vacancies that you are authorised to fill, with an accurate description, location and pay where given.',
          'Never charge candidates a fee of any kind to apply, be interviewed or be hired.',
          'Do not discriminate unlawfully, for example on the basis of race, religion, language, caste, sex, political opinion or place of birth.',
          'Jobs abroad may only be posted by agencies licensed by the Sri Lanka Bureau of Foreign Employment, and the licence number must be shown in the ad.',
          'Use applicants\' personal data only to recruit for the job they applied for, keep it secure and delete it when you no longer need it. You are responsible for meeting the Personal Data Protection Act for data you receive.',
          'Do not contact applicants for unrelated marketing.',
        ],
      ],
    },
    {
      id: 'prohibited',
      h: 'What is not allowed',
      p: [
        [
          'Fake, misleading or "pay to apply" job ads, pyramid or multi-level marketing schemes, and work-from-home schemes that require an upfront payment.',
          'Illegal, hateful, sexually explicit or harassing content.',
          'Pretending to be another person or company.',
          'Collecting other users\' data, including by scraping, bots or bulk downloading.',
          'Sending spam, uploading malware, or trying to break into or overload the site.',
          'Getting around a suspension, moderation decision or payment.',
        ],
      ],
    },
    {
      id: 'moderation',
      h: 'Moderation',
      p: [
        'We review job ads before they go live, unless the company has been verified. We may refuse, edit for formatting, remove or stop featuring any content, and suspend or close any account that breaks these terms or puts other users at risk. Where reasonable, we will tell you why. Verification means we have carried out basic checks on a company; it is not a guarantee about the employer.',
      ],
    },
    {
      id: 'payments',
      h: 'Featured listings and payments',
      p: [
        [
          'Prices for featured listings are shown in Sri Lankan rupees (LKR) before you pay.',
          'Payments are processed by PayHere, under its own terms.',
          'A featured listing starts once payment is confirmed and lasts for the period shown when you bought it, or until the job closes, whichever is first.',
          'Payments are not refundable once a listing has been featured, except where we remove the listing by our own mistake or where the law requires a refund. If a payment fails or is charged twice, contact {email} and we will put it right.',
        ],
      ],
    },
    {
      id: 'content',
      h: 'Your content',
      p: [
        'You keep ownership of what you upload, such as your CV, company logo and job ads. You give {company} permission to store, copy, display and send that content as needed to run the service (for example, showing your job ad to visitors or sending your CV to an employer you apply to). This permission ends when the content is deleted, except for copies already sent to others or kept as required by law.',
        'The {site} name, logo and design belong to {company}. Please do not use them without our permission.',
      ],
    },
    {
      id: 'disclaimer',
      h: 'Disclaimers',
      p: [
        'Job ads and profiles are written by our users. We review ads but cannot check every statement, and we do not guarantee that any job, employer or candidate is accurate, suitable or available. Please make your own enquiries before accepting an offer or sharing sensitive documents such as your NIC or bank details.',
        'We work to keep {site} available and secure, but we provide it "as is" and cannot promise it will always be uninterrupted or error-free.',
      ],
    },
    {
      id: 'liability',
      h: 'Limitation of liability',
      p: [
        'To the extent the law allows, {company} is not liable for indirect or consequential losses, such as lost earnings or opportunities, or for the actions of employers, candidates or other users. Where we are liable, our total liability to you is limited to the amount you paid us in the 12 months before the claim. Nothing in these terms limits liability that cannot be limited by law, including for fraud or for death or personal injury caused by negligence.',
      ],
    },
    {
      id: 'ending',
      h: 'Closing your account',
      p: [
        'You can stop using {site} at any time. To close your account and delete your data, email {email} from the address on your account. We may suspend or close accounts as described under Moderation. Sections that by their nature should continue after closing (such as Content, Disclaimers and Limitation of liability) continue to apply.',
      ],
    },
    {
      id: 'changes',
      h: 'Changes to these terms',
      p: [
        'We may update these terms as the service changes. We will change the date at the top of this page and, for significant changes, tell you by email or on the site before they take effect. If you keep using {site} after that, the new terms apply.',
      ],
    },
    {
      id: 'law',
      h: 'Governing law',
      p: [
        'These terms are governed by the laws of the Democratic Socialist Republic of Sri Lanka. Please contact us first so we can try to resolve any problem. If we cannot, disputes will be decided by the courts of Colombo, Sri Lanka.',
      ],
    },
    {
      id: 'contact',
      h: 'Contact us',
      p: ['Questions about these terms, or to report a job ad: {email}.'],
    },
  ],
};

const termsSi: LegalDoc = {
  title: 'භාවිත නියම',
  intro:
    'මෙම නියම {site} භාවිත කිරීම සඳහා ඔබ සහ {company} අතර ඇති ගිවිසුමයි. ගිණුමක් සෑදීමෙන් හෝ අඩවිය භාවිත කිරීමෙන්, ඔබ ඒවාට එකඟ වේ. ඔබේ පුද්ගලික තොරතුරු අප හසුරුවන ආකාරය පැහැදිලි කරන අපගේ පෞද්ගලිකත්ව ප්‍රතිපත්තිය ද කියවන්න.',
  sections: [
    {
      id: 'service',
      h: 'අපගේ සේවාව',
      p: [
        '{site} ශ්‍රී ලංකාවේ රැකියා අපේක්ෂකයින් සේවා යෝජකයින් සමඟ සම්බන්ධ කරයි. සේවා යෝජකයින් රැකියා පළ කරයි; රැකියා අපේක්ෂකයින් සොයයි, ඇඟවීම් සකසයි සහ අයදුම් කරයි. අපි රැකියා නියෝජිතායතනයක් නොවන අතර, ඔබ සහ වෙනත් අයෙකු අතර ඇති කිසිදු රැකියා දීමනාවක හෝ සේවා ගිවිසුමක පාර්ශ්වයක් ද නොවෙමු.',
      ],
    },
    {
      id: 'accounts',
      h: 'ඔබේ ගිණුම',
      p: [
        [
          'ඔබ අවම වශයෙන් වයස අවුරුදු 16 විය යුතුය. ඔබ වයස අවුරුදු 18ට අඩු නම්, දෙමාපියෙකුගේ හෝ භාරකරුවෙකුගේ අවසරය අවශ්‍යය.',
          'නිවැරදි තොරතුරු ලබා දී ඒවා යාවත්කාලීනව තබා ගන්න.',
          'ඔබේ මුරපදය රහසිගතව තබා ගන්න. ඔබේ ගිණුම යටතේ සිදුවන දේ සඳහා ඔබ වගකිව යුතුය; වෙනත් අයෙකු එය භාවිත කර ඇතැයි ඔබ සිතන්නේ නම් වහාම {email} වෙත අපට දන්වන්න.',
          'එක් ගිණුමකට එක් පුද්ගලයෙකු හෝ ව්‍යාපාරයක්. අනුන්ගේ අවසරයකින් තොරව ඔවුන් වෙනුවෙන් ගිණුම් සාදන්න එපා.',
        ],
      ],
    },
    {
      id: 'seekers',
      h: 'ඔබ රැකියාවක් සොයන්නේ නම්',
      p: [
        [
          'ඔබේ පැතිකඩ, CV පත්‍රය සහ අයදුම්පත් සත්‍ය විය යුතු අතර ඔබේම විය යුතුය.',
          'ඔබ අයදුම් කළ විට, සේවා යෝජකයාට ඔබේ පැතිකඩ, CV පත්‍රය සහ ආවරණ සටහන ලැබේ. ඔබ සැබවින්ම උනන්දු වන රැකියා සඳහා පමණක් අයදුම් කරන්න.',
          'සම්මුඛ පරීක්ෂණ, රැකියා දීමනා හෝ කිසියම් සේවා යෝජකයෙකු ප්‍රතිචාර දක්වන බවට අපි සහතික නොවෙමු.',
          'සැබෑ සේවා යෝජකයෙකු රැකියාවක් ලබා දීමට කිසිවිටෙක ඔබෙන් මුදල් ඉල්ලන්නේ නැත. එසේ ඉල්ලුවහොත්, මුදල් නොගෙවා එම දැන්වීම අපට වාර්තා කරන්න.',
        ],
      ],
    },
    {
      id: 'employers',
      h: 'ඔබ සේවකයින් බඳවා ගන්නේ නම්',
      p: [
        [
          'ඔබට පිරවීමට බලය ඇති, සැබෑ, වර්තමාන පුරප්පාඩු පමණක් නිවැරදි විස්තරය, ස්ථානය සහ (දී ඇත්නම්) වැටුප සමඟ පළ කරන්න.',
          'අයදුම් කිරීමට, සම්මුඛ පරීක්ෂණයට හෝ බඳවා ගැනීමට අපේක්ෂකයින්ගෙන් කිසිදු ආකාරයක ගාස්තුවක් අය නොකරන්න.',
          'ජාතිය, ආගම, භාෂාව, කුලය, ස්ත්‍රී පුරුෂ භාවය, දේශපාලන මතය හෝ උපන් ස්ථානය වැනි පදනම් මත නීති විරෝධී ලෙස වෙනස්කම් නොකරන්න.',
          'විදේශ රැකියා පළ කළ හැක්කේ ශ්‍රී ලංකා විදේශ සේවා නියුක්ති කාර්යාංශයේ බලපත්‍රලාභී නියෝජිතායතනවලට පමණක් වන අතර, බලපත්‍ර අංකය දැන්වීමේ පෙන්විය යුතුය.',
          'අයදුම්කරුවන්ගේ පුද්ගලික දත්ත ඔවුන් අයදුම් කළ රැකියාව සඳහා බඳවා ගැනීමට පමණක් භාවිත කරන්න, ආරක්ෂිතව තබා ගන්න සහ තවදුරටත් අවශ්‍ය නොවන විට මකා දමන්න. ඔබට ලැබෙන දත්ත සඳහා පුද්ගලික දත්ත ආරක්ෂණ පනතට අනුකූල වීමේ වගකීම ඔබ සතුය.',
          'අදාළ නොවන අලෙවිකරණය සඳහා අයදුම්කරුවන් අමතන්න එපා.',
        ],
      ],
    },
    {
      id: 'prohibited',
      h: 'ඉඩ නොදෙන දේ',
      p: [
        [
          'ව්‍යාජ, නොමඟ යවන හෝ "අයදුම් කිරීමට ගෙවන්න" වර්ගයේ රැකියා දැන්වීම්, පිරමීඩ හෝ බහු මට්ටමේ අලෙවිකරණ යෝජනා ක්‍රම සහ කලින් ගෙවීමක් අවශ්‍ය නිවසේ සිට වැඩ කිරීමේ යෝජනා ක්‍රම.',
          'නීති විරෝධී, වෛරී, ලිංගිකව ප්‍රකට හෝ හිරිහැර කරන අන්තර්ගතය.',
          'වෙනත් පුද්ගලයෙකු හෝ සමාගමක් ලෙස පෙනී සිටීම.',
          'scraping, bots හෝ තොග වශයෙන් බාගත කිරීම ඇතුළුව අනෙකුත් පරිශීලකයින්ගේ දත්ත එකතු කිරීම.',
          'spam යැවීම, අනිෂ්ට මෘදුකාංග උඩුගත කිරීම, හෝ අඩවියට අනවසරයෙන් ඇතුළු වීමට හෝ අධි බර කිරීමට උත්සාහ කිරීම.',
          'අත්හිටුවීමක්, මධ්‍යස්ථ කිරීමේ තීරණයක් හෝ ගෙවීමක් මඟ හැරීම.',
        ],
      ],
    },
    {
      id: 'moderation',
      h: 'මධ්‍යස්ථ කිරීම',
      p: [
        'සමාගම තහවුරු කර නොමැති නම්, රැකියා දැන්වීම් සජීවී වීමට පෙර අපි ඒවා සමාලෝචනය කරමු. මෙම නියම උල්ලංඝනය කරන හෝ අනෙකුත් පරිශීලකයින් අවදානමට ලක් කරන ඕනෑම අන්තර්ගතයක් ප්‍රතික්ෂේප කිරීමට, ආකෘතිය සඳහා සංස්කරණය කිරීමට, ඉවත් කිරීමට හෝ විශේෂාංගගත කිරීම නැවැත්වීමට සහ ඕනෑම ගිණුමක් අත්හිටුවීමට හෝ වසා දැමීමට අපට හැකිය. සාධාරණ අවස්ථාවලදී, අපි ඔබට හේතුව දන්වන්නෙමු. තහවුරු කිරීම යනු අප සමාගමක් පිළිබඳ මූලික පරීක්ෂාවන් සිදු කර ඇති බවයි; එය සේවා යෝජකයා පිළිබඳ සහතිකයක් නොවේ.',
      ],
    },
    {
      id: 'payments',
      h: 'විශේෂාංගගත දැන්වීම් සහ ගෙවීම්',
      p: [
        [
          'විශේෂාංගගත දැන්වීම් සඳහා මිල ඔබ ගෙවීමට පෙර ශ්‍රී ලංකා රුපියල් (LKR) වලින් පෙන්වනු ලැබේ.',
          'ගෙවීම් PayHere විසින් එහිම නියම යටතේ සකසනු ලැබේ.',
          'විශේෂාංගගත දැන්වීමක් ගෙවීම තහවුරු වූ පසු ආරම්භ වන අතර, ඔබ මිලදී ගත් විට පෙන්වූ කාලය හෝ රැකියාව වැසෙන තෙක්, මුලින්ම එළඹෙන දිනය දක්වා පවතී.',
          'දැන්වීමක් විශේෂාංගගත කළ පසු ගෙවීම් ආපසු ලබා නොදේ, අපගේම වරදකින් දැන්වීම ඉවත් කළ අවස්ථාවල හෝ නීතියෙන් මුදල් ආපසු දීම අවශ්‍ය අවස්ථාවල හැර. ගෙවීමක් අසාර්ථක වුවහොත් හෝ දෙවරක් අය කළහොත්, {email} අමතන්න; අපි එය නිවැරදි කරන්නෙමු.',
        ],
      ],
    },
    {
      id: 'content',
      h: 'ඔබේ අන්තර්ගතය',
      p: [
        'ඔබේ CV පත්‍රය, සමාගම් ලාංඡනය සහ රැකියා දැන්වීම් වැනි ඔබ උඩුගත කරන දේවල අයිතිය ඔබ සතුව පවතී. සේවාව ක්‍රියාත්මක කිරීමට අවශ්‍ය පරිදි (උදාහරණයක් ලෙස, ඔබේ රැකියා දැන්වීම අමුත්තන්ට පෙන්වීම හෝ ඔබ අයදුම් කරන සේවා යෝජකයාට ඔබේ CV පත්‍රය යැවීම) එම අන්තර්ගතය ගබඩා කිරීමට, පිටපත් කිරීමට, පෙන්වීමට සහ යැවීමට ඔබ {company} හට අවසර දෙයි. අන්තර්ගතය මකා දැමූ විට මෙම අවසරය අවසන් වේ, දැනටමත් අනුන්ට යවා ඇති හෝ නීතියෙන් අවශ්‍ය පරිදි තබා ඇති පිටපත් හැර.',
        '{site} නාමය, ලාංඡනය සහ නිර්මාණය {company} සතුය. අපගේ අවසරයකින් තොරව ඒවා භාවිත නොකරන්න.',
      ],
    },
    {
      id: 'disclaimer',
      h: 'වගකීම් ප්‍රතික්ෂේප කිරීම්',
      p: [
        'රැකියා දැන්වීම් සහ පැතිකඩ ලියන්නේ අපගේ පරිශීලකයින්ය. අපි දැන්වීම් සමාලෝචනය කළත් සෑම ප්‍රකාශයක්ම පරීක්ෂා කළ නොහැකි අතර, කිසියම් රැකියාවක්, සේවා යෝජකයෙකු හෝ අපේක්ෂකයෙකු නිවැරදි, සුදුසු හෝ ලබා ගත හැකි බවට අපි සහතික නොවෙමු. දීමනාවක් පිළිගැනීමට හෝ ඔබේ ජාතික හැඳුනුම්පත, බැංකු විස්තර වැනි සංවේදී ලේඛන බෙදා ගැනීමට පෙර ඔබම විමසීම් කරන්න.',
        '{site} ලබා ගත හැකි සහ ආරක්ෂිතව තබා ගැනීමට අපි කටයුතු කරන නමුත්, අපි එය "පවතින ආකාරයෙන්" සපයන අතර එය සැමවිටම බාධාවකින් තොරව හෝ දෝෂ රහිතව පවතින බවට පොරොන්දු විය නොහැක.',
      ],
    },
    {
      id: 'liability',
      h: 'වගකීම් සීමා කිරීම',
      p: [
        'නීතිය ඉඩ දෙන තරමට, අහිමි වූ ඉපැයීම් හෝ අවස්ථා වැනි වක්‍ර හෝ ප්‍රතිවිපාක පාඩු සඳහා හෝ සේවා යෝජකයින්, අපේක්ෂකයින් හෝ අනෙකුත් පරිශීලකයින්ගේ ක්‍රියා සඳහා {company} වගකිව යුතු නොවේ. අප වගකිව යුතු අවස්ථාවල, ඔබ කෙරෙහි අපගේ මුළු වගකීම හිමිකම් පෑමට පෙර මාස 12 තුළ ඔබ අපට ගෙවූ මුදලට සීමා වේ. වංචාව හෝ නොසැලකිල්ල නිසා සිදුවන මරණය හෝ පුද්ගලික තුවාල ඇතුළුව, නීතියෙන් සීමා කළ නොහැකි වගකීම් මෙම නියමවලින් සීමා නොවේ.',
      ],
    },
    {
      id: 'ending',
      h: 'ඔබේ ගිණුම වසා දැමීම',
      p: [
        'ඔබට ඕනෑම වේලාවක {site} භාවිතය නැවැත්විය හැක. ඔබේ ගිණුම වසා දමා දත්ත මකා දැමීමට, ඔබේ ගිණුමේ ඊමේල් ලිපිනයෙන් {email} වෙත ලියන්න. මධ්‍යස්ථ කිරීම යටතේ විස්තර කර ඇති පරිදි අපට ගිණුම් අත්හිටුවීමට හෝ වසා දැමීමට හැකිය. ස්වභාවයෙන්ම වසා දැමීමෙන් පසුවත් පැවතිය යුතු කොටස් (අන්තර්ගතය, වගකීම් ප්‍රතික්ෂේප කිරීම් සහ වගකීම් සීමා කිරීම වැනි) දිගටම අදාළ වේ.',
      ],
    },
    {
      id: 'changes',
      h: 'මෙම නියමවල වෙනස්කම්',
      p: [
        'සේවාව වෙනස් වන විට අපි මෙම නියම යාවත්කාලීන කළ හැක. අපි මෙම පිටුවේ ඉහළ ඇති දිනය වෙනස් කරන අතර, සැලකිය යුතු වෙනස්කම් සඳහා ඒවා ක්‍රියාත්මක වීමට පෙර ඊමේල් මගින් හෝ අඩවියේ ඔබට දන්වන්නෙමු. ඉන් පසුවත් ඔබ {site} භාවිත කරන්නේ නම්, නව නියම අදාළ වේ.',
      ],
    },
    {
      id: 'law',
      h: 'පාලක නීතිය',
      p: [
        'මෙම නියම ශ්‍රී ලංකා ප්‍රජාතාන්ත්‍රික සමාජවාදී ජනරජයේ නීති මගින් පාලනය වේ. කිසියම් ගැටලුවක් විසඳීමට උත්සාහ කළ හැකි වන පරිදි කරුණාකර මුලින්ම අප අමතන්න. අපට නොහැකි නම්, ආරවුල් ශ්‍රී ලංකාවේ කොළඹ අධිකරණ මගින් තීරණය කරනු ලැබේ.',
      ],
    },
    {
      id: 'contact',
      h: 'අප අමතන්න',
      p: ['මෙම නියම පිළිබඳ ප්‍රශ්න සඳහා හෝ රැකියා දැන්වීමක් වාර්තා කිරීමට: {email}.'],
    },
  ],
};

const termsTa: LegalDoc = {
  title: 'பயன்பாட்டு விதிமுறைகள்',
  intro:
    'இந்த விதிமுறைகள் {site} ஐப் பயன்படுத்துவதற்காக உங்களுக்கும் {company} க்கும் இடையிலான ஒப்பந்தமாகும். கணக்கை உருவாக்குவதன் மூலம் அல்லது தளத்தைப் பயன்படுத்துவதன் மூலம், நீங்கள் இவற்றுக்கு ஒப்புக்கொள்கிறீர்கள். உங்கள் தனிப்பட்ட தகவல்களை நாங்கள் எவ்வாறு கையாள்கிறோம் என்பதை விளக்கும் எங்கள் தனியுரிமைக் கொள்கையையும் படியுங்கள்.',
  sections: [
    {
      id: 'service',
      h: 'எங்கள் சேவை',
      p: [
        '{site} இலங்கையில் வேலை தேடுபவர்களை வேலை வழங்குநர்களுடன் இணைக்கிறது. வேலை வழங்குநர்கள் வேலைகளை வெளியிடுகின்றனர்; வேலை தேடுபவர்கள் தேடுகின்றனர், எச்சரிக்கைகளை அமைக்கின்றனர், விண்ணப்பிக்கின்றனர். நாங்கள் வேலைவாய்ப்பு முகவர் நிலையம் அல்ல; உங்களுக்கும் வேறு எவருக்கும் இடையிலான எந்த வேலை வாய்ப்பிலும் வேலை ஒப்பந்தத்திலும் நாங்கள் ஒரு தரப்பினர் அல்ல.',
      ],
    },
    {
      id: 'accounts',
      h: 'உங்கள் கணக்கு',
      p: [
        [
          'உங்களுக்குக் குறைந்தது 16 வயது இருக்க வேண்டும். 18 வயதுக்குக் குறைவானவராக இருந்தால், பெற்றோர் அல்லது பாதுகாவலரின் அனுமதி தேவை.',
          'சரியான தகவல்களை வழங்கி அவற்றைப் புதுப்பித்த நிலையில் வைத்திருங்கள்.',
          'உங்கள் கடவுச்சொல்லை இரகசியமாக வைத்திருங்கள். உங்கள் கணக்கின் கீழ் நடப்பவற்றுக்கு நீங்களே பொறுப்பு; வேறொருவர் அதைப் பயன்படுத்தியதாக நினைத்தால் உடனடியாக {email} க்குத் தெரிவியுங்கள்.',
          'ஒரு கணக்குக்கு ஒரு நபர் அல்லது வணிகம். பிறரின் அனுமதியின்றி அவர்களுக்காகக் கணக்குகளை உருவாக்க வேண்டாம்.',
        ],
      ],
    },
    {
      id: 'seekers',
      h: 'நீங்கள் வேலை தேடுபவராக இருந்தால்',
      p: [
        [
          'உங்கள் சுயவிவரம், CV மற்றும் விண்ணப்பங்கள் உண்மையானவையாகவும் உங்களுடையவையாகவும் இருக்க வேண்டும்.',
          'நீங்கள் விண்ணப்பிக்கும்போது, வேலை வழங்குநர் உங்கள் சுயவிவரம், CV மற்றும் அறிமுகக் குறிப்பைப் பெறுவார். உண்மையிலேயே ஆர்வமுள்ள வேலைகளுக்கு மட்டும் விண்ணப்பியுங்கள்.',
          'நேர்காணல்கள், வேலை வாய்ப்புகள் அல்லது எந்த வேலை வழங்குநரும் பதிலளிப்பார் என்பதற்கு நாங்கள் உத்தரவாதம் அளிப்பதில்லை.',
          'உண்மையான வேலை வழங்குநர் வேலை தருவதற்காக ஒருபோதும் உங்களிடம் பணம் கேட்க மாட்டார். அப்படிக் கேட்டால், பணம் செலுத்த வேண்டாம்; அந்த விளம்பரத்தை எங்களுக்குத் தெரிவியுங்கள்.',
        ],
      ],
    },
    {
      id: 'employers',
      h: 'நீங்கள் ஆட்சேர்ப்பவராக இருந்தால்',
      p: [
        [
          'நிரப்ப உங்களுக்கு அதிகாரம் உள்ள உண்மையான, தற்போதைய வெற்றிடங்களை மட்டும் சரியான விளக்கம், இடம் மற்றும் (வழங்கப்பட்டால்) சம்பளத்துடன் வெளியிடுங்கள்.',
          'விண்ணப்பிக்க, நேர்காணலுக்கு அல்லது பணியமர்த்தப்பட விண்ணப்பதாரர்களிடம் எந்த வகைக் கட்டணமும் வசூலிக்க வேண்டாம்.',
          'இனம், மதம், மொழி, சாதி, பால், அரசியல் கருத்து அல்லது பிறந்த இடம் போன்றவற்றின் அடிப்படையில் சட்டவிரோதமாகப் பாகுபாடு காட்ட வேண்டாம்.',
          'வெளிநாட்டு வேலைகளை இலங்கை வெளிநாட்டு வேலைவாய்ப்புப் பணியகத்தின் உரிமம் பெற்ற முகவர் நிலையங்கள் மட்டுமே வெளியிடலாம்; உரிம எண் விளம்பரத்தில் காட்டப்பட வேண்டும்.',
          'விண்ணப்பதாரர்களின் தனிப்பட்ட தரவை அவர்கள் விண்ணப்பித்த வேலைக்கான ஆட்சேர்ப்புக்கு மட்டும் பயன்படுத்துங்கள், பாதுகாப்பாக வைத்திருங்கள், இனி தேவையில்லாதபோது நீக்குங்கள். நீங்கள் பெறும் தரவுக்கு தனிப்பட்ட தரவுப் பாதுகாப்புச் சட்டத்துக்கு இணங்குவது உங்கள் பொறுப்பு.',
          'தொடர்பில்லாத சந்தைப்படுத்தலுக்காக விண்ணப்பதாரர்களைத் தொடர்புகொள்ள வேண்டாம்.',
        ],
      ],
    },
    {
      id: 'prohibited',
      h: 'அனுமதிக்கப்படாதவை',
      p: [
        [
          'போலியான, தவறாக வழிநடத்தும் அல்லது "விண்ணப்பிக்கப் பணம் செலுத்து" வகை வேலை விளம்பரங்கள், பிரமிட் அல்லது பல்நிலைச் சந்தைப்படுத்தல் திட்டங்கள், முன்பணம் தேவைப்படும் வீட்டிலிருந்து வேலை திட்டங்கள்.',
          'சட்டவிரோதமான, வெறுப்பைத் தூண்டும், பாலியல் வெளிப்படையான அல்லது துன்புறுத்தும் உள்ளடக்கம்.',
          'வேறொரு நபர் அல்லது நிறுவனமாக நடிப்பது.',
          'scraping, bots அல்லது மொத்தப் பதிவிறக்கம் உட்பட, பிற பயனர்களின் தரவைச் சேகரிப்பது.',
          'spam அனுப்புவது, தீம்பொருளைப் பதிவேற்றுவது, அல்லது தளத்துக்குள் அத்துமீறி நுழைய அல்லது அதிக சுமை ஏற்ற முயல்வது.',
          'இடைநீக்கம், நெறிப்படுத்தல் முடிவு அல்லது கொடுப்பனவைத் தவிர்க்க முயல்வது.',
        ],
      ],
    },
    {
      id: 'moderation',
      h: 'நெறிப்படுத்தல்',
      p: [
        'நிறுவனம் சரிபார்க்கப்படவில்லை எனில், வேலை விளம்பரங்கள் வெளியாகும் முன் அவற்றை மதிப்பாய்வு செய்கிறோம். இந்த விதிமுறைகளை மீறும் அல்லது பிற பயனர்களை ஆபத்துக்குள்ளாக்கும் எந்த உள்ளடக்கத்தையும் நிராகரிக்க, வடிவமைப்புக்காகத் திருத்த, நீக்க அல்லது சிறப்பிப்பதை நிறுத்த, எந்தக் கணக்கையும் இடைநிறுத்த அல்லது மூட எங்களுக்கு உரிமை உண்டு. நியாயமான சந்தர்ப்பங்களில் காரணத்தைத் தெரிவிப்போம். சரிபார்ப்பு என்பது ஒரு நிறுவனம் குறித்து அடிப்படைச் சோதனைகளைச் செய்துள்ளோம் என்பதாகும்; அது வேலை வழங்குநர் பற்றிய உத்தரவாதம் அல்ல.',
      ],
    },
    {
      id: 'payments',
      h: 'சிறப்பு விளம்பரங்களும் கொடுப்பனவுகளும்',
      p: [
        [
          'சிறப்பு விளம்பரங்களுக்கான விலைகள் நீங்கள் செலுத்தும் முன் இலங்கை ரூபாயில் (LKR) காட்டப்படும்.',
          'கொடுப்பனவுகள் PayHere ஆல் அதன் சொந்த விதிமுறைகளின் கீழ் செயல்படுத்தப்படுகின்றன.',
          'சிறப்பு விளம்பரம் கொடுப்பனவு உறுதிசெய்யப்பட்டதும் தொடங்கி, நீங்கள் வாங்கியபோது காட்டப்பட்ட காலம் வரை அல்லது வேலை மூடப்படும் வரை, எது முதலில் வருகிறதோ அதுவரை நீடிக்கும்.',
          'விளம்பரம் சிறப்பிக்கப்பட்ட பின் கொடுப்பனவுகள் திருப்பித் தரப்படாது; எங்கள் தவறால் விளம்பரத்தை நீக்கிய சந்தர்ப்பங்களிலும், சட்டம் திருப்பிச் செலுத்தக் கோரும் சந்தர்ப்பங்களிலும் தவிர. கொடுப்பனவு தோல்வியடைந்தால் அல்லது இருமுறை வசூலிக்கப்பட்டால், {email} ஐத் தொடர்புகொள்ளுங்கள்; நாங்கள் சரிசெய்வோம்.',
        ],
      ],
    },
    {
      id: 'content',
      h: 'உங்கள் உள்ளடக்கம்',
      p: [
        'உங்கள் CV, நிறுவனச் சின்னம், வேலை விளம்பரங்கள் போன்ற நீங்கள் பதிவேற்றுபவற்றின் உரிமை உங்களிடமே இருக்கும். சேவையை நடத்தத் தேவையானபடி (உதாரணமாக, உங்கள் வேலை விளம்பரத்தைப் பார்வையாளர்களுக்குக் காட்டுதல் அல்லது நீங்கள் விண்ணப்பிக்கும் வேலை வழங்குநருக்கு உங்கள் CV ஐ அனுப்புதல்) அந்த உள்ளடக்கத்தைச் சேமிக்க, நகலெடுக்க, காட்ட, அனுப்ப {company} க்கு நீங்கள் அனுமதி அளிக்கிறீர்கள். உள்ளடக்கம் நீக்கப்படும்போது இந்த அனுமதி முடிவடையும்; ஏற்கனவே பிறருக்கு அனுப்பப்பட்ட அல்லது சட்டப்படி வைத்திருக்க வேண்டிய நகல்கள் தவிர.',
        '{site} பெயர், சின்னம் மற்றும் வடிவமைப்பு {company} க்குச் சொந்தமானவை. எங்கள் அனுமதியின்றி அவற்றைப் பயன்படுத்த வேண்டாம்.',
      ],
    },
    {
      id: 'disclaimer',
      h: 'பொறுப்புத் துறப்புகள்',
      p: [
        'வேலை விளம்பரங்களும் சுயவிவரங்களும் எங்கள் பயனர்களால் எழுதப்படுகின்றன. நாங்கள் விளம்பரங்களை மதிப்பாய்வு செய்தாலும் ஒவ்வொரு கூற்றையும் சரிபார்க்க முடியாது; எந்த வேலையும், வேலை வழங்குநரும், விண்ணப்பதாரரும் சரியானவர், பொருத்தமானவர் அல்லது கிடைக்கக்கூடியவர் என்று நாங்கள் உத்தரவாதம் அளிப்பதில்லை. வாய்ப்பை ஏற்கும் முன் அல்லது உங்கள் தேசிய அடையாள அட்டை, வங்கி விவரங்கள் போன்ற உணர்திறன் மிக்க ஆவணங்களைப் பகிரும் முன் நீங்களே விசாரியுங்கள்.',
        '{site} ஐக் கிடைக்கக்கூடியதாகவும் பாதுகாப்பாகவும் வைக்க முயல்கிறோம்; ஆனால் அதை "உள்ளபடியே" வழங்குகிறோம், அது எப்போதும் தடையின்றி அல்லது பிழையின்றி இருக்கும் என்று உறுதியளிக்க முடியாது.',
      ],
    },
    {
      id: 'liability',
      h: 'பொறுப்பு வரம்பு',
      p: [
        'சட்டம் அனுமதிக்கும் அளவுக்கு, இழந்த வருமானம் அல்லது வாய்ப்புகள் போன்ற மறைமுக அல்லது விளைவு இழப்புகளுக்கும், வேலை வழங்குநர்கள், விண்ணப்பதாரர்கள் அல்லது பிற பயனர்களின் செயல்களுக்கும் {company} பொறுப்பல்ல. நாங்கள் பொறுப்பாகும் சந்தர்ப்பங்களில், உங்களுக்கான எங்கள் மொத்தப் பொறுப்பு, உரிமைகோரலுக்கு முந்தைய 12 மாதங்களில் நீங்கள் எங்களுக்குச் செலுத்திய தொகைக்கு வரையறுக்கப்படும். மோசடி அல்லது அலட்சியத்தால் ஏற்படும் மரணம் அல்லது தனிப்பட்ட காயம் உட்பட, சட்டப்படி வரையறுக்க முடியாத பொறுப்பை இந்த விதிமுறைகள் வரையறுப்பதில்லை.',
      ],
    },
    {
      id: 'ending',
      h: 'உங்கள் கணக்கை மூடுதல்',
      p: [
        'எந்த நேரத்திலும் {site} ஐப் பயன்படுத்துவதை நிறுத்தலாம். உங்கள் கணக்கை மூடி தரவை நீக்க, உங்கள் கணக்கின் மின்னஞ்சல் முகவரியிலிருந்து {email} க்கு எழுதுங்கள். நெறிப்படுத்தல் பகுதியில் விவரிக்கப்பட்டபடி நாங்கள் கணக்குகளை இடைநிறுத்தலாம் அல்லது மூடலாம். இயல்பிலேயே மூடிய பின்னும் தொடர வேண்டிய பகுதிகள் (உள்ளடக்கம், பொறுப்புத் துறப்புகள், பொறுப்பு வரம்பு போன்றவை) தொடர்ந்து பொருந்தும்.',
      ],
    },
    {
      id: 'changes',
      h: 'இந்த விதிமுறைகளில் மாற்றங்கள்',
      p: [
        'சேவை மாறும்போது இந்த விதிமுறைகளைப் புதுப்பிக்கலாம். இந்தப் பக்கத்தின் மேலுள்ள தேதியை மாற்றுவோம்; குறிப்பிடத்தக்க மாற்றங்களுக்கு, அவை நடைமுறைக்கு வரும் முன் மின்னஞ்சல் மூலம் அல்லது தளத்தில் தெரிவிப்போம். அதன் பிறகும் {site} ஐப் பயன்படுத்தினால், புதிய விதிமுறைகள் பொருந்தும்.',
      ],
    },
    {
      id: 'law',
      h: 'ஆளும் சட்டம்',
      p: [
        'இந்த விதிமுறைகள் இலங்கை ஜனநாயக சோசலிசக் குடியரசின் சட்டங்களால் ஆளப்படுகின்றன. எந்தப் பிரச்சினையையும் தீர்க்க முயல்வதற்காக முதலில் எங்களைத் தொடர்புகொள்ளுங்கள். முடியாவிட்டால், தகராறுகள் இலங்கை, கொழும்பு நீதிமன்றங்களால் தீர்மானிக்கப்படும்.',
      ],
    },
    {
      id: 'contact',
      h: 'எங்களைத் தொடர்புகொள்ள',
      p: ['இந்த விதிமுறைகள் பற்றிய கேள்விகளுக்கு அல்லது வேலை விளம்பரத்தைப் புகாரளிக்க: {email}.'],
    },
  ],
};

export const LEGAL_DOCS: Record<DocKey, Record<Lang, LegalDoc>> = {
  privacy: { EN: privacyEn, SI: privacySi, TA: privacyTa },
  terms: { EN: termsEn, SI: termsSi, TA: termsTa },
};
