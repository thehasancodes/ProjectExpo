import { z } from 'zod';

const githubRepositoryUrl = z.string()
  .trim()
  .url()
  .max(2048)
  .refine((value) => {
    try {
      const url = new URL(value);
      const segments = url.pathname.split('/').filter(Boolean);
      return url.protocol === 'https:'
        && url.hostname === 'github.com'
        && !url.username
        && !url.password
        && !url.search
        && !url.hash
        && segments.length === 2;
    } catch {
      return false;
    }
  }, 'Enter an HTTPS GitHub repository URL');

const hostedUrl = z.preprocess(
  (value) => value === '' ? undefined : value,
  z.string()
    .trim()
    .url()
    .max(2048)
    .refine((value) => {
      try {
        return ['http:', 'https:'].includes(new URL(value).protocol);
      } catch {
        return false;
      }
    })
    .optional(),
);

const collaboratorSchema = z.object({
  name: z.string().trim().min(1).max(150),
  email: z.string().trim().toLowerCase().pipe(z.email()).optional(),
});

export const createProjectSchema = z.object({
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(10_000),
  technologyStack: z.array(z.string().trim().min(1).max(80)).min(1).max(30)
    .transform((values) => values.filter((value, index, list) => (
      list.findIndex((candidate) => candidate.toLowerCase() === value.toLowerCase()) === index
    ))),
  githubUrl: githubRepositoryUrl,
  hostedUrl,
  collaborators: z.array(collaboratorSchema).max(20).default([]),
}).superRefine((project, ctx) => {
  const emails = project.collaborators
    .map((collaborator) => collaborator.email)
    .filter(Boolean);

  if (new Set(emails).size !== emails.length) {
    ctx.addIssue({
      code: 'custom',
      message: 'Collaborator emails must be unique within a project',
      path: ['collaborators'],
    });
  }
});

export const projectListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const projectIdParamSchema = z.object({
  projectId: z.uuid(),
});
