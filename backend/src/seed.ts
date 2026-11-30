/**
 * Demo data: categories (EN/SI/TA), an admin, a job seeker, 4 employers and 15 jobs.
 * Run with: npm run seed
 */
import * as bcrypt from 'bcryptjs';
import dataSource from './data-source';
import { Category, Company, Job, JobStatus, JobType, Role, SeekerProfile, User, WorkMode } from './entities';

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

const employers = [
  { name: 'Ceylon Tech Labs', industry: 'Software', district: 'Colombo', verified: true, size: '51-200', about: 'Product engineering studio building fintech and logistics platforms for clients in Sri Lanka, Australia and Europe.' },
  { name: 'Lanka Bay Resorts', industry: 'Hospitality', district: 'Galle', verified: true, size: '201-1000', about: 'Boutique beach resorts across the southern coast, known for warm Sri Lankan hospitality.' },
  { name: 'Island Apparel Group', industry: 'Manufacturing', district: 'Gampaha', verified: false, size: '1000+', about: 'Export apparel manufacturer with ethical factories in Gampaha and Kurunegala.' },
  { name: 'Serendib Finance PLC', industry: 'Finance', district: 'Kandy', verified: true, size: '201-1000', about: 'Licensed finance company serving SMEs and households through 40 branches island-wide.' },
];

const jobs: Array<{ c: number; cat: string; title: string; district: string; city?: string; type: JobType; mode: WorkMode; min?: number; max?: number; featured?: boolean; desc: string }> = [
  { c: 0, cat: 'it-software', title: 'Senior Full Stack Developer (React / Node.js)', district: 'Colombo', city: 'Colombo 03', type: JobType.FULL_TIME, mode: WorkMode.HYBRID, min: 450000, max: 650000, featured: true, desc: 'Join our product team to build modern web platforms used by thousands of customers. You will design APIs in NestJS, build React/Next.js frontends and mentor junior engineers.' },
  { c: 0, cat: 'it-software', title: 'QA Automation Engineer', district: 'Colombo', city: 'Colombo 07', type: JobType.FULL_TIME, mode: WorkMode.HYBRID, min: 250000, max: 380000, desc: 'Own our automated test suites with Playwright and Cypress, work closely with developers and help us ship reliable releases every week.' },
  { c: 0, cat: 'it-software', title: 'Software Engineering Intern', district: 'Colombo', type: JobType.INTERNSHIP, mode: WorkMode.ONSITE, min: 40000, max: 60000, desc: 'Six-month paid internship for undergraduates in computer science or IT. Learn modern TypeScript, cloud deployment and agile teamwork alongside senior engineers.' },
  { c: 0, cat: 'it-software', title: 'DevOps Engineer (AWS)', district: 'Colombo', type: JobType.FULL_TIME, mode: WorkMode.REMOTE, min: 400000, max: 550000, desc: 'Build and run our AWS infrastructure with Terraform, Docker and Kubernetes. Improve CI/CD pipelines, monitoring and security for client projects.' },
  { c: 1, cat: 'hospitality-tourism', title: 'Front Office Executive', district: 'Galle', city: 'Unawatuna', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 85000, max: 110000, featured: true, desc: 'Welcome guests, manage reservations and make every stay memorable. English fluency required; a third language such as German or Russian is a plus.' },
  { c: 1, cat: 'hospitality-tourism', title: 'Commis Chef', district: 'Galle', city: 'Hikkaduwa', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 60000, max: 80000, desc: 'Prepare Sri Lankan and international dishes in our busy resort kitchen. Hotel school certificate preferred. Accommodation and meals provided.' },
  { c: 1, cat: 'customer-service', title: 'Guest Relations Officer (Seasonal)', district: 'Matara', city: 'Mirissa', type: JobType.TEMPORARY, mode: WorkMode.ONSITE, min: 70000, max: 90000, desc: 'Seasonal role from December to April handling guest requests, excursions and feedback at our Mirissa beach property.' },
  { c: 2, cat: 'apparel-manufacturing', title: 'Production Supervisor', district: 'Gampaha', city: 'Katunayake', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 120000, max: 160000, desc: 'Lead a production line of 60 operators, track daily efficiency targets and maintain quality standards for international brands.' },
  { c: 2, cat: 'apparel-manufacturing', title: 'Sewing Machine Operators - Immediate Hiring', district: 'Kurunegala', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 55000, max: 70000, desc: 'Experienced and trainee machine operators wanted. Free transport, meals, attendance bonus and EPF/ETF. Walk-in interviews every weekday.' },
  { c: 2, cat: 'logistics', title: 'Logistics Coordinator', district: 'Gampaha', city: 'Negombo', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 90000, max: 130000, desc: 'Coordinate inbound fabric and outbound shipments with freight forwarders, customs agents and the port of Colombo.' },
  { c: 3, cat: 'accounting-finance', title: 'Accounts Executive', district: 'Kandy', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 95000, max: 125000, desc: 'Prepare monthly accounts, reconciliations and tax workings. CA / CIMA part-qualified candidates with two years of experience are welcome to apply.' },
  { c: 3, cat: 'banking-insurance', title: 'Branch Manager - Jaffna', district: 'Jaffna', type: JobType.FULL_TIME, mode: WorkMode.ONSITE, min: 200000, max: 280000, featured: true, desc: 'Lead our Jaffna branch team, grow the lending portfolio and build relationships with local businesses. Tamil and English fluency required.' },
  { c: 3, cat: 'sales-marketing', title: 'Marketing Officer', district: 'Kandy', type: JobType.FULL_TIME, mode: WorkMode.HYBRID, min: 80000, max: 110000, desc: 'Plan digital and on-ground campaigns across the Central Province. Sinhala and English content writing skills are essential.' },
  { c: 3, cat: 'customer-service', title: 'Call Centre Agent (Sinhala / Tamil)', district: 'Colombo', type: JobType.PART_TIME, mode: WorkMode.ONSITE, min: 45000, max: 60000, desc: 'Help customers over phone and WhatsApp in Sinhala, Tamil and English. Flexible shifts, ideal for students and returning workers.' },
];

