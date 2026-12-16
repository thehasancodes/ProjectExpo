CREATE TYPE "public"."auth_flow_intent" AS ENUM('login', 'link');--> statement-breakpoint
CREATE TYPE "public"."auth_provider" AS ENUM('password', 'google');--> statement-breakpoint
CREATE TYPE "public"."project_member_role" AS ENUM('primary_submitter', 'collaborator');--> statement-breakpoint
CREATE TYPE "public"."project_status" AS ENUM('pending_review', 'published', 'rejected', 'unpublished');--> statement-breakpoint
CREATE TYPE "public"."review_decision" AS ENUM('approved', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('student', 'administrator');--> statement-breakpoint
CREATE TYPE "public"."user_status" AS ENUM('pending_email_verification', 'active', 'deactivated');--> statement-breakpoint
CREATE TABLE "auth_exchange_codes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_flows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"state_hash" text NOT NULL,
	"nonce_hash" text NOT NULL,
	"intent" "auth_flow_intent" NOT NULL,
	"user_id" uuid,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_flows_link_requires_user_check" CHECK ("auth_flows"."intent" <> 'link' OR "auth_flows"."user_id" IS NOT NULL)
);
--> statement-breakpoint
CREATE TABLE "auth_identities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider" "auth_provider" NOT NULL,
	"provider_subject" text,
	"password_hash" text,
	"provider_email" text,
	"provider_email_verified" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "auth_identities_credentials_match_provider_check" CHECK (("auth_identities"."provider" = 'password' AND "auth_identities"."password_hash" IS NOT NULL AND "auth_identities"."provider_subject" IS NULL)
      OR ("auth_identities"."provider" = 'google' AND "auth_identities"."password_hash" IS NULL AND "auth_identities"."provider_subject" IS NOT NULL)),
	CONSTRAINT "auth_identities_provider_email_normalized_check" CHECK ("auth_identities"."provider_email" IS NULL OR "auth_identities"."provider_email" = lower(btrim("auth_identities"."provider_email")))
);
--> statement-breakpoint
CREATE TABLE "email_verification_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"user_id" uuid,
	"role" "project_member_role" NOT NULL,
	"name" text NOT NULL,
	"email" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_members_primary_submitter_registered_check" CHECK ("project_members"."role" <> 'primary_submitter' OR "project_members"."user_id" IS NOT NULL),
	CONSTRAINT "project_members_name_nonempty_check" CHECK (length(btrim("project_members"."name")) > 0),
	CONSTRAINT "project_members_email_normalized_check" CHECK ("project_members"."email" IS NULL OR "project_members"."email" = lower(btrim("project_members"."email")))
);
--> statement-breakpoint
CREATE TABLE "project_submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"technology_stack" text[] NOT NULL,
	"github_url" text NOT NULL,
	"hosted_url" text,
	"submitted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_submissions_title_nonempty_check" CHECK (length(btrim("project_submissions"."title")) > 0),
	CONSTRAINT "project_submissions_description_nonempty_check" CHECK (length(btrim("project_submissions"."description")) > 0),
	CONSTRAINT "project_submissions_technology_stack_nonempty_check" CHECK (cardinality("project_submissions"."technology_stack") > 0)
);
--> statement-breakpoint
CREATE TABLE "projects" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"status" "project_status" DEFAULT 'pending_review' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "refresh_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"user_agent" text,
	"ip_address" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "refresh_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"consumed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"reviewer_id" uuid NOT NULL,
	"decision" "review_decision" NOT NULL,
	"reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "review_history_reason_matches_decision_check" CHECK (("review_history"."decision" = 'rejected' AND "review_history"."reason" IS NOT NULL AND length(btrim("review_history"."reason")) > 0)
      OR ("review_history"."decision" = 'approved' AND "review_history"."reason" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"role" "user_role" DEFAULT 'student' NOT NULL,
	"status" "user_status" DEFAULT 'pending_email_verification' NOT NULL,
	"email_verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_normalized_check" CHECK ("users"."email" = lower(btrim("users"."email"))),
	CONSTRAINT "users_name_nonempty_check" CHECK (length(btrim("users"."name")) > 0)
);
--> statement-breakpoint
ALTER TABLE "auth_exchange_codes" ADD CONSTRAINT "auth_exchange_codes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_flows" ADD CONSTRAINT "auth_flows_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_identities" ADD CONSTRAINT "auth_identities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "email_verification_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_members" ADD CONSTRAINT "project_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_submissions" ADD CONSTRAINT "project_submissions_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_sessions" ADD CONSTRAINT "refresh_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_session_id_refresh_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."refresh_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_history" ADD CONSTRAINT "review_history_submission_id_project_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."project_submissions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_history" ADD CONSTRAINT "review_history_reviewer_id_users_id_fk" FOREIGN KEY ("reviewer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "auth_exchange_codes_hash_unique" ON "auth_exchange_codes" USING btree ("code_hash");--> statement-breakpoint
CREATE INDEX "auth_exchange_codes_expiry_index" ON "auth_exchange_codes" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_flows_state_hash_unique" ON "auth_flows" USING btree ("state_hash");--> statement-breakpoint
CREATE INDEX "auth_flows_expiry_index" ON "auth_flows" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_identities_user_provider_unique" ON "auth_identities" USING btree ("user_id","provider");--> statement-breakpoint
CREATE UNIQUE INDEX "auth_identities_provider_subject_unique" ON "auth_identities" USING btree ("provider","provider_subject") WHERE "auth_identities"."provider_subject" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "email_verification_tokens_hash_unique" ON "email_verification_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "email_verification_tokens_user_created_index" ON "email_verification_tokens" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "project_members_registered_user_unique" ON "project_members" USING btree ("project_id","user_id") WHERE "project_members"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "project_members_project_email_unique" ON "project_members" USING btree ("project_id",lower(btrim("email"))) WHERE "project_members"."email" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "project_members_one_primary_submitter_unique" ON "project_members" USING btree ("project_id") WHERE "project_members"."role" = 'primary_submitter';--> statement-breakpoint
CREATE INDEX "project_members_user_index" ON "project_members" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "project_submissions_project_unique" ON "project_submissions" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "project_submissions_submitted_at_index" ON "project_submissions" USING btree ("submitted_at");--> statement-breakpoint
CREATE INDEX "projects_status_created_at_index" ON "projects" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "refresh_sessions_user_created_index" ON "refresh_sessions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "refresh_sessions_expiry_index" ON "refresh_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "refresh_tokens_hash_unique" ON "refresh_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "refresh_tokens_session_created_index" ON "refresh_tokens" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "review_history_submission_created_at_index" ON "review_history" USING btree ("submission_id","created_at");--> statement-breakpoint
CREATE INDEX "review_history_reviewer_created_at_index" ON "review_history" USING btree ("reviewer_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_role_status_index" ON "users" USING btree ("role","status");