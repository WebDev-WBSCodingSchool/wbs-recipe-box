import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { BETTER_AUTH_SECRET, BETTER_AUTH_URL, SPA_ORIGIN } from '#config';
import { db } from '#db';

export const auth = betterAuth({
  baseURL: BETTER_AUTH_URL,
  secret: BETTER_AUTH_SECRET,
  trustedOrigins: [SPA_ORIGIN],
  database: mongodbAdapter(db),
  emailAndPassword: { enabled: true }
});
