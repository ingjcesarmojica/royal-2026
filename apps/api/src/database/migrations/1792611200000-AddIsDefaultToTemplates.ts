import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIsDefaultToTemplates1792611200000 implements MigrationInterface {
    name = 'AddIsDefaultToTemplates1792611200000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "message_templates" ADD "is_default" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "message_templates" DROP COLUMN "is_default"`);
    }
}