async function main() {
  await dataSource.initialize();
  await dataSource.runMigrations();
  const m = dataSource.manager;
  console.log('Seeding...');

  await m.upsert(Category, categories, ['slug']);
  const cats = Object.fromEntries((await m.find(Category)).map((c) => [c.slug, c.id]));
  const passwordHash = await bcrypt.hash('Password123', 10);

  const ensureUser = async (data: Partial<User>) =>
    (await m.findOneBy(User, { email: data.email! })) ?? m.save(User, { ...data, passwordHash });

  await ensureUser({ email: 'admin@demo.loonslab.com', name: 'Site Admin', role: Role.ADMIN });
  const seeker = await ensureUser({ email: 'seeker@demo.loonslab.com', name: 'Nimal Perera', role: Role.SEEKER, phone: '94771234567' });
  if (!(await m.existsBy(SeekerProfile, { userId: seeker.id }))) {
    await m.save(SeekerProfile, { userId: seeker.id, headline: 'Full stack developer', district: 'Colombo', skills: ['React', 'Node.js', 'PostgreSQL'], experience: 4 });
  }

  const companyIds: string[] = [];
  for (const [i, e] of employers.entries()) {
    const owner = await ensureUser({ email: `employer${i + 1}@demo.loonslab.com`, name: `HR - ${e.name}`, role: Role.EMPLOYER });
    const slug = e.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const company = (await m.findOneBy(Company, { ownerId: owner.id })) ?? (await m.save(Company, { ...e, slug, ownerId: owner.id, website: `https://${slug}.lk` }));
    companyIds.push(company.id);
  }

  if ((await m.count(Job)) === 0) {
    const day = 86_400_000;
    for (const [i, j] of jobs.entries()) {
      await m.save(Job, {
        title: j.title,
        description: `${j.desc}\n\nWhat we offer:\n- Competitive salary and annual bonus\n- EPF / ETF and medical insurance\n- Training and career growth`,
        requirements: '- Relevant qualification or experience\n- Good communication skills in English and Sinhala or Tamil\n- Team player with a positive attitude',
        companyId: companyIds[j.c],
        categoryId: cats[j.cat],
        district: j.district,
        city: j.city ?? null,
        type: j.type,
        workMode: j.mode,
        salaryMin: j.min ?? null,
        salaryMax: j.max ?? null,
        status: JobStatus.APPROVED,
        featured: !!j.featured,
        featuredUntil: j.featured ? new Date(Date.now() + 20 * day) : null,
        createdAt: new Date(Date.now() - i * 7 * 3_600_000),
        expiresAt: new Date(Date.now() + (30 - i) * day),
      });
    }
    await m.save(Job, {
      title: 'Quality Controller',
      description: 'Inspect finished garments against buyer specifications and maintain quality reports for each production batch.',
      companyId: companyIds[2], categoryId: cats['apparel-manufacturing'], district: 'Gampaha',
      type: JobType.FULL_TIME, workMode: WorkMode.ONSITE, salaryMin: 75000, salaryMax: 95000,
      status: JobStatus.PENDING, expiresAt: new Date(Date.now() + 30 * day),
    });
  }

  console.log('Done. Demo logins (password Password123): admin@demo.loonslab.com, seeker@demo.loonslab.com, employer1@demo.loonslab.com ... employer4@demo.loonslab.com');
  await dataSource.destroy();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
