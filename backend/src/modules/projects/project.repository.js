import { and, desc, eq, inArray } from 'drizzle-orm';
import { getDatabase } from '../../database/index.js';
import { createNotification, createSubmissionAdminNotifications } from '../notifications/notifications.repository.js';
import {
  projectMembers,
  projectSubmissions,
  projects,
  reviewHistory,
  submissionMedia,
  users,
} from '../../database/schema.js';

export async function createProjectSubmission({ submitterId, submission, collaborators }) {
  return getDatabase().transaction(async (tx) => {
    const [submitter] = await tx.select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
    })
      .from(users)
      .where(eq(users.id, submitterId))
      .limit(1)
      .for('update');

    if (!submitter || submitter.role !== 'student' || submitter.status !== 'active') {
      return { status: 'account_unavailable' };
    }

    if (collaborators.some((collaborator) => collaborator.email === submitter.email)) {
      return { status: 'submitter_listed_as_collaborator' };
    }

    const [project] = await tx.insert(projects).values({
      status: 'pending_review',
    }).returning();

    const [createdSubmission] = await tx.insert(projectSubmissions).values({
      projectId: project.id,
      title: submission.title,
      description: submission.description,
      technologyStack: submission.technologyStack,
      githubUrl: submission.githubUrl,
      hostedUrl: submission.hostedUrl || null,
    }).returning();

    await tx.insert(projectMembers).values([
      {
        projectId: project.id,
        userId: submitter.id,
        role: 'primary_submitter',
        name: submitter.name,
      },
      ...collaborators.map((collaborator) => ({
        projectId: project.id,
        role: 'collaborator',
        name: collaborator.name,
        email: collaborator.email,
      })),
    ]);

    await createNotification(tx, {
      userId: submitter.id,
      projectId: project.id,
      eventType: 'project_submitted',
      title: 'Project submitted',
      message: `Your project “${submission.title}” was submitted for review.`,
      email: { recipient: submitter.email },
    });
    await createSubmissionAdminNotifications(tx, { projectId: project.id, title: submission.title });

    return {
      status: 'created',
      project,
      submission: createdSubmission,
    };
  });
}

export async function listProjectsForStudent(userId, { limit, offset }) {
  const [user] = await getDatabase().select({
    role: users.role,
    status: users.status,
  })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user || user.role !== 'student' || user.status !== 'active') {
    return { status: 'account_unavailable' };
  }

  const rows = await getDatabase()
    .select({
      projectId: projects.id,
      status: projects.status,
      createdAt: projects.createdAt,
      submissionId: projectSubmissions.id,
      title: projectSubmissions.title,
      description: projectSubmissions.description,
      technologyStack: projectSubmissions.technologyStack,
      githubUrl: projectSubmissions.githubUrl,
      hostedUrl: projectSubmissions.hostedUrl,
      submittedAt: projectSubmissions.submittedAt,
      mediaStatus: submissionMedia.status,
    })
    .from(projectMembers)
    .innerJoin(projects, eq(projects.id, projectMembers.projectId))
    .innerJoin(projectSubmissions, eq(projectSubmissions.projectId, projects.id))
    .leftJoin(submissionMedia, eq(submissionMedia.submissionId, projectSubmissions.id))
    .where(and(
      eq(projectMembers.userId, userId),
      eq(projectMembers.role, 'primary_submitter'),
    ))
    .orderBy(desc(projects.createdAt))
    .limit(limit)
    .offset(offset);

  const projectsForStudent = await Promise.all(rows.map(async (row) => {
    const [latestReview] = await getDatabase()
      .select({
        decision: reviewHistory.decision,
        reason: reviewHistory.reason,
        reviewedAt: reviewHistory.createdAt,
      })
      .from(reviewHistory)
      .where(eq(reviewHistory.submissionId, row.submissionId))
      .orderBy(desc(reviewHistory.createdAt))
      .limit(1);

    return {
      id: row.projectId,
      status: row.status,
      media: { status: row.mediaStatus ?? 'not_uploaded' },
      createdAt: row.createdAt,
      submission: {
        title: row.title,
        description: row.description,
        technologyStack: row.technologyStack,
        githubUrl: row.githubUrl,
        hostedUrl: row.hostedUrl,
        submittedAt: row.submittedAt,
      },
      latestReview: latestReview ?? null,
    };
  }));

  return { status: 'ok', projects: projectsForStudent };
}

export async function listPublishedProjects({ limit, offset }) {
  const rows = await getDatabase()
    .select({
      projectId: projects.id,
      createdAt: projects.createdAt,
      title: projectSubmissions.title,
      description: projectSubmissions.description,
      technologyStack: projectSubmissions.technologyStack,
      githubUrl: projectSubmissions.githubUrl,
      hostedUrl: projectSubmissions.hostedUrl,
      submittedAt: projectSubmissions.submittedAt,
    })
    .from(projects)
    .innerJoin(projectSubmissions, eq(projectSubmissions.projectId, projects.id))
    .where(eq(projects.status, 'published'))
    .orderBy(desc(projects.createdAt), desc(projects.id))
    .limit(limit)
    .offset(offset);

  return addPublicTeamMembers(rows);
}

export async function getPublishedProject(projectId) {
  const [row] = await getDatabase()
    .select({
      projectId: projects.id,
      createdAt: projects.createdAt,
      title: projectSubmissions.title,
      description: projectSubmissions.description,
      technologyStack: projectSubmissions.technologyStack,
      githubUrl: projectSubmissions.githubUrl,
      hostedUrl: projectSubmissions.hostedUrl,
      submittedAt: projectSubmissions.submittedAt,
    })
    .from(projects)
    .innerJoin(projectSubmissions, eq(projectSubmissions.projectId, projects.id))
    .where(and(eq(projects.id, projectId), eq(projects.status, 'published')))
    .limit(1);

  if (!row) return null;
  const [project] = await addPublicTeamMembers([row]);
  return project;
}

async function addPublicTeamMembers(rows) {
  if (rows.length === 0) return [];

  const members = await getDatabase()
    .select({ projectId: projectMembers.projectId, name: projectMembers.name, role: projectMembers.role })
    .from(projectMembers)
    .where(inArray(projectMembers.projectId, rows.map((row) => row.projectId)))
    .orderBy(projectMembers.createdAt);

  const membersByProjectId = new Map();
  for (const member of members) {
    const team = membersByProjectId.get(member.projectId) ?? [];
    team.push({ name: member.name, role: member.role });
    membersByProjectId.set(member.projectId, team);
  }

  return rows.map((row) => ({
    id: row.projectId,
    createdAt: row.createdAt,
    submission: {
      title: row.title,
      description: row.description,
      technologyStack: row.technologyStack,
      githubUrl: row.githubUrl,
      hostedUrl: row.hostedUrl,
      submittedAt: row.submittedAt,
    },
    team: membersByProjectId.get(row.projectId) ?? [],
  }));
}
