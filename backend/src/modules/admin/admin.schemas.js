import { z } from 'zod';

export const projectIdParamSchema = z.object({ projectId: z.uuid() });

export const adminProjectsQuerySchema = z.object({
  status: z.enum(['pending_review', 'published', 'unpublished']).default('pending_review'),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const pendingProjectsQuerySchema = adminProjectsQuerySchema;

export const reviewDecisionSchema = z.object({
  decision: z.enum(['approved', 'rejected']),
  reason: z.preprocess(
    (value) => typeof value === 'string' && value.trim() === '' ? undefined : value,
    z.string().trim().min(1).max(2_000).optional(),
  ),
}).superRefine((input, ctx) => {
  if (input.decision === 'rejected' && !input.reason) {
    ctx.addIssue({ code: 'custom', message: 'A rejection reason is required', path: ['reason'] });
  }
});

export const transferOwnershipSchema = z.object({ targetUserId: z.uuid() });

export const accountStatusSchema = z.object({ status: z.enum(['active', 'deactivated']) });
