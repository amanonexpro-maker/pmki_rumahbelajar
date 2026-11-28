CREATE TYPE "public"."media_public_scope" AS ENUM('INTERNAL', 'PUBLICATION_ONLY', 'GALLERY_AND_PUBLICATION');--> statement-breakpoint
CREATE TABLE "publication_media" (
	"id" uuid PRIMARY KEY NOT NULL,
	"publication_id" uuid NOT NULL,
	"media_id" uuid NOT NULL,
	"caption" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "media_assets" ADD COLUMN "public_scope" "media_public_scope" DEFAULT 'INTERNAL' NOT NULL;--> statement-breakpoint
ALTER TABLE "publication_media" ADD CONSTRAINT "publication_media_publication_id_publications_id_fk" FOREIGN KEY ("publication_id") REFERENCES "public"."publications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publication_media" ADD CONSTRAINT "publication_media_media_id_media_assets_id_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media_assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "publication_media_pub_idx" ON "publication_media" USING btree ("publication_id","sort_order");--> statement-breakpoint
CREATE INDEX "publication_media_media_idx" ON "publication_media" USING btree ("media_id");--> statement-breakpoint
UPDATE "media_assets" SET "public_scope" = 'GALLERY_AND_PUBLICATION' WHERE "privacy_reviewed" = true AND "eligible_for_public" = true;--> statement-breakpoint
SELECT public.pmki_harden_tables();
