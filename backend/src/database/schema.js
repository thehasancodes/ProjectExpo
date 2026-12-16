import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const userRole = pgEnum('user_role', ['student', 'administrator']);
export const userStatus = pgEnum('user_status', [
  'pending_email_verification',
  'active',
  'deactivated',
]);
export const authProvider = pgEnum('auth_provider', ['password', 'google']);
export const authFlowIntent = pgEnum('auth_flow_intent', ['login', 'link']);
export const projectStatus = pgEnum('project_status', [
  'pending_review',
  'published',
  'rejected',
  'unpublished',
]);
export const projectMemberRole = pgEnum('project_member_role', [
  'primary_submitter',
  'collaborator',
]);
export const reviewDecision = pgEnum('review_decision', ['approved', 'rejected']);
export const mediaStatus = pgEnum('media_status', [
  'uploading',
  'queued',
  'processing',
  'ready',
  'failed',
]);

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  role: userRole('role').notNull().default('student'),
  status: userStatus('status').notNull().default('pending_email_verification'),
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('users_email_unique').on(table.email),
  check('users_email_normalized_check', sql`${table.email} = lower(btrim(${table.email}))`),
  check('users_name_nonempty_check', sql`length(btrim(${table.name})) > 0`),
  index('users_role_status_index').on(table.role, table.status),
]);

export const authIdentities = pgTable('auth_identities', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  provider: authProvider('provider').notNull(),
  providerSubject: text('provider_subject'),
  passwordHash: text('password_hash'),
  providerEmail: text('provider_email'),
  providerEmailVerified: boolean('provider_email_verified').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('auth_identities_user_provider_unique').on(table.userId, table.provider),
  uniqueIndex('auth_identities_provider_subject_unique')
    .on(table.provider, table.providerSubject)
    .where(sql`${table.providerSubject} IS NOT NULL`),
  check(
    'auth_identities_credentials_match_provider_check',
    sql`(${table.provider} = 'password' AND ${table.passwordHash} IS NOT NULL AND ${table.providerSubject} IS NULL)
      OR (${table.provider} = 'google' AND ${table.passwordHash} IS NULL AND ${table.providerSubject} IS NOT NULL)`,
  ),
  check(
    'auth_identities_provider_email_normalized_check',
    sql`${table.providerEmail} IS NULL OR ${table.providerEmail} = lower(btrim(${table.providerEmail}))`,
  ),
]);

export const emailVerificationTokens = pgTable('email_verification_tokens', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  tokenHash: text('token_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('email_verification_tokens_hash_unique').on(table.tokenHash),
  index('email_verification_tokens_user_created_index').on(table.userId, table.createdAt),
]);

export const refreshSessions = pgTable('refresh_sessions', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  revokedAt: timestamp('revoked_at', { withTimezone: true }),
  userAgent: text('user_agent'),
  ipAddress: text('ip_address'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('refresh_sessions_user_created_index').on(table.userId, table.createdAt),
  index('refresh_sessions_expiry_index').on(table.expiresAt),
]);

export const refreshTokens = pgTable('refresh_tokens', {
  id: uuid('id').defaultRandom().primaryKey(),
  sessionId: uuid('session_id').notNull().references(() => refreshSessions.id),
  tokenHash: text('token_hash').notNull(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('refresh_tokens_hash_unique').on(table.tokenHash),
  index('refresh_tokens_session_created_index').on(table.sessionId, table.createdAt),
]);

export const authFlows = pgTable('auth_flows', {
  id: uuid('id').defaultRandom().primaryKey(),
  stateHash: text('state_hash').notNull(),
  nonceHash: text('nonce_hash').notNull(),
  intent: authFlowIntent('intent').notNull(),
  userId: uuid('user_id').references(() => users.id),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('auth_flows_state_hash_unique').on(table.stateHash),
  index('auth_flows_expiry_index').on(table.expiresAt),
  check(
    'auth_flows_link_requires_user_check',
    sql`${table.intent} <> 'link' OR ${table.userId} IS NOT NULL`,
  ),
]);

export const authExchangeCodes = pgTable('auth_exchange_codes', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  codeHash: text('code_hash').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  consumedAt: timestamp('consumed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('auth_exchange_codes_hash_unique').on(table.codeHash),
  index('auth_exchange_codes_expiry_index').on(table.expiresAt),
]);

export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  status: projectStatus('status').notNull().default('pending_review'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('projects_status_created_at_index').on(table.status, table.createdAt),
]);

