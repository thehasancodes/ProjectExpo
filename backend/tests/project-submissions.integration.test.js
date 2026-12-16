import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import 'dotenv/config';
import { eq, inArray } from 'drizzle-orm';
import test from 'node:test';

process.env.NODE_ENV = 'test';
process.env.AUTH_ACCESS_TOKEN_SECRET = 'test-only-auth-secret-that-is-long-enough';

const databaseAvailable = Boolean(process.env.DATABASE_URL);
const [{ default: app }, database, authTokens, schema] = await Promise.all([
  import('../src/app.js'),
  import('../src/database/index.js'),
  import('../src/modules/auth/auth.tokens.js'),
  import('../src/database/schema.js'),
]);

test('students can submit a project and only see their own project list', {
  skip: !databaseAvailable && 'DATABASE_URL is not configured',
}, async (t) => {
  const db = database.getDatabase();
  const firstUserId = randomUUID();
  const secondUserId = randomUUID();
  const createdProjectIds = [];
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');

  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });

    const ownedRows = await db.select({ projectId: schema.projectMembers.projectId })
      .from(schema.projectMembers)
      .where(eq(schema.projectMembers.userId, firstUserId));
    const cleanupProjectIds = [...new Set([
      ...createdProjectIds,
      ...ownedRows.map((row) => row.projectId),
    ])];

    const notificationRows = await db.select({ id: schema.notifications.id })
      .from(schema.notifications)
      .where(inArray(schema.notifications.userId, [firstUserId, secondUserId]));
    if (notificationRows.length) {
      await db.delete(schema.emailOutbox)
        .where(inArray(schema.emailOutbox.notificationId, notificationRows.map((row) => row.id)));
    }
    await db.delete(schema.notifications)
      .where(inArray(schema.notifications.userId, [firstUserId, secondUserId]));

    if (cleanupProjectIds.length) {
      await db.delete(schema.projectMembers)
        .where(inArray(schema.projectMembers.projectId, cleanupProjectIds));
      await db.delete(schema.projectSubmissions)
        .where(inArray(schema.projectSubmissions.projectId, cleanupProjectIds));
      await db.delete(schema.projects)
        .where(inArray(schema.projects.id, cleanupProjectIds));
    }

    await db.delete(schema.users)
      .where(inArray(schema.users.id, [firstUserId, secondUserId]));
    await database.closeDatabase();
  });

  await db.insert(schema.users).values([
    {
      id: firstUserId,
      name: 'Project Test Student',
      email: `project-test-${firstUserId}@example.test`,
      role: 'student',
      status: 'active',
      emailVerifiedAt: new Date(),
    },
    {
      id: secondUserId,
      name: 'Other Test Student',
      email: `project-test-${secondUserId}@example.test`,
      role: 'student',
      status: 'active',
      emailVerifiedAt: new Date(),
    },
  ]);

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const firstToken = await authTokens.createAccessToken({ id: firstUserId, role: 'student' });
  const secondToken = await authTokens.createAccessToken({ id: secondUserId, role: 'student' });
  const invalidGithubResponse = await fetch(`${baseUrl}/api/v1/projects`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${firstToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Invalid repository',
      description: 'This must fail validation.',
      technologyStack: ['Node.js'],
      githubUrl: 'https://github.com.evil.example/example/repo',
    }),
  });
  assert.equal(invalidGithubResponse.status, 400);

  const duplicateSubmitterResponse = await fetch(`${baseUrl}/api/v1/projects`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${firstToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Duplicate team member',
      description: 'The submitter email cannot also be a collaborator.',
      technologyStack: ['Node.js'],
      githubUrl: 'https://github.com/example/duplicate-team',
      collaborators: [{ name: 'Submitter duplicate', email: `project-test-${firstUserId}@example.test` }],
    }),
  });
  assert.equal(duplicateSubmitterResponse.status, 400);

  const submissionResponse = await fetch(`${baseUrl}/api/v1/projects`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${firstToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title: 'Team project',
      description: 'A project submission used by an integration test.',
      technologyStack: ['Node.js', ' node.js ', 'PostgreSQL'],
      githubUrl: 'https://github.com/example/team-project',
      hostedUrl: '',
      collaborators: [
        { name: 'Unregistered Collaborator', email: 'collaborator@example.test' },
      ],
      submitterId: secondUserId,
    }),
  });
  const submissionBody = await submissionResponse.json();

  assert.equal(submissionResponse.status, 201, JSON.stringify(submissionBody));
  assert.equal(submissionBody.data.status, 'pending_review');
  assert.deepEqual(submissionBody.data.submission.technologyStack, ['Node.js', 'PostgreSQL']);
  createdProjectIds.push(submissionBody.data.id);

  const members = await db.select({
    userId: schema.projectMembers.userId,
    role: schema.projectMembers.role,
    email: schema.projectMembers.email,
  }).from(schema.projectMembers)
    .where(eq(schema.projectMembers.projectId, submissionBody.data.id));

  assert.equal(members.find((member) => member.role === 'primary_submitter').userId, firstUserId);
  assert.equal(members.find((member) => member.role === 'collaborator').userId, null);

  const firstList = await fetch(`${baseUrl}/api/v1/projects/mine`, {
    headers: { Authorization: `Bearer ${firstToken}` },
  });
  const secondList = await fetch(`${baseUrl}/api/v1/projects/mine`, {
    headers: { Authorization: `Bearer ${secondToken}` },
  });

  assert.equal((await firstList.json()).data.projects.length, 1);
  assert.equal((await secondList.json()).data.projects.length, 0);

  await db.update(schema.users)
    .set({ status: 'deactivated' })
    .where(eq(schema.users.id, firstUserId));
  const deactivatedList = await fetch(`${baseUrl}/api/v1/projects/mine`, {
    headers: { Authorization: `Bearer ${firstToken}` },
  });
  assert.equal(deactivatedList.status, 403);
});
