import { AppError } from '../../utils/app-error.js';
import {
  createProjectSchema,
  projectIdParamSchema,
  projectListQuerySchema,
} from './project.schemas.js';
import * as service from './project.service.js';

function parse(schema, value) {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Request validation failed');
  }
  return result.data;
}

export async function submitProject(req, res) {
  if (req.auth.role !== 'student') {
    throw new AppError(403, 'STUDENT_ACCOUNT_REQUIRED', 'An active student account is required');
  }

  const project = await service.submitProject(
    req.auth.id,
    parse(createProjectSchema, req.body),
  );

  res.status(201).json({
    success: true,
    message: 'Project submitted for review',
    data: project,
  });
}

export async function listMyProjects(req, res) {
  if (req.auth.role !== 'student') {
    throw new AppError(403, 'STUDENT_ACCOUNT_REQUIRED', 'An active student account is required');
  }

  const pagination = parse(projectListQuerySchema, req.query);
  const projects = await service.listMyProjects(req.auth.id, pagination);

  res.status(200).json({
    success: true,
    message: 'Projects retrieved',
    data: { projects, pagination },
  });
}

export async function listPublishedProjects(req, res) {
  const pagination = parse(projectListQuerySchema, req.query);
  const projects = await service.listPublishedProjects(pagination);

  res.status(200).json({
    success: true,
    message: 'Published projects retrieved',
    data: { projects, pagination },
  });
}

export async function getPublishedProject(req, res) {
  const { projectId } = parse(projectIdParamSchema, req.params);
  const project = await service.getPublishedProject(projectId);

  res.status(200).json({
    success: true,
    message: 'Published project retrieved',
    data: { project },
  });
}
