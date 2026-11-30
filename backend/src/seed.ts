/**
 * Demo data for Loons Seek. WIPES every table, then loads a fresh, realistic data set that touches
 * every part of the app: all job statuses, all application statuses with interviews, saved jobs,
 * job alerts, company invites, payments, verified and unverified companies, and users in English,
 * Sinhala and Tamil.
 *
 *   npm run seed              refuses if it finds any account that isn't a demo account
 *   npm run seed -- --force   wipes anyway (never on a database with real users!)
 *
 * CVs are real PDF files and some companies get logos, stored the same way as uploads
 * (Vercel Blob when BLOB_READ_WRITE_TOKEN is set, otherwise the local uploads folder).
 * Every demo account's password is Password123.
 */
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { deflateSync } from 'zlib';
import dataSource from './data-source';
import {
  AlertChannel, AlertFrequency, Application, ApplicationStatus, Category, Company, CompanyInvite, InviteStatus, Job, JobAlert,
  JobStatus, JobType, Lang, Payment, PaymentStatus, Role, SavedJob, SeekerProfile, User, WorkMode,
} from './entities';
import { logoPath, storeFile } from './common/upload';
import { TERMS_VERSION } from './common/constants';

const DEMO_DOMAIN = '@demo.loonslab.com';
const OLD_DEMO = ['@rassa.lk'];          // demo accounts from before the rename
const FORCE = process.argv.includes('--force');

// ───────────────────────────── time helpers ─────────────────────────────
const HOUR = 3_600_000, DAY = 24 * HOUR;
const now = Date.now();
const ago = (days: number, hours = 0) => new Date(now - days * DAY - hours * HOUR);
const ahead = (days: number, hours = 0) => new Date(now + days * DAY + hours * HOUR);
/** A clock time in Sri Lanka (UTC+05:30), `days` from today. */
function lkAt(days: number, hh: number, mm = 0) {
  const lkNow = new Date(now + 5.5 * HOUR);
  const d = Date.UTC(lkNow.getUTCFullYear(), lkNow.getUTCMonth(), lkNow.getUTCDate() + days, hh, mm) - 5.5 * HOUR;
  return new Date(d);
}

