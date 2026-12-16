import { and, eq, isNull } from 'drizzle-orm';
import { getDatabase } from '../../database/index.js';
import {
  authExchangeCodes,
  authFlows,
  authIdentities,
  emailVerificationTokens,
  refreshSessions,
  refreshTokens,
  users,
} from '../../database/schema.js';

export async function findPasswordAccount(email) {
  const [account] = await getDatabase()
    .select({ user: users, identity: authIdentities })
    .from(users)
    .innerJoin(authIdentities, eq(authIdentities.userId, users.id))
    .where(and(eq(users.email, email), eq(authIdentities.provider, 'password')))
    .limit(1);

  return account;
}

export async function findUserByEmail(email) {
  const [user] = await getDatabase().select().from(users).where(eq(users.email, email)).limit(1);
  return user;
}

export async function createPendingAccount({ name, email, passwordHash, tokenHash, tokenExpiresAt }) {
  return getDatabase().transaction(async (tx) => {
    const [user] = await tx.insert(users).values({
      name,
      email,
      role: 'student',
      status: 'pending_email_verification',
    }).returning();

    await tx.insert(authIdentities).values({
      userId: user.id,
      provider: 'password',
      passwordHash,
      providerEmail: email,
      providerEmailVerified: false,
    });

    await tx.insert(emailVerificationTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt: tokenExpiresAt,
    });

    return user;
  });
}

export async function createVerificationToken(email, tokenHash, expiresAt) {
  return getDatabase().transaction(async (tx) => {
    const [user] = await tx.select().from(users)
      .where(and(eq(users.email, email), eq(users.status, 'pending_email_verification')))
      .limit(1)
      .for('update');

    if (!user) return undefined;

    await tx.update(emailVerificationTokens)
      .set({ consumedAt: new Date() })
      .where(and(
        eq(emailVerificationTokens.userId, user.id),
        isNull(emailVerificationTokens.consumedAt),
      ));

    await tx.insert(emailVerificationTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    return user;
  });
}

export async function consumeVerificationToken(tokenHash, now) {
  return getDatabase().transaction(async (tx) => {
    const [record] = await tx.select()
      .from(emailVerificationTokens)
      .where(eq(emailVerificationTokens.tokenHash, tokenHash))
      .limit(1)
      .for('update');

    if (!record || record.consumedAt || record.expiresAt <= now) return undefined;

    const [user] = await tx.select().from(users)
      .where(eq(users.id, record.userId))
      .limit(1)
      .for('update');

    if (!user || user.status !== 'pending_email_verification') return undefined;

    await tx.update(emailVerificationTokens)
      .set({ consumedAt: now })
      .where(eq(emailVerificationTokens.id, record.id));

    const [verifiedUser] = await tx.update(users)
      .set({ status: 'active', emailVerifiedAt: now, updatedAt: now })
      .where(eq(users.id, user.id))
      .returning();

    await tx.update(authIdentities)
      .set({ providerEmailVerified: true })
      .where(and(
        eq(authIdentities.userId, user.id),
        eq(authIdentities.provider, 'password'),
      ));

    return verifiedUser;
  });
}

export async function createSession({ userId, tokenHash, expiresAt, userAgent, ipAddress }) {
  return getDatabase().transaction(async (tx) => {
    const [session] = await tx.insert(refreshSessions).values({
      userId,
      expiresAt,
      userAgent,
      ipAddress,
    }).returning();

    await tx.insert(refreshTokens).values({
      sessionId: session.id,
      tokenHash,
    });

    return session;
  });
}

export async function rotateSessionToken(oldTokenHash, newTokenHash, now) {
  return getDatabase().transaction(async (tx) => {
    const [tokenRecord] = await tx.select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, oldTokenHash))
      .limit(1)
      .for('update');

    if (!tokenRecord) return { status: 'invalid' };

    const [session] = await tx.select()
      .from(refreshSessions)
      .where(eq(refreshSessions.id, tokenRecord.sessionId))
      .limit(1)
      .for('update');

    if (!session) return { status: 'invalid' };

    if (tokenRecord.consumedAt) {
      if (!session.revokedAt) {
        await tx.update(refreshSessions)
          .set({ revokedAt: now })
          .where(eq(refreshSessions.id, session.id));
      }
      return { status: 'reused' };
    }

    if (session.revokedAt || session.expiresAt <= now) return { status: 'invalid' };

    const [user] = await tx.select().from(users)
      .where(and(eq(users.id, session.userId), eq(users.status, 'active')))
      .limit(1);

    if (!user) return { status: 'invalid' };

    await tx.update(refreshTokens)
      .set({ consumedAt: now })
      .where(eq(refreshTokens.id, tokenRecord.id));
    await tx.update(refreshSessions)
      .set({ lastUsedAt: now })
      .where(eq(refreshSessions.id, session.id));
    await tx.insert(refreshTokens).values({
      sessionId: session.id,
      tokenHash: newTokenHash,
    });

    return { status: 'rotated', session, user };
  });
}

