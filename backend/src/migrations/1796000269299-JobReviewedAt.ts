import { MigrationInterface, QueryRunner } from "typeorm";

export class JobReviewedAt1796000269299 implements MigrationInterface {
    name = 'JobReviewedAt1796000269299'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "jobs" ADD "reviewedAt" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "jobs" DROP COLUMN "reviewedAt"`);
    }

}
