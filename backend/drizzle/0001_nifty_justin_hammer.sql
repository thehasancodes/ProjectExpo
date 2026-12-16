CREATE TYPE "public"."media_status" AS ENUM('uploading', 'queued', 'processing', 'ready', 'failed');--> statement-breakpoint
CREATE TABLE "submission_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"status" "media_status" DEFAULT 'uploading' NOT NULL,
	"original_object_key" text NOT NULL,
	"preview_object_key" text,
	"thumbnail_object_key" text,
	"content_type" text DEFAULT 'video/mp4' NOT NULL,
	"expected_size_bytes" integer NOT NULL,
	"size_bytes" integer,
	"duration_seconds" real,
	"width" integer,
	"height" integer,
	"failure_code" text,
	"upload_expires_at" timestamp with time zone NOT NULL,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "submission_media_expected_size_positive_check" CHECK ("submission_media"."expected_size_bytes" > 0),
	CONSTRAINT "submission_media_size_positive_check" CHECK ("submission_media"."size_bytes" IS NULL OR "submission_media"."size_bytes" > 0),
	CONSTRAINT "submission_media_duration_positive_check" CHECK ("submission_media"."duration_seconds" IS NULL OR "submission_media"."duration_seconds" > 0),
	CONSTRAINT "submission_media_dimensions_positive_check" CHECK (
    ("submission_media"."width" IS NULL OR "submission_media"."width" > 0)
    AND ("submission_media"."height" IS NULL OR "submission_media"."height" > 0)
  ),
	CONSTRAINT "submission_media_ready_outputs_check" CHECK ("submission_media"."status" <> 'ready' OR (
      "submission_media"."size_bytes" IS NOT NULL
      AND "submission_media"."duration_seconds" IS NOT NULL
      AND "submission_media"."width" IS NOT NULL
      AND "submission_media"."height" IS NOT NULL
      AND "submission_media"."preview_object_key" IS NOT NULL
      AND "submission_media"."thumbnail_object_key" IS NOT NULL
      AND "submission_media"."processed_at" IS NOT NULL
    ))
);
--> statement-breakpoint
ALTER TABLE "submission_media" ADD CONSTRAINT "submission_media_submission_id_project_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."project_submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "submission_media_submission_unique" ON "submission_media" USING btree ("submission_id");--> statement-breakpoint
CREATE UNIQUE INDEX "submission_media_original_key_unique" ON "submission_media" USING btree ("original_object_key");--> statement-breakpoint
CREATE UNIQUE INDEX "submission_media_preview_key_unique" ON "submission_media" USING btree ("preview_object_key") WHERE "submission_media"."preview_object_key" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "submission_media_thumbnail_key_unique" ON "submission_media" USING btree ("thumbnail_object_key") WHERE "submission_media"."thumbnail_object_key" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "submission_media_status_updated_at_index" ON "submission_media" USING btree ("status","updated_at");