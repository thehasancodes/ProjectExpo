import { AppError } from '../../utils/app-error.js';
import * as repository from './project.repository.js';

function isUniqueViolation(error) {
  return error?.code === '23505';
}

export async function submitProject(userId, input) {
  try {
    const result = await repository.createProjectSubmission({
      submitterId: userId,
      submission: input,
      collaborators: input.collaborators,
    });

    if (result.status === 'account_unavailable') {
      throw new AppError(403, 'STUDENT_ACCOUNT_REQUIRED', 'An active student account is required');
    }
    if (result.status === 'submitter_listed_as_collaborator') {
      throw new AppError(400, 'DUPLICATE_PROJECT_MEMBER', 'The primary submitter cannot also be a collaborator');
    }

    return {
      id: result.project.id,
      status: result.project.status,
      createdAt: result.project.createdAt,
      submission: {
        id: result.submission.id,
        title: result.submission.title,
        description: result.submission.description,
        technologyStack: result.submission.technologyStack,
        githubUrl: result.submission.githubUrl,
        hostedUrl: result.submission.hostedUrl,
        submittedAt: result.submission.submittedAt,
      },
    };
  } catch (error) {
    if (isUniqueViolation(error)) {
      throw new AppError(409, 'PROJECT_MEMBER_CONFLICT', 'A project member is duplicated');
    }
    throw error;
  }
}

export async function listMyProjects(userId, pagination) {
  const result = await repository.listProjectsForStudent(userId, pagination);
  if (result.status === 'account_unavailable') {
    throw new AppError(403, 'STUDENT_ACCOUNT_REQUIRED', 'An active student account is required');
  }
  return result.projects;
}

export async function listPublishedProjects(pagination) {
  return repository.listPublishedProjects(pagination);
}

export async function getPublishedProject(projectId) {
  const project = await repository.getPublishedProject(projectId);
  if (!project) {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }
  return project;
}
