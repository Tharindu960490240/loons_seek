import { MigrationInterface, QueryRunner } from 'typeorm';

/** Trigram indexes make the ILIKE keyword search fast (works for Sinhala and Tamil too). */
export class SearchIndexes1795984900000 implements MigrationInterface {
  name = 'SearchIndexes1795984900000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
    await q.query(`CREATE INDEX IF NOT EXISTS "IDX_jobs_title_trgm" ON "jobs" USING gin ("title" gin_trgm_ops)`);
    await q.query(`CREATE INDEX IF NOT EXISTS "IDX_jobs_description_trgm" ON "jobs" USING gin ("description" gin_trgm_ops)`);
    await q.query(`CREATE INDEX IF NOT EXISTS "IDX_companies_name_trgm" ON "companies" USING gin ("name" gin_trgm_ops)`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP INDEX IF EXISTS "IDX_companies_name_trgm"`);
    await q.query(`DROP INDEX IF EXISTS "IDX_jobs_description_trgm"`);
    await q.query(`DROP INDEX IF EXISTS "IDX_jobs_title_trgm"`);
  }
}