export const projectSubmissions = pgTable('project_submissions', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id),
  title: text('title').notNull(),
  description: text('description').notNull(),
  technologyStack: text('technology_stack').array().notNull(),
  githubUrl: text('github_url').notNull(),
  hostedUrl: text('hosted_url'),
  submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('project_submissions_project_unique').on(table.projectId),
  check('project_submissions_title_nonempty_check', sql`length(btrim(${table.title})) > 0`),
  check(
    'project_submissions_description_nonempty_check',
    sql`length(btrim(${table.description})) > 0`,
  ),
  check(
    'project_submissions_technology_stack_nonempty_check',
    sql`cardinality(${table.technologyStack}) > 0`,
  ),
  index('project_submissions_submitted_at_index').on(table.submittedAt),
]);

export const projectMembers = pgTable('project_members', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id').notNull().references(() => projects.id),
  userId: uuid('user_id').references(() => users.id),
  role: projectMemberRole('role').notNull(),
  name: text('name').notNull(),
  email: text('email'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('project_members_registered_user_unique')
    .on(table.projectId, table.userId)
    .where(sql`${table.userId} IS NOT NULL`),
  uniqueIndex('project_members_project_email_unique')
    .on(table.projectId, sql`lower(btrim(${table.email}))`)
    .where(sql`${table.email} IS NOT NULL`),
  uniqueIndex('project_members_one_primary_submitter_unique')
    .on(table.projectId)
    .where(sql`${table.role} = 'primary_submitter'`),
  check(
    'project_members_primary_submitter_registered_check',
    sql`${table.role} <> 'primary_submitter' OR ${table.userId} IS NOT NULL`,
  ),
  check('project_members_name_nonempty_check', sql`length(btrim(${table.name})) > 0`),
  check(
    'project_members_email_normalized_check',
    sql`${table.email} IS NULL OR ${table.email} = lower(btrim(${table.email}))`,
  ),
  index('project_members_user_index').on(table.userId),
]);

