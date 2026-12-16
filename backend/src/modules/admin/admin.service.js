import { AppError } from '../../utils/app-error.js';
import * as repository from './admin.repository.js';
import { deleteObject } from '../media/media.storage.js';

export async function listPendingProjects(pagination) {
  return repository.listPendingProjects(pagination);
}

export async function listAdminProjects(pagination) {
  return repository.listAdminProjects(pagination);
}

export async function reviewProject({ projectId, reviewerId, decision, reason }) {
  const result = await repository.reviewProject({ projectId, reviewerId, decision, reason });
  if (result.status === 'not_found') {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }
  if (result.status === 'invalid_transition') {
    throw new AppError(409, 'PROJECT_REVIEW_CONFLICT', 'Project is no longer pending review');
  }
  if (result.status === 'video_not_ready') {
    throw new AppError(409, 'VIDEO_NOT_READY', 'The project video must finish processing before approval');
  }
  return result;
}

export async function unpublishProject({ projectId, actorId }) {
  const result = await repository.unpublishProject({ projectId, actorId });
  if (result.status === 'not_found') {
    throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  }
  if (result.status === 'invalid_transition') {
    throw new AppError(409, 'PROJECT_UNPUBLISH_CONFLICT', 'Only published projects can be unpublished');
  }
  return result;
}

export async function republishProject({ projectId, actorId }) {
  const result = await repository.republishProject({ projectId, actorId });
  if (result.status === 'not_found') throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  if (result.status === 'invalid_transition') throw new AppError(409, 'PROJECT_REPUBLISH_CONFLICT', 'Only unpublished projects can be republished');
  if (result.status === 'video_not_ready') throw new AppError(409, 'VIDEO_NOT_READY', 'The project video must be ready before republishing');
  return result;
}

export async function permanentlyDeleteUnpublishedProject({ projectId, actorId }) {
  const result = await repository.permanentlyDeleteUnpublishedProject({
    projectId, actorId, removeObject: deleteObject,
  });
  if (result.status === 'not_found') throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  if (result.status === 'invalid_transition') throw new AppError(409, 'PROJECT_DELETE_CONFLICT', 'Only unpublished projects can be permanently deleted');
  return result;
}

export async function transferProjectOwnership(input) {
  const result = await repository.transferProjectOwnership(input);
  if (result.status === 'project_not_found') throw new AppError(404, 'PROJECT_NOT_FOUND', 'Project not found');
  if (result.status === 'same_owner') throw new AppError(409, 'OWNER_UNCHANGED', 'The selected user is already the primary submitter');
  if (result.status === 'eligible_team_member_not_found') {
    throw new AppError(409, 'ELIGIBLE_TEAM_MEMBER_REQUIRED', 'Ownership can only be transferred to an active registered student collaborator');
  }
  return result;
}

export async function setAccountStatus(input) {
  const result = await repository.setAccountStatus(input);
  if (result.status === 'user_not_found') throw new AppError(404, 'USER_NOT_FOUND', 'User not found');
  if (result.status === 'invalid_status') throw new AppError(409, 'ACCOUNT_STATUS_CONFLICT', 'Only active or deactivated accounts can be changed');
  if (result.status === 'last_active_administrator') {
    throw new AppError(409, 'LAST_ACTIVE_ADMINISTRATOR', 'The last active administrator cannot be deactivated');
  }
  return result;
}
