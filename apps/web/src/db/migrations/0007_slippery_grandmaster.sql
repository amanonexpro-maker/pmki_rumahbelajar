CREATE TYPE "public"."staff_attendance_status" AS ENUM('PRESENT', 'PERMITTED');--> statement-breakpoint
CREATE TYPE "public"."staff_attendance_verification" AS ENUM('GPS', 'MANUAL', 'EXEMPT_PERMITTED');--> statement-breakpoint
CREATE TABLE "staff_attendance_records" (
	"id" uuid PRIMARY KEY NOT NULL,
	"organization_id" uuid NOT NULL,
	"service_unit_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"attendance_date" date NOT NULL,
	"status" "staff_attendance_status" NOT NULL,
	"note" text,
	"verification_method" "staff_attendance_verification" DEFAULT 'GPS' NOT NULL,
	"distance_meters" integer,
	"checked_in_at" timestamp with time zone DEFAULT now() NOT NULL,
	"recorded_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
ALTER TABLE "service_units" ADD COLUMN "latitude" double precision;--> statement-breakpoint
ALTER TABLE "service_units" ADD COLUMN "longitude" double precision;--> statement-breakpoint
ALTER TABLE "service_units" ADD COLUMN "checkin_radius_meters" integer DEFAULT 200 NOT NULL;--> statement-breakpoint
ALTER TABLE "staff_attendance_records" ADD CONSTRAINT "staff_attendance_records_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_attendance_records" ADD CONSTRAINT "staff_attendance_records_service_unit_id_service_units_id_fk" FOREIGN KEY ("service_unit_id") REFERENCES "public"."service_units"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_attendance_records" ADD CONSTRAINT "staff_attendance_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_attendance_records" ADD CONSTRAINT "staff_attendance_records_recorded_by_users_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "staff_attendance_unit_user_date_uidx" ON "staff_attendance_records" USING btree ("service_unit_id","user_id","attendance_date");--> statement-breakpoint
CREATE INDEX "staff_attendance_unit_date_idx" ON "staff_attendance_records" USING btree ("service_unit_id","attendance_date");--> statement-breakpoint
CREATE INDEX "staff_attendance_user_idx" ON "staff_attendance_records" USING btree ("user_id");
--> statement-breakpoint
UPDATE "service_units"
SET "latitude" = -7.839429,
    "longitude" = 112.7008636,
    "checkin_radius_meters" = 200
WHERE "code" = 'RB_GRIYA_ASIH_LAWANG'
  AND "latitude" IS NULL;--> statement-breakpoint
SELECT public.pmki_harden_tables();
