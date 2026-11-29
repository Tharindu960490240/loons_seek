import { MigrationInterface, QueryRunner } from "typeorm";

export class DatesAndInterviews1795986249970 implements MigrationInterface {
    name = 'DatesAndInterviews1795986249970'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_companies_name_trgm"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_jobs_title_trgm"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_jobs_description_trgm"`);
        await queryRunner.query(`ALTER TABLE "seeker_profiles" ADD "availableFrom" date`);
        await queryRunner.query(`ALTER TABLE "applications" ADD "interviewAt" TIMESTAMP WITH TIME ZONE`);
        await queryRunner.query(`ALTER TABLE "applications" ADD "interviewLocation" character varying`);
        await queryRunner.query(`ALTER TABLE "applications" ADD "interviewNote" text`);
        await queryRunner.query(`ALTER TABLE "job_alerts" ADD "digestTime" character varying(5) NOT NULL DEFAULT '08:00'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "job_alerts" DROP COLUMN "digestTime"`);
        await queryRunner.query(`ALTER TABLE "applications" DROP COLUMN "interviewNote"`);
        await queryRunner.query(`ALTER TABLE "applications" DROP COLUMN "interviewLocation"`);
        await queryRunner.query(`ALTER TABLE "applications" DROP COLUMN "interviewAt"`);
        await queryRunner.query(`ALTER TABLE "seeker_profiles" DROP COLUMN "availableFrom"`);
        await queryRunner.query(`CREATE INDEX "IDX_jobs_description_trgm" ON "jobs" ("description") `);
        await queryRunner.query(`CREATE INDEX "IDX_jobs_title_trgm" ON "jobs" ("title") `);
        await queryRunner.query(`CREATE INDEX "IDX_companies_name_trgm" ON "companies" ("name") `);
    }

}
