import 'dotenv/config';
import { closeDatabase } from '../src/database/index.js';
import * as repository from '../src/modules/admin/admin.repository.js';

function argument(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const email = argument('--email')?.trim().toLowerCase();
const confirmation = argument('--confirm-email')?.trim().toLowerCase();
if (!email || email !== confirmation || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error('Usage: npm run admin:promote -- --email <verified-google-email> --confirm-email <same-email>');
  process.exitCode = 2;
} else {
  try {
    const result = await repository.promoteGoogleStudentByEmail({ email });
    if (result.status === 'verified_google_account_not_found') {
      console.error('No active account with this verified Google email was found. Sign in with Google first.');
      process.exitCode = 1;
    } else if (result.status === 'already_administrator') {
      console.log('ADMIN_PROMOTION_STATUS=ALREADY_ADMINISTRATOR');
    } else {
      console.log('ADMIN_PROMOTION_STATUS=PROMOTED');
    }
  } catch {
    console.error('Admin promotion failed. Check database availability and migration status.');
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}
