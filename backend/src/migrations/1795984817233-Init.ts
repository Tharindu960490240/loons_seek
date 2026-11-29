import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1795984817233 implements MigrationInterface {
    name = 'Init1795984817233'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('SEEKER', 'EMPLOYER', 'ADMIN')`);
        await queryRunner.query(`CREATE TYPE "public"."users_language_enum" AS ENUM('EN', 'SI', 'TA')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "phone" character varying, "passwordHash" character varying NOT NULL, "name" character varying NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'SEEKER', "language" "public"."users_language_enum" NOT NULL DEFAULT 'EN', "isActive" boolean NOT NULL DEFAULT true, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_97672ac88f789774dd47f7c8be" ON "users" ("email") `);
        await queryRunner.query(`CREATE TABLE "seeker_profiles" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "headline" character varying, "summary" text, "district" character varying, "skills" text array NOT NULL DEFAULT '{}', "experience" integer, "cvUrl" character varying, "cvName" character varying, "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "REL_6e42387b0ad6b11de38844b67b" UNIQUE ("userId"), CONSTRAINT "PK_868cf8b566dce7fd31f1dcebb0f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_6e42387b0ad6b11de38844b67b" ON "seeker_profiles" ("userId") `);
        await queryRunner.query(`CREATE TABLE "companies" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ownerId" uuid NOT NULL, "name" character varying NOT NULL, "slug" character varying NOT NULL, "logoUrl" character varying, "website" character varying, "about" text, "industry" character varying, "district" character varying, "size" character varying, "verified" boolean NOT NULL DEFAULT false, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "REL_6dcdcbb7d72f64602307ec4ab3" UNIQUE ("ownerId"), CONSTRAINT "PK_d4bc3e82a314fa9e29f652c2c22" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_6dcdcbb7d72f64602307ec4ab3" ON "companies" ("ownerId") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_b28b07d25e4324eee577de5496" ON "companies" ("slug") `);
        await queryRunner.query(`CREATE TABLE "categories" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "slug" character varying NOT NULL, "nameEn" character varying NOT NULL, "nameSi" character varying NOT NULL, "nameTa" character varying NOT NULL, "icon" character varying, CONSTRAINT "PK_24dbc6126a28ff948da33e97d3b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_420d9f679d41281f282f5bc7d0" ON "categories" ("slug") `);
        await queryRunner.query(`CREATE TYPE "public"."jobs_type_enum" AS ENUM('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'TEMPORARY')`);
        await queryRunner.query(`CREATE TYPE "public"."jobs_workmode_enum" AS ENUM('ONSITE', 'HYBRID', 'REMOTE')`);
        await queryRunner.query(`CREATE TYPE "public"."jobs_status_enum" AS ENUM('PENDING', 'APPROVED', 'REJECTED', 'CLOSED')`);
        await queryRunner.query(`CREATE TABLE "jobs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL, "description" text NOT NULL, "requirements" text, "companyId" uuid NOT NULL, "categoryId" uuid NOT NULL, "district" character varying NOT NULL, "city" character varying, "type" "public"."jobs_type_enum" NOT NULL DEFAULT 'FULL_TIME', "workMode" "public"."jobs_workmode_enum" NOT NULL DEFAULT 'ONSITE', "salaryMin" integer, "salaryMax" integer, "showSalary" boolean NOT NULL DEFAULT true, "status" "public"."jobs_status_enum" NOT NULL DEFAULT 'PENDING', "rejectReason" character varying, "featured" boolean NOT NULL DEFAULT false, "featuredUntil" TIMESTAMP WITH TIME ZONE, "views" integer NOT NULL DEFAULT '0', "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_cf0a6c42b72fcc7f7c237def345" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_6ce4483dc65ed9d2e171269d80" ON "jobs" ("companyId") `);
        await queryRunner.query(`CREATE INDEX "IDX_73a44bd20f3520849aafd304f6" ON "jobs" ("categoryId") `);
        await queryRunner.query(`CREATE INDEX "IDX_8c7d6e64fba2cbcaa64e867501" ON "jobs" ("district") `);
        await queryRunner.query(`CREATE INDEX "IDX_6b7dcc36b6d7cd4a43ddd8d9b7" ON "jobs" ("status", "expiresAt") `);
        await queryRunner.query(`CREATE TYPE "public"."applications_status_enum" AS ENUM('SUBMITTED', 'VIEWED', 'SHORTLISTED', 'REJECTED', 'HIRED')`);
        await queryRunner.query(`CREATE TABLE "applications" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "jobId" uuid NOT NULL, "userId" uuid NOT NULL, "coverLetter" text, "cvUrl" character varying NOT NULL, "cvName" character varying, "status" "public"."applications_status_enum" NOT NULL DEFAULT 'SUBMITTED', "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_a2722f28b8d617c3696c8c125b8" UNIQUE ("jobId", "userId"), CONSTRAINT "PK_938c0a27255637bde919591888f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_f6ebb8bc5061068e4dd97df3c7" ON "applications" ("jobId") `);
        await queryRunner.query(`CREATE INDEX "IDX_90ad8bec24861de0180f638b9c" ON "applications" ("userId") `);
        await queryRunner.query(`CREATE TABLE "saved_jobs" ("userId" uuid NOT NULL, "jobId" uuid NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_967c8518b354a1d8173eec40801" PRIMARY KEY ("userId", "jobId"))`);
        await queryRunner.query(`CREATE TYPE "public"."job_alerts_channels_enum" AS ENUM('EMAIL', 'SMS', 'WHATSAPP')`);
        await queryRunner.query(`CREATE TYPE "public"."job_alerts_frequency_enum" AS ENUM('INSTANT', 'DAILY')`);
        await queryRunner.query(`CREATE TABLE "job_alerts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "userId" uuid NOT NULL, "keywords" character varying, "categoryId" uuid, "district" character varying, "channels" "public"."job_alerts_channels_enum" array NOT NULL DEFAULT '{EMAIL}', "frequency" "public"."job_alerts_frequency_enum" NOT NULL DEFAULT 'DAILY', "active" boolean NOT NULL DEFAULT true, "lastSentAt" TIMESTAMP WITH TIME ZONE, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_86de3f72f9720d708e6a2729a09" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_859419a2a5deb60a5568d145a5" ON "job_alerts" ("userId") `);
        await queryRunner.query(`CREATE TYPE "public"."payments_status_enum" AS ENUM('PENDING', 'PAID', 'FAILED', 'CANCELLED')`);
        await queryRunner.query(`CREATE TABLE "payments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "orderId" character varying NOT NULL, "jobId" uuid NOT NULL, "companyId" uuid NOT NULL, "amount" numeric(10,2) NOT NULL, "currency" character varying NOT NULL DEFAULT 'LKR', "days" integer NOT NULL, "status" "public"."payments_status_enum" NOT NULL DEFAULT 'PENDING', "payhereRef" character varying, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_197ab7af18c93fbb0c9b28b4a59" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_af929a5f2a400fdb6913b4967e" ON "payments" ("orderId") `);
        await queryRunner.query(`CREATE INDEX "IDX_79fa12c269730f9e1eb40b09d3" ON "payments" ("companyId") `);
        await queryRunner.query(`ALTER TABLE "seeker_profiles" ADD CONSTRAINT "FK_6e42387b0ad6b11de38844b67b4" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "companies" ADD CONSTRAINT "FK_6dcdcbb7d72f64602307ec4ab39" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "jobs" ADD CONSTRAINT "FK_6ce4483dc65ed9d2e171269d801" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "jobs" ADD CONSTRAINT "FK_73a44bd20f3520849aafd304f69" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "applications" ADD CONSTRAINT "FK_f6ebb8bc5061068e4dd97df3c77" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "applications" ADD CONSTRAINT "FK_90ad8bec24861de0180f638b9cc" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "saved_jobs" ADD CONSTRAINT "FK_07d13bb446cd7fc577209d65265" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "saved_jobs" ADD CONSTRAINT "FK_d881f4ad49b0839b3f14b67e6d7" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "job_alerts" ADD CONSTRAINT "FK_859419a2a5deb60a5568d145a58" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "job_alerts" ADD CONSTRAINT "FK_2f3dfc5bb17e2c904f0faff8c8a" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_66de1c08544f6aa0f385751420a" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "payments" ADD CONSTRAINT "FK_79fa12c269730f9e1eb40b09d3b" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_79fa12c269730f9e1eb40b09d3b"`);
        await queryRunner.query(`ALTER TABLE "payments" DROP CONSTRAINT "FK_66de1c08544f6aa0f385751420a"`);
        await queryRunner.query(`ALTER TABLE "job_alerts" DROP CONSTRAINT "FK_2f3dfc5bb17e2c904f0faff8c8a"`);
        await queryRunner.query(`ALTER TABLE "job_alerts" DROP CONSTRAINT "FK_859419a2a5deb60a5568d145a58"`);
        await queryRunner.query(`ALTER TABLE "saved_jobs" DROP CONSTRAINT "FK_d881f4ad49b0839b3f14b67e6d7"`);
        await queryRunner.query(`ALTER TABLE "saved_jobs" DROP CONSTRAINT "FK_07d13bb446cd7fc577209d65265"`);
        await queryRunner.query(`ALTER TABLE "applications" DROP CONSTRAINT "FK_90ad8bec24861de0180f638b9cc"`);
        await queryRunner.query(`ALTER TABLE "applications" DROP CONSTRAINT "FK_f6ebb8bc5061068e4dd97df3c77"`);
        await queryRunner.query(`ALTER TABLE "jobs" DROP CONSTRAINT "FK_73a44bd20f3520849aafd304f69"`);
        await queryRunner.query(`ALTER TABLE "jobs" DROP CONSTRAINT "FK_6ce4483dc65ed9d2e171269d801"`);
        await queryRunner.query(`ALTER TABLE "companies" DROP CONSTRAINT "FK_6dcdcbb7d72f64602307ec4ab39"`);
        await queryRunner.query(`ALTER TABLE "seeker_profiles" DROP CONSTRAINT "FK_6e42387b0ad6b11de38844b67b4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_79fa12c269730f9e1eb40b09d3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_af929a5f2a400fdb6913b4967e"`);
        await queryRunner.query(`DROP TABLE "payments"`);
        await queryRunner.query(`DROP TYPE "public"."payments_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_859419a2a5deb60a5568d145a5"`);
        await queryRunner.query(`DROP TABLE "job_alerts"`);
        await queryRunner.query(`DROP TYPE "public"."job_alerts_frequency_enum"`);
        await queryRunner.query(`DROP TYPE "public"."job_alerts_channels_enum"`);
        await queryRunner.query(`DROP TABLE "saved_jobs"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_90ad8bec24861de0180f638b9c"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f6ebb8bc5061068e4dd97df3c7"`);
        await queryRunner.query(`DROP TABLE "applications"`);
        await queryRunner.query(`DROP TYPE "public"."applications_status_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6b7dcc36b6d7cd4a43ddd8d9b7"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8c7d6e64fba2cbcaa64e867501"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_73a44bd20f3520849aafd304f6"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6ce4483dc65ed9d2e171269d80"`);
        await queryRunner.query(`DROP TABLE "jobs"`);
        await queryRunner.query(`DROP TYPE "public"."jobs_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."jobs_workmode_enum"`);
        await queryRunner.query(`DROP TYPE "public"."jobs_type_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_420d9f679d41281f282f5bc7d0"`);
        await queryRunner.query(`DROP TABLE "categories"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b28b07d25e4324eee577de5496"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6dcdcbb7d72f64602307ec4ab3"`);
        await queryRunner.query(`DROP TABLE "companies"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6e42387b0ad6b11de38844b67b"`);
        await queryRunner.query(`DROP TABLE "seeker_profiles"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_97672ac88f789774dd47f7c8be"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_language_enum"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
    }

}