// ───────────────────────────── tiny file makers ─────────────────────────────
/** A one-page PDF CV (plain Helvetica text). */
function cvPdf(lines: { text: string; size?: number; gap?: number }[]): Buffer {
  const esc = (s: string) => s.replace(/[\\()]/g, (m) => '\\' + m);
  let y = 790;
  const ops = lines.map((l) => {
    y -= l.gap ?? (l.size ?? 11) + 7;
    return `BT /F1 ${l.size ?? 11} Tf 56 ${y} Td (${esc(l.text)}) Tj ET`;
  });
  const content = ops.join('\n');
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`,
  ];
  let out = '%PDF-1.4\n';
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(Buffer.byteLength(out)); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

/** A simple 160x160 PNG logo: a coloured tile with a white shape. */
function logoPng(c1: [number, number, number], c2: [number, number, number], shape: 'circle' | 'diamond' | 'wave' | 'leaf'): Buffer {
  const W = 160, raw = Buffer.alloc((W * 4 + 1) * W);
  for (let y = 0; y < W; y++) {
    raw[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const t = (x + y) / (2 * W);
      let [r, g, b] = [0, 1, 2].map((k) => Math.round(c1[k] * (1 - t) + c2[k] * t));
      const cx = x - W / 2, cy = y - W / 2;
      const inside =
        shape === 'circle' ? Math.hypot(cx, cy) < 42 && Math.hypot(cx, cy) > 24 :
        shape === 'diamond' ? Math.abs(cx) + Math.abs(cy) < 50 && Math.abs(cx) + Math.abs(cy) > 30 :
        shape === 'wave' ? Math.abs(cy - 16 * Math.sin(cx / 14)) < 9 && Math.abs(cx) < 56 :
        Math.hypot(cx - 14, cy + 14) < 46 && Math.hypot(cx + 14, cy - 14) < 46;
      if (inside) [r, g, b] = [255, 255, 255];
      raw.set([r, g, b, 255], y * (W * 4 + 1) + 1 + x * 4);
    }
  }
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf: Buffer) => { let c = 0xffffffff; for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(W, 4); ihdr.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const store = (kind: 'cvs' | 'logos', name: string, buffer: Buffer, mimetype: string) =>
  storeFile(kind, { originalname: name, buffer, mimetype } as Express.Multer.File);

// ───────────────────────────── reference data ─────────────────────────────
const categories = [
  { slug: 'it-software', nameEn: 'IT & Software', nameSi: 'තොරතුරු තාක්ෂණය', nameTa: 'தகவல் தொழில்நுட்பம்', icon: 'Computer' },
  { slug: 'accounting-finance', nameEn: 'Accounting & Finance', nameSi: 'ගිණුම්කරණය සහ මූල්‍ය', nameTa: 'கணக்கியல் & நிதி', icon: 'AccountBalance' },
  { slug: 'banking-insurance', nameEn: 'Banking & Insurance', nameSi: 'බැංකු සහ රක්ෂණ', nameTa: 'வங்கி & காப்பீடு', icon: 'Savings' },
  { slug: 'sales-marketing', nameEn: 'Sales & Marketing', nameSi: 'විකුණුම් සහ අලෙවිකරණය', nameTa: 'விற்பனை & சந்தைப்படுத்தல்', icon: 'TrendingUp' },
  { slug: 'hospitality-tourism', nameEn: 'Hospitality & Tourism', nameSi: 'සංචාරක සහ ආගන්තුක සත්කාර', nameTa: 'விருந்தோம்பல் & சுற்றுலா', icon: 'Hotel' },
  { slug: 'healthcare', nameEn: 'Healthcare & Nursing', nameSi: 'සෞඛ්‍ය සේවා', nameTa: 'சுகாதாரம்', icon: 'LocalHospital' },
  { slug: 'engineering', nameEn: 'Engineering', nameSi: 'ඉංජිනේරු', nameTa: 'பொறியியல்', icon: 'Engineering' },
  { slug: 'education', nameEn: 'Education & Teaching', nameSi: 'අධ්‍යාපනය', nameTa: 'கல்வி', icon: 'School' },
  { slug: 'apparel-manufacturing', nameEn: 'Apparel & Manufacturing', nameSi: 'ඇඟලුම් සහ නිෂ්පාදන', nameTa: 'ஆடை & உற்பத்தி', icon: 'Factory' },
  { slug: 'logistics', nameEn: 'Logistics & Transport', nameSi: 'ප්‍රවාහන සහ සැපයුම්', nameTa: 'போக்குவரத்து', icon: 'LocalShipping' },
  { slug: 'admin-hr', nameEn: 'Admin & HR', nameSi: 'පරිපාලන සහ මානව සම්පත්', nameTa: 'நிர்வாகம் & மனிதவளம்', icon: 'Badge' },
  { slug: 'customer-service', nameEn: 'Customer Service', nameSi: 'පාරිභෝගික සේවා', nameTa: 'வாடிக்கையாளர் சேவை', icon: 'SupportAgent' },
];

type Emp = { key: string; name: string; owner: string; lang: Lang; industry: string; district: string; size: string; verified: boolean; about: string; logo?: Parameters<typeof logoPng> };
const employers: Emp[] = [
  { key: 'ctl', name: 'Ceylon Tech Labs', owner: 'Hasitha Cooray', lang: Lang.EN, industry: 'Software', district: 'Colombo', size: '51-200', verified: true, logo: [[37, 99, 235], [14, 165, 233], 'circle'],
    about: 'Product engineering studio building fintech and logistics platforms for clients in Sri Lanka, Australia and Europe.' },
  { key: 'lbr', name: 'Lanka Bay Resorts', owner: 'Dilani Fernando', lang: Lang.EN, industry: 'Hospitality', district: 'Galle', size: '201-1000', verified: true, logo: [[219, 39, 119], [249, 115, 22], 'wave'],
    about: 'Boutique beach resorts across the southern coast, known for warm Sri Lankan hospitality.' },
  { key: 'iag', name: 'Island Apparel Group', owner: 'Ruwan Senanayake', lang: Lang.SI, industry: 'Manufacturing', district: 'Gampaha', size: '1000+', verified: false,
    about: 'Export apparel manufacturer with ethical factories in Gampaha and Kurunegala.' },
  { key: 'sfp', name: 'Serendib Finance PLC', owner: 'Anoma Wijesinghe', lang: Lang.EN, industry: 'Finance', district: 'Kandy', size: '201-1000', verified: true, logo: [[5, 150, 105], [20, 184, 166], 'diamond'],
    about: 'Licensed finance company serving SMEs and households through 40 branches island-wide.' },
  { key: 'jff', name: 'Jaffna Fresh Foods', owner: 'Kumaran Selvarajah', lang: Lang.TA, industry: 'Food & Beverage', district: 'Jaffna', size: '51-200', verified: false,
    about: 'Family-run producer of palmyrah, mango and spice products from the Northern Province, now exporting to the UK and Canada.' },
  { key: 'hch', name: 'Hill Country Hospitals', owner: 'Dr. Chathurika Abeysekara', lang: Lang.SI, industry: 'Healthcare', district: 'Nuwara Eliya', size: '201-1000', verified: true, logo: [[124, 58, 237], [37, 99, 235], 'leaf'],
    about: 'Private hospital group with 120 beds in Nuwara Eliya and Badulla, serving the hill country since 1998.' },
  { key: 'lpl', name: 'Lakpura Logistics', owner: 'Mohamed Rizwan', lang: Lang.EN, industry: 'Logistics', district: 'Colombo', size: '201-1000', verified: true,
    about: 'Freight forwarding, warehousing and island-wide distribution, with depots in Peliyagoda, Kurunegala and Hambantota.' },
  { key: 'ris', name: 'Ruhuna International School', owner: 'Nadeesha Kariyawasam', lang: Lang.SI, industry: 'Education', district: 'Matara', size: '51-200', verified: false,
    about: 'Bilingual Cambridge-curriculum school for 900 students from playgroup to A/Level in Matara.' },
];

type JobSeed = {
  key: string; co: string; cat: string; title: string; district: string; city?: string; type: JobType; mode: WorkMode;
  min?: number; max?: number; showSalary?: boolean; status: JobStatus; created: Date; expires: Date; reviewed?: Date; reason?: string; views: number; desc: string;
};
const OFFER = '\n\nWhat we offer:\n- Competitive salary and annual bonus\n- EPF / ETF and medical insurance\n- Training and a clear path to grow';
const jobs: JobSeed[] = [
  // Ceylon Tech Labs (verified): busy employer with many applicants
  { key: 'fullstack', co: 'ctl', cat: 'it-software', title: 'Senior Full Stack Developer (React / Node.js)', district: 'Colombo', city: 'Colombo 03', type: JobType.FULL_TIME, mode: WorkMode.HYBRID, min: 450000, max: 650000, status: JobStatus.APPROVED, created: ago(2), expires: ahead(28), views: 412,
    desc: 'Join our product team to build web platforms used by thousands of customers. You will design APIs in NestJS, build React and Next.js frontends and mentor junior engineers.' },
  { key: 'qa', co: 'ctl', cat: 'it-software', title: 'QA Automation Engineer', district: 'Colombo', city: 'Colombo 07', type: JobType.FULL_TIME, mode: WorkMode.HYBRID, min: 250000, max: 380000, status: JobStatus.APPROVED, created: ago(4), expires: ahead(26), views: 188,
    desc: 'Own our automated test suites with Playwright and Cypress, work closely with developers and help us ship reliable releases every week.' },
  { key: 'intern', co: 'ctl', cat: 'it-software', title: 'Software Engineering Intern', district: 'Colombo', type: JobType.INTERNSHIP, mode: WorkMode.ONSITE, min: 40000, max: 60000, status: JobStatus.APPROVED, created: ago(1, 5), expires: ahead(20), views: 356,
    desc: 'Six-month paid internship for undergraduates in computer science or IT. Learn modern TypeScript, cloud deployment and agile teamwork alongside senior engineers.' },
  { key: 'devops', co: 'ctl', cat: 'it-software', title: 'DevOps Engineer (AWS)', district: 'Colombo', type: JobType.FULL_TIME, mode: WorkMode.REMOTE, min: 400000, max: 550000, status: JobStatus.APPROVED, created: ago(6), expires: ahead(2, 6), views: 97,
    desc: 'Build and run our AWS infrastructure with Terraform, Docker and Kubernetes. Improve CI/CD pipelines, monitoring and security for client projects.' },
  { key: 'mobile', co: 'ctl', cat: 'it-software', title: 'React Native Developer', district: 'Colombo', type: JobType.CONTRACT, mode: WorkMode.REMOTE, status: JobStatus.APPROVED, created: ago(0, 6), expires: ahead(30), views: 23, showSalary: false, min: 300000, max: 450000,
    desc: 'Twelve-month contract building a React Native app for a regional bank. Salary is negotiable for the right person.' },
  { key: 'pm-closed', co: 'ctl', cat: 'it-software', title: 'Technical Project Manager', district: 'Colombo', type: JobType.FULL_TIME, mode: WorkMode.HYBRID, min: 500000, max: 700000, status: JobStatus.CLOSED, created: ago(40), expires: ahead(5), views: 530,
    desc: 'Lead delivery for two client accounts with distributed teams. (Position filled.)' },
  // Lanka Bay Resorts (verified)
  { key: 'frontoffice', co: 'lbr', cat: 'hospitality-tourism', title: 'Front Office Executive', district: 'Galle', city: 'Unawatuna', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 85000, max: 110000, status: JobStatus.APPROVED, created: ago(3), expires: ahead(27), views: 264,
    desc: 'Welcome guests, manage reservations and make every stay memorable. English fluency required; a third language such as German or Russian is a plus.' },
  { key: 'chef', co: 'lbr', cat: 'hospitality-tourism', title: 'Commis Chef', district: 'Galle', city: 'Hikkaduwa', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 60000, max: 80000, status: JobStatus.APPROVED, created: ago(8), expires: ahead(22), views: 141,
    desc: 'Prepare Sri Lankan and international dishes in our busy resort kitchen. Hotel school certificate preferred. Accommodation and meals provided.' },
  { key: 'guest', co: 'lbr', cat: 'customer-service', title: 'Guest Relations Officer (Seasonal)', district: 'Matara', city: 'Mirissa', type: JobType.TEMPORARY, mode: WorkMode.ONSITE, min: 70000, max: 90000, status: JobStatus.APPROVED, created: ago(10), expires: ahead(1, 4), views: 203,
    desc: 'Seasonal role from December to April handling guest requests, excursions and feedback at our Mirissa beach property.' },
  { key: 'spa', co: 'lbr', cat: 'hospitality-tourism', title: 'Spa Therapist', district: 'Galle', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 65000, max: 85000, status: JobStatus.APPROVED, created: ago(45), expires: ago(15), views: 312,
    desc: 'Deliver Ayurvedic and international spa treatments. NVQ Level 4 or equivalent required. (This advert has expired.)' },
  // Island Apparel Group (NOT verified: its jobs wait for review)
  { key: 'supervisor', co: 'iag', cat: 'apparel-manufacturing', title: 'Production Supervisor', district: 'Gampaha', city: 'Katunayake', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 120000, max: 160000, status: JobStatus.APPROVED, created: ago(9), reviewed: ago(8, 20), expires: ahead(21), views: 175,
    desc: 'Lead a production line of 60 operators, track daily efficiency targets and maintain quality standards for international brands.' },
  { key: 'operators', co: 'iag', cat: 'apparel-manufacturing', title: 'Sewing Machine Operators - Immediate Hiring', district: 'Kurunegala', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 55000, max: 70000, status: JobStatus.APPROVED, created: ago(5), reviewed: ago(4, 22), expires: ahead(25), views: 488,
    desc: 'Experienced and trainee machine operators wanted. Free transport, meals, attendance bonus and EPF/ETF. Walk-in interviews every weekday.' },
  { key: 'qc', co: 'iag', cat: 'apparel-manufacturing', title: 'Quality Controller', district: 'Gampaha', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 75000, max: 95000, status: JobStatus.PENDING, created: ago(1, 6), expires: ahead(30), views: 0,
    desc: 'Inspect finished garments against buyer specifications and keep quality reports for each production batch.' },
  { key: 'fees', co: 'iag', cat: 'apparel-manufacturing', title: 'Factory Workers - Overseas (Jordan)', district: 'Gampaha', type: JobType.CONTRACT, mode: WorkMode.ONSITE, min: 150000, max: 200000, status: JobStatus.REJECTED, created: ago(7), reviewed: ago(6, 18), expires: ahead(23), views: 0,
    reason: 'Overseas jobs can only be posted by agencies licensed by the SLBFE, with the licence number shown in the advert.',
    desc: 'Garment factory work in Jordan on a two-year contract. Registration fee applies.' },
  // Serendib Finance PLC (verified)
  { key: 'accounts', co: 'sfp', cat: 'accounting-finance', title: 'Accounts Executive', district: 'Kandy', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 95000, max: 125000, status: JobStatus.APPROVED, created: ago(2, 10), expires: ahead(28), views: 230,
    desc: 'Prepare monthly accounts, reconciliations and tax workings. CA / CIMA part-qualified candidates with two years of experience are welcome to apply.' },
  { key: 'branch', co: 'sfp', cat: 'banking-insurance', title: 'Branch Manager - Jaffna', district: 'Jaffna', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 200000, max: 280000, status: JobStatus.APPROVED, created: ago(11), expires: ahead(19), views: 167,
    desc: 'Lead our Jaffna branch team, grow the lending portfolio and build relationships with local businesses. Tamil and English fluency required.' },
  { key: 'marketing', co: 'sfp', cat: 'sales-marketing', title: 'Marketing Officer', district: 'Kandy', type: JobType.FULL_TIME, mode: WorkMode.HYBRID, min: 80000, max: 110000, status: JobStatus.APPROVED, created: ago(12), expires: ahead(18), views: 120,
    desc: 'Plan digital and on-ground campaigns across the Central Province. Sinhala and English content writing skills are essential.' },
  { key: 'callcentre', co: 'sfp', cat: 'customer-service', title: 'Call Centre Agent (Sinhala / Tamil)', district: 'Colombo', type: JobType.PART_TIME, mode: WorkMode.ONSITE, min: 45000, max: 60000, status: JobStatus.APPROVED, created: ago(0, 20), expires: ahead(29), views: 76,
    desc: 'Help customers over phone and WhatsApp in Sinhala, Tamil and English. Flexible shifts, ideal for students and returning workers.' },
  { key: 'recovery', co: 'sfp', cat: 'banking-insurance', title: 'Recovery Officer', district: 'Kurunegala', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 70000, max: 90000, status: JobStatus.CLOSED, created: ago(35), expires: ahead(2), views: 260,
    desc: 'Follow up overdue leasing accounts in the North Western Province. Motorbike and licence required. (Recruitment complete.)' },
  // Jaffna Fresh Foods (NOT verified, Tamil-speaking owner)
  { key: 'jffsales', co: 'jff', cat: 'sales-marketing', title: 'Sales Representative - Northern Province', district: 'Jaffna', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 60000, max: 85000, status: JobStatus.PENDING, created: ago(1, 8), expires: ahead(30), views: 0,
    desc: 'Visit retailers and supermarkets across Jaffna, Kilinochchi and Mullaitivu. Tamil fluency and a motorbike licence required.' },
  { key: 'jffqa', co: 'jff', cat: 'engineering', title: 'Food Technologist', district: 'Jaffna', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 110000, max: 140000, status: JobStatus.PENDING, created: ago(0, 3), expires: ahead(30), views: 0,
    desc: 'Run quality checks and HACCP documentation for our export products. BSc in Food Science or similar.' },
  { key: 'jffdriver', co: 'jff', cat: 'logistics', title: 'Delivery Driver', district: 'Jaffna', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, status: JobStatus.REJECTED, created: ago(3), reviewed: ago(2, 20), expires: ahead(27), views: 0,
    reason: 'Please add the salary range or working hours, and remove the request for a cash deposit from applicants.',
    desc: 'Lorry driver for island-wide deliveries. Applicants must pay a Rs. 10,000 refundable deposit.' },
  // Hill Country Hospitals (verified)
  { key: 'nurse', co: 'hch', cat: 'healthcare', title: 'Registered Nurse (ICU)', district: 'Nuwara Eliya', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 120000, max: 170000, status: JobStatus.APPROVED, created: ago(4, 12), expires: ahead(26), views: 198,
    desc: 'Provide critical care nursing in our 12-bed ICU. SLNC registration and two years of ICU experience required. Staff quarters available.' },
  { key: 'pharmacist', co: 'hch', cat: 'healthcare', title: 'Pharmacist', district: 'Badulla', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 110000, max: 150000, status: JobStatus.APPROVED, created: ago(14), expires: ahead(16), views: 89,
    desc: 'Run the hospital pharmacy, manage stock and advise patients. Registered with the SLMC as a pharmacist.' },
  { key: 'receptionist', co: 'hch', cat: 'admin-hr', title: 'Hospital Receptionist', district: 'Nuwara Eliya', type: JobType.PART_TIME, mode: WorkMode.ONSITE, min: 40000, max: 50000, status: JobStatus.APPROVED, created: ago(0, 2), expires: ahead(30), views: 8,
    desc: 'Weekend and evening shifts at our front desk. Sinhala, Tamil and English speakers preferred.' },
  // Lakpura Logistics (verified, joined through an invite)
  { key: 'coordinator', co: 'lpl', cat: 'logistics', title: 'Logistics Coordinator', district: 'Gampaha', city: 'Peliyagoda', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 90000, max: 130000, status: JobStatus.APPROVED, created: ago(5, 6), expires: ahead(25), views: 143,
    desc: 'Coordinate inbound and outbound shipments with freight forwarders, customs agents and the Port of Colombo.' },
  { key: 'warehouse', co: 'lpl', cat: 'logistics', title: 'Warehouse Assistant', district: 'Hambantota', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 50000, max: 65000, status: JobStatus.APPROVED, created: ago(7), expires: ahead(23), views: 210,
    desc: 'Receive, store and dispatch goods at our Hambantota depot. Forklift licence is an advantage; training provided.' },
  { key: 'hrexec', co: 'lpl', cat: 'admin-hr', title: 'HR Executive', district: 'Colombo', type: JobType.FULL_TIME, mode: WorkMode.HYBRID, min: 100000, max: 140000, status: JobStatus.APPROVED, created: ago(16), expires: ahead(14), views: 156,
    desc: 'Handle recruitment, onboarding, payroll inputs and staff welfare for 350 employees. CIPM qualification preferred.' },
  // Ruhuna International School (NOT verified)
  { key: 'teacher', co: 'ris', cat: 'education', title: 'English Teacher (Grades 6-11)', district: 'Matara', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 80000, max: 110000, status: JobStatus.PENDING, created: ago(1, 20), expires: ahead(30), views: 0,
    desc: 'Teach Cambridge Lower Secondary and IGCSE English. A degree and teaching qualification are required.' },
  { key: 'ict', co: 'ris', cat: 'education', title: 'ICT Teacher', district: 'Matara', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 85000, max: 115000, status: JobStatus.APPROVED, created: ago(13), reviewed: ago(12, 18), expires: ahead(17), views: 64,
    desc: 'Teach ICT and computer science up to A/Level and run the school coding club.' },
];

type SeekerSeed = {
  key: string; name: string; lang: Lang; phone?: string; district: string; headline: string; summary: string; skills: string[]; exp: number;
  available?: number; cv: boolean; jobsHad: string[]; education: string;
};
const seekers: SeekerSeed[] = [
  { key: 'nimal', name: 'Nimal Perera', lang: Lang.EN, phone: '94771234567', district: 'Colombo', headline: 'Full stack developer', exp: 4, cv: true, available: 30,
    summary: 'Full stack developer with four years building React and Node.js products for fintech and e-commerce clients.',
    skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'AWS'], jobsHad: ['Software Engineer, Virtusa-style services firm (2022-now)', 'Associate Engineer, local e-commerce startup (2020-2022)'], education: 'BSc (Hons) Computer Science, University of Colombo' },
  { key: 'kavindi', name: 'Kavindi Fernando', lang: Lang.SI, phone: '94712345678', district: 'Kandy', headline: 'Part-qualified accountant (CIMA)', exp: 3, cv: true,
    summary: 'CIMA passed finalist with three years in audit and management accounting.', skills: ['Excel', 'QuickBooks', 'Tax', 'IFRS'],
    jobsHad: ['Audit Senior, chartered accountants firm (2022-now)', 'Accounts Trainee, Kandy hotel group (2021-2022)'], education: 'BBA (Accounting), University of Peradeniya' },
  { key: 'tharshan', name: 'Tharshan Sivakumar', lang: Lang.TA, phone: '94761112233', district: 'Jaffna', headline: 'Banking professional', exp: 7, cv: true,
    summary: 'Seven years in branch banking in the Northern Province, most recently as assistant branch manager.', skills: ['Lending', 'Team leadership', 'Tamil', 'English'],
    jobsHad: ['Assistant Branch Manager, licensed bank (2021-now)', 'Credit Officer (2017-2021)'], education: 'BCom, University of Jaffna' },
  { key: 'ishara', name: 'Ishara Wickramasinghe', lang: Lang.SI, phone: '94701239876', district: 'Galle', headline: 'Hotel front office associate', exp: 2, cv: true,
    summary: 'Front office associate with two seasons at a five-star south coast hotel. Speaks English and basic German.', skills: ['Opera PMS', 'Guest relations', 'German (basic)'],
    jobsHad: ['Front Office Associate, south coast resort (2023-now)'], education: 'Diploma in Hotel Management, SLITHM' },
  { key: 'fathima', name: 'Fathima Rizna', lang: Lang.EN, phone: '94754567890', district: 'Colombo', headline: 'Customer service team lead', exp: 5, cv: true,
    summary: 'Customer service lead fluent in Sinhala, Tamil and English, experienced with call centres and WhatsApp support.', skills: ['Customer service', 'Zendesk', 'Sinhala', 'Tamil', 'English'],
    jobsHad: ['Team Lead, telco contact centre (2021-now)', 'Agent (2019-2021)'], education: 'Diploma in Business Management, NIBM' },
  { key: 'chamara', name: 'Chamara Bandara', lang: Lang.SI, phone: '94778889900', district: 'Gampaha', headline: 'Logistics and warehouse supervisor', exp: 6, cv: true,
    summary: 'Six years running warehouse shifts and freight paperwork for import and export cargo.', skills: ['Warehouse', 'Customs documents', 'Forklift'],
    jobsHad: ['Shift Supervisor, freight forwarder (2020-now)', 'Store Keeper (2018-2020)'], education: 'Diploma in Logistics Management, CILT' },
  { key: 'priya', name: 'Priya Nadarajah', lang: Lang.TA, phone: '94765556677', district: 'Nuwara Eliya', headline: 'ICU nurse', exp: 4, cv: true,
    summary: 'SLNC-registered nurse with four years in intensive care.', skills: ['Critical care', 'Patient monitoring', 'Tamil', 'Sinhala'],
    jobsHad: ['Staff Nurse, ICU, teaching hospital (2021-now)'], education: 'Diploma in Nursing, School of Nursing Kandy' },
  { key: 'ashan', name: 'Ashan de Silva', lang: Lang.EN, district: 'Colombo', headline: '', exp: 0, cv: false,
    summary: '', skills: [], jobsHad: [], education: '' },
  { key: 'malsha', name: 'Malsha Herath', lang: Lang.SI, phone: '94719998877', district: 'Gampaha', headline: 'Garment quality inspector', exp: 3, cv: true,
    summary: 'Quality inspector for knitwear and denim lines, trained on AQL sampling.', skills: ['AQL', 'Quality reports', 'Denim'],
    jobsHad: ['QC Inspector, export apparel factory (2022-now)'], education: 'NVQ Level 4 in Apparel Production' },
  { key: 'ifham', name: 'Mohamed Ifham', lang: Lang.EN, phone: '94723334455', district: 'Colombo', headline: 'Cloud and DevOps engineer', exp: 5, cv: true,
    summary: 'DevOps engineer with five years on AWS, Kubernetes and Terraform.', skills: ['AWS', 'Kubernetes', 'Terraform', 'CI/CD'],
    jobsHad: ['DevOps Engineer, SaaS company (2021-now)', 'Systems Engineer (2019-2021)'], education: 'BSc Software Engineering, SLIIT' },
];

// [seeker, job, status, applied (days ago), cover letter?, interview?]
type AppSeed = [string, string, ApplicationStatus, number, string?, { at: Date; where: string; note?: string }?];
const S = ApplicationStatus;
const applications: AppSeed[] = [
  ['nimal', 'fullstack', S.SHORTLISTED, 1.5, 'I have built React and NestJS products for four years and would love to help grow your platform.',
    { at: lkAt(2, 10, 0), where: 'Level 5, 123 Galle Road, Colombo 03', note: 'Please bring your NIC. The technical interview takes about an hour.' }],
  ['nimal', 'qa', S.VIEWED, 3],
  ['nimal', 'devops', S.REJECTED, 5, 'Keen to grow into DevOps.'],
  ['nimal', 'pm-closed', S.REJECTED, 30],
  ['nimal', 'mobile', S.SUBMITTED, 0.2],
  ['ifham', 'devops', S.SHORTLISTED, 4, 'Five years on AWS, EKS and Terraform; I can start in a month.',
    { at: lkAt(-1, 14, 30), where: 'Online (Google Meet link sent by email)' }],
  ['ifham', 'fullstack', S.VIEWED, 1.8],
  ['ashan', 'intern', S.SUBMITTED, 0.5, 'Second-year undergraduate keen to learn. My CV is attached.'],
  ['kavindi', 'accounts', S.SHORTLISTED, 2, 'CIMA finalist with audit experience, based in Kandy.',
    { at: lkAt(4, 11, 0), where: 'Serendib Finance head office, 45 Dalada Veediya, Kandy' }],
  ['kavindi', 'marketing', S.SUBMITTED, 6],
  ['tharshan', 'branch', S.HIRED, 9, 'I have managed lending teams in Jaffna for four years.'],
  ['fathima', 'callcentre', S.SUBMITTED, 0.6],
  ['fathima', 'guest', S.VIEWED, 7],
  ['fathima', 'hrexec', S.REJECTED, 12],
  ['ishara', 'frontoffice', S.SHORTLISTED, 2.5, 'Two seasons at a five-star resort, and I speak basic German.',
    { at: lkAt(1, 15, 0), where: 'Lanka Bay Resorts, Unawatuna' }],
  ['ishara', 'guest', S.SUBMITTED, 6],
  ['ishara', 'chef', S.REJECTED, 7],
  ['chamara', 'coordinator', S.VIEWED, 4],
  ['chamara', 'warehouse', S.SUBMITTED, 5],
  ['priya', 'nurse', S.SHORTLISTED, 3, 'SLNC-registered ICU nurse, happy to relocate to Nuwara Eliya.',
    { at: lkAt(3, 9, 30), where: 'Hill Country Hospitals, Nuwara Eliya', note: 'Bring your SLNC certificate.' }],
  ['priya', 'pharmacist', S.SUBMITTED, 10],
  ['malsha', 'supervisor', S.VIEWED, 6],
  ['malsha', 'operators', S.HIRED, 4],
  ['kavindi', 'fullstack', S.SUBMITTED, 1],
  ['fathima', 'fullstack', S.REJECTED, 2],
  ['chamara', 'operators', S.SUBMITTED, 3],
];

const saved: [string, string][] = [
  ['nimal', 'intern'], ['nimal', 'devops'], ['nimal', 'hrexec'], ['kavindi', 'branch'], ['fathima', 'frontoffice'],
  ['ishara', 'spa'], ['priya', 'receptionist'], ['ashan', 'fullstack'], ['ashan', 'qa'], ['ifham', 'mobile'],
];

// [seeker, keywords, category slug, district, frequency, digest time, active]
const alerts: [string, string | null, string | null, string | null, AlertFrequency, string, boolean][] = [
  ['nimal', 'react', 'it-software', 'Colombo', AlertFrequency.INSTANT, '08:00', true],
  ['nimal', 'developer', null, null, AlertFrequency.DAILY, '08:00', true],
  ['nimal', 'manager', null, 'Kandy', AlertFrequency.DAILY, '18:30', false],
  ['kavindi', null, 'accounting-finance', 'Kandy', AlertFrequency.DAILY, '07:30', true],
  ['tharshan', 'manager', 'banking-insurance', 'Jaffna', AlertFrequency.INSTANT, '08:00', true],
  ['ishara', 'hotel', 'hospitality-tourism', 'Galle', AlertFrequency.DAILY, '09:00', true],
  ['fathima', null, 'customer-service', 'Colombo', AlertFrequency.INSTANT, '08:00', true],
  ['priya', 'nurse', 'healthcare', null, AlertFrequency.INSTANT, '08:00', true],
  ['ashan', 'intern', null, null, AlertFrequency.DAILY, '20:00', true],
  ['ifham', 'aws', 'it-software', null, AlertFrequency.DAILY, '08:00', true],
];

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function main() {
  await dataSource.initialize();
  await dataSource.runMigrations();
  const m = dataSource.manager;

  // ── Safety: only wipe databases that hold nothing but demo accounts ──
  const real = await m.query(
    `SELECT email FROM users WHERE email NOT LIKE $1 ${OLD_DEMO.map((_, i) => `AND email NOT LIKE $${i + 2}`).join(' ')} LIMIT 5`,
    [`%${DEMO_DOMAIN}`, ...OLD_DEMO.map((d) => `%${d}`)],
  );
  if (real.length && !FORCE) {
    console.error(`\nNot seeding: this database has accounts that aren't demo accounts, e.g. ${real.map((r: { email: string }) => r.email).join(', ')}.`);
    console.error('Seeding deletes EVERYTHING. If you are sure, run:  npm run seed -- --force\n');
    process.exit(1);
  }

  console.log('Clearing all data...');
  const tables = ['company_invites', 'password_resets', 'payments', 'saved_jobs', 'job_alerts', 'applications', 'jobs', 'companies', 'seeker_profiles', 'users', 'categories'];
  await m.query(`TRUNCATE ${tables.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`);

  console.log('Seeding...');
  await m.insert(Category, categories);
  const cat = Object.fromEntries((await m.find(Category)).map((c) => [c.slug, c.id]));
  const passwordHash = await bcrypt.hash('Password123', 10);
  const consent = { termsAcceptedAt: ago(20), termsVersion: TERMS_VERSION };
  const mkUser = (u: Partial<User>, created: Date) => m.save(User, { ...consent, ...u, passwordHash, createdAt: created } as User);

  // Admins
  const admin = await mkUser({ email: `admin${DEMO_DOMAIN}`, name: 'Site Admin', role: Role.ADMIN, language: Lang.EN }, ago(60));
  await mkUser({ email: `moderator${DEMO_DOMAIN}`, name: 'Sanduni Jayawardena', role: Role.ADMIN, language: Lang.SI }, ago(45));

  // Employers + companies
  const company: Record<string, Company> = {};
  for (const [i, e] of employers.entries()) {
    const owner = await mkUser({ email: `employer${i + 1}${DEMO_DOMAIN}`, name: e.owner, role: Role.EMPLOYER, language: e.lang, phone: `9477${String(2000000 + i * 1111).padStart(7, '0')}` }, ago(50 - i * 4));
    const slug = slugify(e.name);
    const logoUrl = e.logo ? logoPath(await store('logos', `${slug}.png`, logoPng(...e.logo), 'image/png')) : null;
    company[e.key] = await m.save(Company, {
      ownerId: owner.id, name: e.name, slug, industry: e.industry, district: e.district, size: e.size, verified: e.verified, about: e.about,
      website: `https://www.${slug}.lk`, logoUrl,
    });
    await m.query('UPDATE companies SET "createdAt" = $1 WHERE id = $2', [ago(50 - i * 4), company[e.key].id]);
  }

  // Jobs
  const job: Record<string, Job> = {};
  for (const j of jobs) {
    const saved = await m.save(Job, {
      title: j.title, description: j.desc + OFFER,
      requirements: '- Relevant qualification or experience\n- Good communication in English and Sinhala or Tamil\n- A positive, team-first attitude',
      companyId: company[j.co].id, categoryId: cat[j.cat], district: j.district, city: j.city ?? null, type: j.type, workMode: j.mode,
      salaryMin: j.min ?? null, salaryMax: j.max ?? null, showSalary: j.showSalary ?? true,
      status: j.status, rejectReason: j.reason ?? null, featured: false, featuredUntil: null, views: j.views,
      expiresAt: j.expires, reviewedAt: j.reviewed ?? (j.status === JobStatus.PENDING ? null : new Date(j.created.getTime() + 2 * HOUR)),
    });
    await m.query('UPDATE jobs SET "createdAt" = $1, "updatedAt" = $2 WHERE id = $3', [j.created, j.reviewed ?? j.created, saved.id]);
    job[j.key] = saved;
  }

  // Job seekers, profiles and CVs
  const seeker: Record<string, User> = {};
  const cvKey: Record<string, { url: string; name: string }> = {};
  for (const [i, s] of seekers.entries()) {
    const email = s.key === 'nimal' ? `seeker${DEMO_DOMAIN}` : `${s.key}${DEMO_DOMAIN}`;
    const u = await mkUser({ email, name: s.name, role: Role.SEEKER, language: s.lang, phone: s.phone ?? null }, s.key === 'ashan' ? ago(0, 5) : ago(40 - i * 3));
    seeker[s.key] = u;
    let cvUrl: string | null = null, cvName: string | null = null;
    if (s.cv) {
      cvName = `${s.name.replace(/\s+/g, '_')}_CV.pdf`;
      const pdf = cvPdf([
        { text: s.name, size: 22, gap: 10 }, { text: s.headline, size: 13 }, { text: `${email}  |  +${s.phone}  |  ${s.district}, Sri Lanka`, size: 10 },
        { text: 'Profile', size: 14, gap: 34 }, { text: s.summary },
        { text: 'Experience', size: 14, gap: 34 }, ...s.jobsHad.map((t) => ({ text: `- ${t}` })),
        { text: 'Skills', size: 14, gap: 34 }, { text: s.skills.join(', ') },
        { text: 'Education', size: 14, gap: 34 }, { text: s.education },
        { text: 'Demo CV generated for the Loons Seek test data.', size: 8, gap: 60 },
      ]);
      cvUrl = await store('cvs', cvName, pdf, 'application/pdf');
      cvKey[s.key] = { url: cvUrl, name: cvName };
    }
    await m.save(SeekerProfile, {
      userId: u.id, headline: s.headline || null, summary: s.summary || null, district: s.district, skills: s.skills, experience: s.exp || null,
      cvUrl, cvName, availableFrom: s.available ? ahead(s.available).toISOString().slice(0, 10) : null,
    });
  }

  // Applications (each keeps a copy of the seeker's CV at the time, like the real flow)
  for (const [sk, jk, status, daysAgo, cover, interview] of applications) {
    const cv = cvKey[sk] ?? { url: cvKey.nimal.url, name: 'CV.pdf' };
    const a = await m.save(Application, {
      jobId: job[jk].id, userId: seeker[sk].id, coverLetter: cover ?? null, cvUrl: cv.url, cvName: cv.name, status,
      interviewAt: interview?.at ?? null, interviewLocation: interview?.where ?? null, interviewNote: interview?.note ?? null,
    });
    const at = new Date(now - daysAgo * DAY);
    await m.query('UPDATE applications SET "createdAt" = $1, "updatedAt" = $2 WHERE id = $3', [at, status === S.SUBMITTED ? at : new Date(at.getTime() + 20 * HOUR), a.id]);
  }

  for (const [sk, jk] of saved) await m.insert(SavedJob, { userId: seeker[sk].id, jobId: job[jk].id });

  for (const [sk, kw, c, d, freq, time, active] of alerts) {
    await m.save(JobAlert, {
      userId: seeker[sk].id, keywords: kw, categoryId: c ? cat[c] : null, district: d, channels: [AlertChannel.EMAIL],
      frequency: freq, digestTime: time, active, lastSentAt: active ? ago(0, 14) : ago(9),
    });
  }

  // Payment history from before featured listings were switched off: paid, failed, cancelled
  const pay = async (co: string, jk: string, status: PaymentStatus, daysAgo: number) => {
    const p = await m.save(Payment, { orderId: `LS-${randomBytes(4).toString('hex').toUpperCase()}`, jobId: job[jk].id, companyId: company[co].id, amount: 2500, currency: 'LKR', days: 30, status, payhereRef: status === PaymentStatus.PAID ? String(320000000000 + Math.floor(Math.random() * 1e9)) : null });
    await m.query('UPDATE payments SET "createdAt" = $1, "updatedAt" = $1 WHERE id = $2', [ago(daysAgo), p.id]);
  };
  await pay('ctl', 'pm-closed', PaymentStatus.PAID, 38);
  await pay('lbr', 'spa', PaymentStatus.PAID, 44);
  await pay('sfp', 'recovery', PaymentStatus.FAILED, 33);
  await pay('sfp', 'recovery', PaymentStatus.PAID, 33);
  await pay('lbr', 'chef', PaymentStatus.CANCELLED, 8);

  // Company invites: waiting, expired, cancelled, and one that turned into Lakpura Logistics
  const lplOwner = await m.findOneByOrFail(User, { id: company.lpl.ownerId });
  const invite = (v: Partial<CompanyInvite>) => m.save(CompanyInvite, { tokenHash: sha(randomBytes(32).toString('hex')), invitedById: admin.id, language: Lang.EN, sendCount: 1, ...v } as CompanyInvite);
  await invite({ companyName: 'Dilmah Hospitality Group', contactName: 'Sachini Peiris', email: `careers.dilmahhg${DEMO_DOMAIN}`, note: 'Great to meet you at the Colombo hospitality fair.', status: InviteStatus.PENDING, expiresAt: ahead(12), lastSentAt: ago(2), autoVerify: true });
  await invite({ companyName: 'Nallur Textiles', contactName: 'Vasanthi Rajan', email: `hr.nallurtextiles${DEMO_DOMAIN}`, language: Lang.TA, status: InviteStatus.PENDING, expiresAt: ahead(13), lastSentAt: ago(1), sendCount: 2 });
  await invite({ companyName: 'Kandy Spice Traders', email: `jobs.kandyspice${DEMO_DOMAIN}`, language: Lang.SI, status: InviteStatus.PENDING, expiresAt: ago(3), lastSentAt: ago(17), sendCount: 3 });
  await invite({ companyName: 'Blue Lagoon Tours', contactName: 'Asela Gunasekara', email: `asela.bluelagoon${DEMO_DOMAIN}`, status: InviteStatus.REVOKED, expiresAt: ahead(6), lastSentAt: ago(8) });
  await invite({ companyName: 'Lakpura Logistics', contactName: 'Mohamed Rizwan', email: lplOwner.email, status: InviteStatus.ACCEPTED, expiresAt: ago(20), lastSentAt: ago(34), acceptedAt: ago(30), acceptedUserId: lplOwner.id, autoVerify: true });

  const count = async (t: string, where = '') => Number((await m.query(`SELECT count(*) FROM ${t} ${where}`))[0].count);
  console.log(`
Done. Loaded:
  ${await count('users', `WHERE role='ADMIN'`)} admins, ${await count('users', `WHERE role='EMPLOYER'`)} employers, ${await count('users', `WHERE role='SEEKER'`)} job seekers (English, Sinhala and Tamil)
  ${await count('companies')} companies (${await count('companies', 'WHERE verified')} verified), ${await count('jobs')} jobs: ${await count('jobs', `WHERE status='APPROVED' AND "expiresAt" > now()`)} live, ${await count('jobs', `WHERE status='PENDING'`)} waiting for review, ${await count('jobs', `WHERE status='REJECTED'`)} rejected, ${await count('jobs', `WHERE status='CLOSED'`)} closed, ${await count('jobs', `WHERE status='APPROVED' AND "expiresAt" <= now()`)} expired
  ${await count('applications')} applications (${await count('applications', `WHERE "interviewAt" IS NOT NULL`)} with interviews), ${await count('saved_jobs')} saved jobs, ${await count('job_alerts')} job alerts
  ${await count('company_invites')} company invites, ${await count('payments')} payments

Demo logins (password: Password123)
  Admin:      admin${DEMO_DOMAIN}   (also moderator${DEMO_DOMAIN}, Sinhala)
  Job seeker: seeker${DEMO_DOMAIN}  (Nimal: interview booked, saved jobs, alerts)
              kavindi${DEMO_DOMAIN} (Sinhala), tharshan${DEMO_DOMAIN} (Tamil, hired), ashan${DEMO_DOMAIN} (new, empty profile)
  Employer:   employer1${DEMO_DOMAIN} (Ceylon Tech Labs, many applicants)
              employer3${DEMO_DOMAIN} (Island Apparel, unverified: pending + rejected jobs)
              employer5${DEMO_DOMAIN} (Jaffna Fresh Foods, Tamil, unverified)
`);
  await dataSource.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