export const reviewHistory = pgTable('review_history', {
  id: uuid('id').defaultRandom().primaryKey(),
  submissionId: uuid('submission_id').notNull().references(() => projectSubmissions.id),
  reviewerId: uuid('reviewer_id').notNull().references(() => users.id),
  decision: reviewDecision('decision').notNull(),
  reason: text('reason'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check(
    'review_history_reason_matches_decision_check',
    sql`(${table.decision} = 'rejected' AND ${table.reason} IS NOT NULL AND length(btrim(${table.reason})) > 0)
      OR (${table.decision} = 'approved' AND ${table.reason} IS NULL)`,
  ),
  index('review_history_submission_created_at_index').on(table.submissionId, table.createdAt),
  index('review_history_reviewer_created_at_index').on(table.reviewerId, table.createdAt),
]);

export const submissionMedia = pgTable('submission_media', {
  id: uuid('id').defaultRandom().primaryKey(),
  submissionId: uuid('submission_id').notNull().references(() => projectSubmissions.id),
  status: mediaStatus('status').notNull().default('uploading'),
  originalObjectKey: text('original_object_key').notNull(),
  previewObjectKey: text('preview_object_key'),
  thumbnailObjectKey: text('thumbnail_object_key'),
  contentType: text('content_type').notNull().default('video/mp4'),
  expectedSizeBytes: integer('expected_size_bytes').notNull(),
  sizeBytes: integer('size_bytes'),
  durationSeconds: real('duration_seconds'),
  width: integer('width'),
  height: integer('height'),
  failureCode: text('failure_code'),
  uploadExpiresAt: timestamp('upload_expires_at', { withTimezone: true }).notNull(),
  processedAt: timestamp('processed_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('submission_media_submission_unique').on(table.submissionId),
  uniqueIndex('submission_media_original_key_unique').on(table.originalObjectKey),
  uniqueIndex('submission_media_preview_key_unique')
    .on(table.previewObjectKey)
    .where(sql`${table.previewObjectKey} IS NOT NULL`),
  uniqueIndex('submission_media_thumbnail_key_unique')
    .on(table.thumbnailObjectKey)
    .where(sql`${table.thumbnailObjectKey} IS NOT NULL`),
  check('submission_media_expected_size_positive_check', sql`${table.expectedSizeBytes} > 0`),
  check('submission_media_size_positive_check', sql`${table.sizeBytes} IS NULL OR ${table.sizeBytes} > 0`),
  check(
    'submission_media_duration_positive_check',
    sql`${table.durationSeconds} IS NULL OR ${table.durationSeconds} > 0`,
  ),
  check('submission_media_dimensions_positive_check', sql`
    (${table.width} IS NULL OR ${table.width} > 0)
    AND (${table.height} IS NULL OR ${table.height} > 0)
  `),
  check(
    'submission_media_ready_outputs_check',
    sql`${table.status} <> 'ready' OR (
      ${table.sizeBytes} IS NOT NULL
      AND ${table.durationSeconds} IS NOT NULL
      AND ${table.width} IS NOT NULL
      AND ${table.height} IS NOT NULL
      AND ${table.previewObjectKey} IS NOT NULL
      AND ${table.thumbnailObjectKey} IS NOT NULL
      AND ${table.processedAt} IS NOT NULL
    )`,
  ),
  index('submission_media_status_updated_at_index').on(table.status, table.updatedAt),
]);

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  actorId: uuid('actor_id').references(() => users.id),
  action: text('action').notNull(),
  resourceType: text('resource_type').notNull(),
  resourceId: uuid('resource_id'),
  metadata: jsonb('metadata').notNull().default(sql`'{}'::jsonb`),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('audit_logs_action_nonempty_check', sql`length(btrim(${table.action})) > 0`),
  check('audit_logs_resource_type_nonempty_check', sql`length(btrim(${table.resourceType})) > 0`),
  index('audit_logs_actor_created_at_index').on(table.actorId, table.createdAt),
  index('audit_logs_resource_created_at_index').on(table.resourceType, table.resourceId, table.createdAt),
]);

export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id),
  projectId: uuid('project_id').references(() => projects.id),
  eventType: text('event_type').notNull(),
  title: text('title').notNull(),
  message: text('message').notNull(),
  readAt: timestamp('read_at', { withTimezone: true }),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('notifications_event_type_check', sql`${table.eventType} IN ('project_submitted', 'project_approved', 'project_rejected', 'project_unpublished', 'ownership_transferred', 'account_deactivated', 'account_reactivated')`),
  check('notifications_title_nonempty_check', sql`length(btrim(${table.title})) > 0`),
  check('notifications_message_nonempty_check', sql`length(btrim(${table.message})) > 0`),
  index('notifications_user_created_at_index').on(table.userId, table.createdAt),
  index('notifications_user_unread_index').on(table.userId, table.readAt),
]);

export const emailOutbox = pgTable('email_outbox', {
  id: uuid('id').defaultRandom().primaryKey(),
  notificationId: uuid('notification_id').notNull().unique().references(() => notifications.id),
  recipient: text('recipient').notNull(),
  subject: text('subject').notNull(),
  textBody: text('text_body').notNull(),
  htmlBody: text('html_body').notNull(),
  status: text('status').notNull().default('pending'),
  attempts: integer('attempts').notNull().default(0),
  availableAt: timestamp('available_at', { withTimezone: true }).notNull().defaultNow(),
  lockedUntil: timestamp('locked_until', { withTimezone: true }),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  lastError: text('last_error'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  check('email_outbox_status_check', sql`${table.status} IN ('pending', 'sending', 'sent', 'failed')`),
  check('email_outbox_attempts_nonnegative_check', sql`${table.attempts} >= 0`),
  index('email_outbox_pending_index').on(table.status, table.availableAt),
]);
