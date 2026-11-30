CREATE TYPE "public"."finance_account_type" AS ENUM('CASH', 'BANK', 'EWALLET');--> statement-breakpoint
CREATE TYPE "public"."finance_period_status" AS ENUM('OPEN', 'CLOSED');--> statement-breakpoint
CREATE TYPE "public"."finance_transaction_status" AS ENUM('DRAFT', 'RECORDED', 'VERIFIED', 'VOIDED');--> statement-breakpoint
CREATE TYPE "public"."finance_transaction_type" AS ENUM('INCOME', 'EXPENSE', 'TRANSFER');--> statement-breakpoint
ALTER TYPE "public"."report_type" ADD VALUE 'FINANCIAL';--> statement-breakpoint
CREATE TABLE "finance_accounts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"organization_id" uuid NOT NULL,
	"service_unit_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"account_type" "finance_account_type" NOT NULL,
	"account_number_masked" text,
	"opening_balance" bigint DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"archived_by" uuid,
	CONSTRAINT "finance_accounts_opening_balance_nonneg" CHECK ("finance_accounts"."opening_balance" >= 0)
);
--> statement-breakpoint
CREATE TABLE "finance_categories" (
	"id" uuid PRIMARY KEY NOT NULL,
	"organization_id" uuid NOT NULL,
	"service_unit_id" uuid NOT NULL,
	"code" text NOT NULL,
	"name" text NOT NULL,
	"transaction_type" "finance_transaction_type" NOT NULL,
	"description" text,
	"public_label" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"archived_by" uuid
);
--> statement-breakpoint
CREATE TABLE "finance_periods" (
	"id" uuid PRIMARY KEY NOT NULL,
	"organization_id" uuid NOT NULL,
	"service_unit_id" uuid NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"status" "finance_period_status" DEFAULT 'OPEN' NOT NULL,
	"total_income" bigint DEFAULT 0 NOT NULL,
	"total_expense" bigint DEFAULT 0 NOT NULL,
	"closing_balance" bigint DEFAULT 0 NOT NULL,
	"snapshot" jsonb,
	"closed_by" uuid,
	"closed_at" timestamp with time zone,
	"report_id" uuid,
	"publication_id" uuid,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"archived_by" uuid,
	CONSTRAINT "finance_periods_date_range_valid" CHECK ("finance_periods"."period_end" >= "finance_periods"."period_start")
);
--> statement-breakpoint
CREATE TABLE "finance_transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"organization_id" uuid NOT NULL,
	"service_unit_id" uuid NOT NULL,
	"program_id" uuid,
	"period_id" uuid,
	"transaction_number" text NOT NULL,
	"transaction_type" "finance_transaction_type" NOT NULL,
	"status" "finance_transaction_status" DEFAULT 'RECORDED' NOT NULL,
	"transaction_date" date NOT NULL,
	"amount" bigint NOT NULL,
	"account_id" uuid NOT NULL,
	"destination_account_id" uuid,
	"category_id" uuid,
	"counterparty_name" text,
	"counterparty_anonymous" boolean DEFAULT true NOT NULL,
	"description" text NOT NULL,
	"classification" "data_classification" DEFAULT 'INTERNAL' NOT NULL,
	"receipt_media_id" uuid,
	"verified_by" uuid,
	"verified_at" timestamp with time zone,
	"voided_by" uuid,
	"voided_at" timestamp with time zone,
	"void_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"archived_by" uuid,
	CONSTRAINT "finance_transactions_amount_positive" CHECK ("finance_transactions"."amount" > 0),
	CONSTRAINT "finance_transactions_transfer_accounts_valid" CHECK (("finance_transactions"."transaction_type" <> 'TRANSFER' AND "finance_transactions"."destination_account_id" IS NULL) OR ("finance_transactions"."transaction_type" = 'TRANSFER' AND "finance_transactions"."destination_account_id" IS NOT NULL AND "finance_transactions"."destination_account_id" <> "finance_transactions"."account_id"))
);
--> statement-breakpoint
CREATE TABLE "finance_share_links" (
	"id" uuid PRIMARY KEY NOT NULL,
	"organization_id" uuid NOT NULL,
	"service_unit_id" uuid NOT NULL,
	"period_id" uuid NOT NULL,
	"program_id" uuid,
	"title" text NOT NULL,
	"recipient_label" text,
	"token_hash" text NOT NULL,
	"classification" "data_classification" DEFAULT 'STAKEHOLDER' NOT NULL,
	"expires_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"revoked_by" uuid,
	"access_count" integer DEFAULT 0 NOT NULL,
	"last_accessed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"archived_at" timestamp with time zone,
	"archived_by" uuid
);
--> statement-breakpoint
ALTER TABLE "finance_accounts" ADD CONSTRAINT "finance_accounts_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_accounts" ADD CONSTRAINT "finance_accounts_service_unit_id_service_units_id_fk" FOREIGN KEY ("service_unit_id") REFERENCES "public"."service_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_categories" ADD CONSTRAINT "finance_categories_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_categories" ADD CONSTRAINT "finance_categories_service_unit_id_service_units_id_fk" FOREIGN KEY ("service_unit_id") REFERENCES "public"."service_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_periods" ADD CONSTRAINT "finance_periods_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_periods" ADD CONSTRAINT "finance_periods_service_unit_id_service_units_id_fk" FOREIGN KEY ("service_unit_id") REFERENCES "public"."service_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_periods" ADD CONSTRAINT "finance_periods_closed_by_users_id_fk" FOREIGN KEY ("closed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_periods" ADD CONSTRAINT "finance_periods_report_id_reports_id_fk" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_periods" ADD CONSTRAINT "finance_periods_publication_id_publications_id_fk" FOREIGN KEY ("publication_id") REFERENCES "public"."publications"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_service_unit_id_service_units_id_fk" FOREIGN KEY ("service_unit_id") REFERENCES "public"."service_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_period_id_finance_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."finance_periods"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_account_id_finance_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_destination_account_id_finance_accounts_id_fk" FOREIGN KEY ("destination_account_id") REFERENCES "public"."finance_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_category_id_finance_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."finance_categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_receipt_media_id_media_assets_id_fk" FOREIGN KEY ("receipt_media_id") REFERENCES "public"."media_assets"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_verified_by_users_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_transactions" ADD CONSTRAINT "finance_transactions_voided_by_users_id_fk" FOREIGN KEY ("voided_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_share_links" ADD CONSTRAINT "finance_share_links_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_share_links" ADD CONSTRAINT "finance_share_links_service_unit_id_service_units_id_fk" FOREIGN KEY ("service_unit_id") REFERENCES "public"."service_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_share_links" ADD CONSTRAINT "finance_share_links_period_id_finance_periods_id_fk" FOREIGN KEY ("period_id") REFERENCES "public"."finance_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_share_links" ADD CONSTRAINT "finance_share_links_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "finance_share_links" ADD CONSTRAINT "finance_share_links_revoked_by_users_id_fk" FOREIGN KEY ("revoked_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "finance_accounts_unit_code_uidx" ON "finance_accounts" USING btree ("service_unit_id","code");--> statement-breakpoint
CREATE INDEX "finance_accounts_unit_active_idx" ON "finance_accounts" USING btree ("service_unit_id","active");--> statement-breakpoint
CREATE UNIQUE INDEX "finance_categories_unit_code_uidx" ON "finance_categories" USING btree ("service_unit_id","code");--> statement-breakpoint
CREATE INDEX "finance_categories_unit_type_idx" ON "finance_categories" USING btree ("service_unit_id","transaction_type");--> statement-breakpoint
CREATE UNIQUE INDEX "finance_periods_unit_code_uidx" ON "finance_periods" USING btree ("service_unit_id","code");--> statement-breakpoint
CREATE INDEX "finance_periods_unit_status_idx" ON "finance_periods" USING btree ("service_unit_id","status");--> statement-breakpoint
CREATE INDEX "finance_periods_dates_idx" ON "finance_periods" USING btree ("period_start","period_end");--> statement-breakpoint
CREATE INDEX "finance_transactions_unit_date_idx" ON "finance_transactions" USING btree ("service_unit_id","transaction_date");--> statement-breakpoint
CREATE INDEX "finance_transactions_account_idx" ON "finance_transactions" USING btree ("account_id");--> statement-breakpoint
CREATE INDEX "finance_transactions_dest_account_idx" ON "finance_transactions" USING btree ("destination_account_id");--> statement-breakpoint
CREATE INDEX "finance_transactions_period_idx" ON "finance_transactions" USING btree ("period_id");--> statement-breakpoint
CREATE INDEX "finance_transactions_status_idx" ON "finance_transactions" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "finance_share_links_token_hash_uidx" ON "finance_share_links" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "finance_share_links_unit_period_idx" ON "finance_share_links" USING btree ("service_unit_id","period_id");--> statement-breakpoint
SELECT public.pmki_harden_tables();
