import { MigrationInterface, QueryRunner } from "typeorm";

export class CompanyInvites1796077143486 implements MigrationInterface {
    name = 'CompanyInvites1796077143486'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."company_invites_language_enum" AS ENUM('EN', 'SI', 'TA')`);
        await queryRunner.query(`CREATE TYPE "public"."company_invites_status_enum" AS ENUM('PENDING', 'ACCEPTED', 'REVOKED')`);
        await queryRunner.query(`CREATE TABLE "company_invites" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "companyName" character varying(120) NOT NULL, "contactName" character varying(80), "email" character varying NOT NULL, "language" "public"."company_invites_language_enum" NOT NULL DEFAULT 'EN', "note" character varying(500), "autoVerify" boolean NOT NULL DEFAULT false, "tokenHash" character varying NOT NULL, "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL, "status" "public"."company_invites_status_enum" NOT NULL DEFAULT 'PENDING', "invitedById" uuid, "acceptedUserId" uuid, "acceptedAt" TIMESTAMP WITH TIME ZONE, "sendCount" integer NOT NULL DEFAULT '1', "lastSentAt" TIMESTAMP WITH TIME ZONE NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_8a1b2e7559f337d1f32401d3c99" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_53e5359ffde074903619dde466" ON "company_invites" ("email") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_8d9caed3b91b30dc5ac446e9e2" ON "company_invites" ("tokenHash") `);
        await queryRunner.query(`CREATE INDEX "IDX_f2e9b310bd1fdf70d6a88166b2" ON "company_invites" ("status") `);
        await queryRunner.query(`ALTER TABLE "company_invites" ADD CONSTRAINT "FK_6f8d2f5a7aafa8dbedfda84bea1" FOREIGN KEY ("invitedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "company_invites" DROP CONSTRAINT "FK_6f8d2f5a7aafa8dbedfda84bea1"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_f2e9b310bd1fdf70d6a88166b2"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_8d9caed3b91b30dc5ac446e9e2"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_53e5359ffde074903619dde466"`);
        await queryRunner.query(`DROP TABLE "company_invites"`);
        await queryRunner.query(`DROP TYPE "public"."company_invites_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."company_invites_language_enum"`);
    }

}
