import { and, eq } from 'drizzle-orm';
import { getDatabase } from '../../database/index.js';
import { users } from '../../database/schema.js';
import { AppError } from '../../utils/app-error.js';

export async function requireActiveAdministrator(req, _res, next) {
  try {
    const [user] = await getDatabase().select({ id: users.id })
      .from(users)
      .where(and(
        eq(users.id, req.auth.id),
        eq(users.role, 'administrator'),
        eq(users.status, 'active'),
      ))
      .limit(1);

    if (!user) {
      next(new AppError(403, 'ADMINISTRATOR_REQUIRED', 'An active administrator account is required'));
      return;
    }

    req.auth.role = 'administrator';
    next();
  } catch (error) {
    next(error);
  }
}
