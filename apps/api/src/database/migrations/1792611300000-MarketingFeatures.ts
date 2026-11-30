import { MigrationInterface, QueryRunner } from "typeorm";

export class MarketingFeatures1792611300000 implements MigrationInterface {
    name = 'MarketingFeatures1792611300000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Tags
        await queryRunner.query(`CREATE TABLE "tags" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "color" character varying NOT NULL DEFAULT '#3b82f6', "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_tags_name" UNIQUE ("name"), CONSTRAINT "PK_tags" PRIMARY KEY ("id"))`);
        // Customer <-> Tag
        await queryRunner.query(`CREATE TABLE "customer_tags" ("customer_id" uuid NOT NULL, "tag_id" uuid NOT NULL, CONSTRAINT "PK_customer_tags" PRIMARY KEY ("customer_id", "tag_id"))`);
        await queryRunner.query(`ALTER TABLE "customer_tags" ADD CONSTRAINT "FK_ct_customer" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "customer_tags" ADD CONSTRAINT "FK_ct_tag" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        // Segments (listas dinámicas por reglas)
        await queryRunner.query(`CREATE TABLE "segments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "rules" jsonb NOT NULL DEFAULT '{}', "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_segments" PRIMARY KEY ("id"))`);
        // Campaigns masivas
        await queryRunner.query(`CREATE TABLE "campaigns" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "subject" character varying, "body_html" text NOT NULL, "status" character varying NOT NULL DEFAULT 'borrador', "segment_id" uuid, "tag_ids" jsonb, "template_id" integer, "stats" jsonb NOT NULL DEFAULT '{}', "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_campaigns" PRIMARY KEY ("id"))`);
        // Consentimiento / baja en customers
        await queryRunner.query(`ALTER TABLE "customers" ADD "unsubscribed" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "customers" ADD "unsubscribe_token" character varying`);
        await queryRunner.query(`ALTER TABLE "customers" ADD "consent_at" TIMESTAMP`);
        // Tracking de email en messages
        await queryRunner.query(`ALTER TABLE "messages" ADD "opened_at" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "messages" ADD "clicks" integer NOT NULL DEFAULT 0`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "clicks"`);
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "opened_at"`);
        await queryRunner.query(`ALTER TABLE "customers" DROP COLUMN "consent_at"`);
        await queryRunner.query(`ALTER TABLE "customers" DROP COLUMN "unsubscribe_token"`);
        await queryRunner.query(`ALTER TABLE "customers" DROP COLUMN "unsubscribed"`);
        await queryRunner.query(`DROP TABLE "campaigns"`);
        await queryRunner.query(`DROP TABLE "segments"`);
        await queryRunner.query(`DROP TABLE "customer_tags"`);
        await queryRunner.query(`DROP TABLE "tags"`);
    }
}