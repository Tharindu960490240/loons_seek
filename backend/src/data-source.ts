import 'reflect-metadata';
import { config } from 'dotenv';
import { DataSource, DataSourceOptions } from 'typeorm';
import { ENTITIES } from './entities';
import { Init1795984817233 } from './migrations/1795984817233-Init';
import { SearchIndexes1795984900000 } from './migrations/1795984900000-SearchIndexes';
import { DatesAndInterviews1795986249970 } from './migrations/1795986249970-DatesAndInterviews';
import { PasswordReset1795986857921 } from './migrations/1795986857921-PasswordReset';
import { TermsConsent1795997491404 } from './migrations/1795997491404-TermsConsent';
import { CompanyInvites1796077143486 } from './migrations/1796077143486-CompanyInvites';
import { JobReviewedAt1796000269299 } from './migrations/1796000269299-JobReviewedAt';

/** Listed explicitly (not a folder glob) so bundlers such as Vercel's include them. Add new migrations here. */
export const MIGRATIONS = [Init1795984817233, SearchIndexes1795984900000, DatesAndInterviews1795986249970, PasswordReset1795986857921, TermsConsent1795997491404, JobReviewedAt1796000269299, CompanyInvites1796077143486];

config();

export const dataSourceOptions: DataSourceOptions = {
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: ENTITIES,
  migrations: MIGRATIONS,
  synchronize: false,
  logging: false,
  // Serverless functions each hold their own pool, so keep it small (use Neon's *pooled* URL)
  extra: { max: process.env.VERCEL ? 2 : 10, connectionTimeoutMillis: 10_000 },
};

/** Used by the TypeORM CLI: npm run migration:generate / migration:run */
export default new DataSource(dataSourceOptions);
