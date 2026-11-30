ALTER TABLE "users" ADD COLUMN "phone" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "affiliation" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "expertise" text;
--> statement-breakpoint
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
CROSS JOIN "permissions" p
WHERE r."code" = 'UNIT_COORDINATOR'
  AND p."code" IN ('teacher.create', 'teacher.update')
ON CONFLICT DO NOTHING;--> statement-breakpoint
SELECT public.pmki_harden_tables();
