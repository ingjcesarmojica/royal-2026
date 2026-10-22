import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1792611119800 implements MigrationInterface {
    name = 'InitialSchema1792611119800'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "customer_statuses" ("id" SERIAL NOT NULL, "name" character varying NOT NULL, "order" integer NOT NULL DEFAULT '0', "color" character varying NOT NULL DEFAULT '#3b82f6', CONSTRAINT "PK_1c848520016ba8315c8f7ca5662" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."interactions_type_enum" AS ENUM('nota', 'llamada', 'whatsapp', 'email', 'visita', 'alarma', 'recordatorio', 'cambio_estado')`);
        await queryRunner.query(`CREATE TABLE "interactions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "customer_id" uuid NOT NULL, "user_id" uuid NOT NULL, "type" "public"."interactions_type_enum" NOT NULL, "content" text, "scheduled_at" TIMESTAMP, "reminder_at" TIMESTAMP, "completed" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_911b7416a6671b4148b18c18ecb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."message_templates_channel_enum" AS ENUM('whatsapp', 'email')`);
        await queryRunner.query(`CREATE TABLE "message_templates" ("id" SERIAL NOT NULL, "channel" "public"."message_templates_channel_enum" NOT NULL, "name" character varying NOT NULL, "subject" character varying, "body" text NOT NULL, "variables" jsonb, CONSTRAINT "PK_9ac2bd9635be662d183f314947d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."messages_channel_enum" AS ENUM('whatsapp', 'email')`);
        await queryRunner.query(`CREATE TYPE "public"."messages_direction_enum" AS ENUM('out', 'in')`);
        await queryRunner.query(`CREATE TYPE "public"."messages_status_enum" AS ENUM('pendiente', 'enviado', 'entregado', 'leido', 'fallido')`);
        await queryRunner.query(`CREATE TABLE "messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "customer_id" uuid NOT NULL, "channel" "public"."messages_channel_enum" NOT NULL, "direction" "public"."messages_direction_enum" NOT NULL, "template_id" integer, "status" "public"."messages_status_enum" NOT NULL DEFAULT 'pendiente', "payload" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."customers_source_enum" AS ENUM('csv_import', 'manual', 'web_form')`);
        await queryRunner.query(`CREATE TABLE "customers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "full_name" character varying NOT NULL, "company" character varying, "email" character varying, "phone" character varying, "address" character varying, "source" "public"."customers_source_enum" NOT NULL DEFAULT 'manual', "status_id" integer, "owner_id" uuid, "notes" text, "customFields" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_133ec679a801fab5e070f73d3ea" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."import_jobs_status_enum" AS ENUM('procesando', 'completado', 'error')`);
        await queryRunner.query(`CREATE TABLE "import_jobs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "file_name" character varying NOT NULL, "status" "public"."import_jobs_status_enum" NOT NULL DEFAULT 'procesando', "total_rows" integer NOT NULL DEFAULT '0', "success_rows" integer NOT NULL DEFAULT '0', "error_rows" integer NOT NULL DEFAULT '0', "error_log" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_4d206c602f173f98e4bb85819a3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "audit_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "action" character varying NOT NULL, "entity" character varying NOT NULL, "entity_id" character varying, "oldValues" jsonb, "newValues" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_1bb179d048bbc581caa3b013439" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'manager', 'vendedor', 'soporte', 'lectura')`);
        await queryRunner.query(`CREATE TYPE "public"."users_authprovider_enum" AS ENUM('google', 'microsoft', 'password')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "full_name" character varying NOT NULL, "email" character varying NOT NULL, "password" character varying, "role" "public"."users_role_enum" NOT NULL DEFAULT 'vendedor', "authProvider" "public"."users_authprovider_enum" NOT NULL DEFAULT 'password', "auth_provider_id" character varying, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "company_settings" ("id" SERIAL NOT NULL, "company_name" character varying NOT NULL DEFAULT 'Royal CRM', "logo_url" character varying, "whatsapp_config" jsonb, "email_config" jsonb, "timezone" character varying NOT NULL DEFAULT 'America/Bogota', "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_036b4634217db79c17305442dbe" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."products_category_enum" AS ENUM('ruleta', 'terminal', 'gabinete')`);
        await queryRunner.query(`CREATE TABLE "products" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "model" character varying NOT NULL, "description" text, "category" "public"."products_category_enum" NOT NULL DEFAULT 'ruleta', "positions" integer, "diameterCm" numeric(10,2), "base_price" numeric(15,2) NOT NULL, "image_url" character varying, "features" jsonb, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_fe52498d76ba7545ad5b2553c02" UNIQUE ("model"), CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "quote_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "quote_id" uuid NOT NULL, "product_id" uuid NOT NULL, "quantity" integer NOT NULL DEFAULT '1', "unit_price" numeric(15,2) NOT NULL, "discount_percent" numeric(5,2) NOT NULL DEFAULT '0', "subtotal" numeric(15,2) NOT NULL DEFAULT '0', CONSTRAINT "PK_135ad3f02b5abcf65fb5cb20ad2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."quotes_status_enum" AS ENUM('borrador', 'enviada', 'aprobada', 'rechazada', 'vencida')`);
        await queryRunner.query(`CREATE TABLE "quotes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "customer_id" uuid NOT NULL, "user_id" uuid NOT NULL, "title" character varying NOT NULL, "status" "public"."quotes_status_enum" NOT NULL DEFAULT 'borrador', "validity_days" integer NOT NULL DEFAULT '30', "delivery_time" character varying, "notes" text, "discount_percent" numeric(5,2) NOT NULL DEFAULT '0', "subtotal" numeric(15,2) NOT NULL DEFAULT '0', "total" numeric(15,2) NOT NULL DEFAULT '0', "header_config" jsonb, "banner_config" jsonb, "footer_config" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_99a0e8bcbcd8719d3a41f23c263" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "interactions" ADD CONSTRAINT "FK_7809a297b996d7a0baeeb5c5b0c" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "interactions" ADD CONSTRAINT "FK_59962fa0fe4a491273c402e93fa" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "messages" ADD CONSTRAINT "FK_9329a2ad0afbd9eb3e297628a92" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "messages" ADD CONSTRAINT "FK_f7b87b9df16052b1b08eae2423b" FOREIGN KEY ("template_id") REFERENCES "message_templates"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "customers" ADD CONSTRAINT "FK_790797178a0a9643de8bbbc9605" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "customers" ADD CONSTRAINT "FK_9d666fe1125d410ff9d110e2d2e" FOREIGN KEY ("status_id") REFERENCES "customer_statuses"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "import_jobs" ADD CONSTRAINT "FK_7d4484f0b66fc419287f6ca5452" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "audit_logs" ADD CONSTRAINT "FK_bd2726fd31b35443f2245b93ba0" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quote_items" ADD CONSTRAINT "FK_c11d594b8cf436caaee20122fd8" FOREIGN KEY ("quote_id") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quote_items" ADD CONSTRAINT "FK_d7d549103d96596ae10c47dca40" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quotes" ADD CONSTRAINT "FK_a11bdb4a739328d1009c0b47e83" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "quotes" ADD CONSTRAINT "FK_adc561cc8195c80ec2eee9cee47" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "quotes" DROP CONSTRAINT "FK_adc561cc8195c80ec2eee9cee47"`);
        await queryRunner.query(`ALTER TABLE "quotes" DROP CONSTRAINT "FK_a11bdb4a739328d1009c0b47e83"`);
        await queryRunner.query(`ALTER TABLE "quote_items" DROP CONSTRAINT "FK_d7d549103d96596ae10c47dca40"`);
        await queryRunner.query(`ALTER TABLE "quote_items" DROP CONSTRAINT "FK_c11d594b8cf436caaee20122fd8"`);
        await queryRunner.query(`ALTER TABLE "audit_logs" DROP CONSTRAINT "FK_bd2726fd31b35443f2245b93ba0"`);
        await queryRunner.query(`ALTER TABLE "import_jobs" DROP CONSTRAINT "FK_7d4484f0b66fc419287f6ca5452"`);
        await queryRunner.query(`ALTER TABLE "customers" DROP CONSTRAINT "FK_9d666fe1125d410ff9d110e2d2e"`);
        await queryRunner.query(`ALTER TABLE "customers" DROP CONSTRAINT "FK_790797178a0a9643de8bbbc9605"`);
        await queryRunner.query(`ALTER TABLE "messages" DROP CONSTRAINT "FK_f7b87b9df16052b1b08eae2423b"`);
        await queryRunner.query(`ALTER TABLE "messages" DROP CONSTRAINT "FK_9329a2ad0afbd9eb3e297628a92"`);
        await queryRunner.query(`ALTER TABLE "interactions" DROP CONSTRAINT "FK_59962fa0fe4a491273c402e93fa"`);
        await queryRunner.query(`ALTER TABLE "interactions" DROP CONSTRAINT "FK_7809a297b996d7a0baeeb5c5b0c"`);
        await queryRunner.query(`DROP TABLE "quotes"`);
        await queryRunner.query(`DROP TYPE "public"."quotes_status_enum"`);
        await queryRunner.query(`DROP TABLE "quote_items"`);
        await queryRunner.query(`DROP TABLE "products"`);
        await queryRunner.query(`DROP TYPE "public"."products_category_enum"`);
        await queryRunner.query(`DROP TABLE "company_settings"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_authprovider_enum"`);
        await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
        await queryRunner.query(`DROP TABLE "audit_logs"`);
        await queryRunner.query(`DROP TABLE "import_jobs"`);
        await queryRunner.query(`DROP TYPE "public"."import_jobs_status_enum"`);
        await queryRunner.query(`DROP TABLE "customers"`);
        await queryRunner.query(`DROP TYPE "public"."customers_source_enum"`);
        await queryRunner.query(`DROP TABLE "messages"`);
        await queryRunner.query(`DROP TYPE "public"."messages_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."messages_direction_enum"`);
        await queryRunner.query(`DROP TYPE "public"."messages_channel_enum"`);
        await queryRunner.query(`DROP TABLE "message_templates"`);
        await queryRunner.query(`DROP TYPE "public"."message_templates_channel_enum"`);
        await queryRunner.query(`DROP TABLE "interactions"`);
        await queryRunner.query(`DROP TYPE "public"."interactions_type_enum"`);
        await queryRunner.query(`DROP TABLE "customer_statuses"`);
    }

}