export async function revokeSessionByToken(tokenHash, now) {
  return getDatabase().transaction(async (tx) => {
    const [tokenRecord] = await tx.select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1)
      .for('update');

    if (!tokenRecord) return false;

    await tx.update(refreshSessions)
      .set({ revokedAt: now })
      .where(and(eq(refreshSessions.id, tokenRecord.sessionId), isNull(refreshSessions.revokedAt)));

    return true;
  });
}

export async function createAuthFlow({ stateHash, nonceHash, intent, userId, expiresAt }) {
  const [flow] = await getDatabase().insert(authFlows).values({
    stateHash,
    nonceHash,
    intent,
    userId,
    expiresAt,
  }).returning();

  return flow;
}

export async function consumeAuthFlow(stateHash, now) {
  return getDatabase().transaction(async (tx) => {
    const [flow] = await tx.select()
      .from(authFlows)
      .where(eq(authFlows.stateHash, stateHash))
      .limit(1)
      .for('update');

    if (!flow || flow.consumedAt || flow.expiresAt <= now) return undefined;

    await tx.update(authFlows)
      .set({ consumedAt: now, nonceHash: '' })
      .where(eq(authFlows.id, flow.id));

    return flow;
  });
}

export async function findGoogleAccount(providerSubject) {
  const [account] = await getDatabase()
    .select({ user: users, identity: authIdentities })
    .from(authIdentities)
    .innerJoin(users, eq(users.id, authIdentities.userId))
    .where(and(
      eq(authIdentities.provider, 'google'),
      eq(authIdentities.providerSubject, providerSubject),
    ))
    .limit(1);

  return account;
}

export async function createGoogleAccount({ name, email, providerSubject }) {
  return getDatabase().transaction(async (tx) => {
    const [user] = await tx.insert(users).values({
      name,
      email,
      role: 'student',
      status: 'active',
      emailVerifiedAt: new Date(),
    }).returning();

    await tx.insert(authIdentities).values({
      userId: user.id,
      provider: 'google',
      providerSubject,
      providerEmail: email,
      providerEmailVerified: true,
    });

    return user;
  });
}

export async function linkGoogleIdentity(userId, { providerSubject, email }) {
  return getDatabase().transaction(async (tx) => {
    const [user] = await tx.select().from(users)
      .where(and(eq(users.id, userId), eq(users.status, 'active')))
      .limit(1)
      .for('update');

    if (!user) return { status: 'invalid_user' };

    const [existingIdentity] = await tx.select().from(authIdentities)
      .where(and(
        eq(authIdentities.provider, 'google'),
        eq(authIdentities.providerSubject, providerSubject),
      ))
      .limit(1);

    if (existingIdentity) {
      return { status: existingIdentity.userId === userId ? 'already_linked' : 'identity_in_use' };
    }

    const [linkedProvider] = await tx.select().from(authIdentities)
      .where(and(
        eq(authIdentities.userId, userId),
        eq(authIdentities.provider, 'google'),
      ))
      .limit(1);

    if (linkedProvider) return { status: 'provider_already_linked' };

    await tx.insert(authIdentities).values({
      userId,
      provider: 'google',
      providerSubject,
      providerEmail: email,
      providerEmailVerified: true,
    });

    return { status: 'linked', user };
  });
}

export async function createExchangeCode(userId, codeHash, expiresAt) {
  await getDatabase().insert(authExchangeCodes).values({ userId, codeHash, expiresAt });
}

export async function consumeExchangeCode(codeHash, now) {
  return getDatabase().transaction(async (tx) => {
    const [code] = await tx.select()
      .from(authExchangeCodes)
      .where(eq(authExchangeCodes.codeHash, codeHash))
      .limit(1)
      .for('update');

    if (!code || code.consumedAt || code.expiresAt <= now) return undefined;

    await tx.update(authExchangeCodes)
      .set({ consumedAt: now })
      .where(eq(authExchangeCodes.id, code.id));

    const [user] = await tx.select().from(users)
      .where(and(eq(users.id, code.userId), eq(users.status, 'active')))
      .limit(1);

    if (!user) return undefined;

    return user;
  });
}
