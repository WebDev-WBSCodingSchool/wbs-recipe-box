import { z } from 'zod';

const envSchema = z.object({
  MONGO_URI: z.url({ protocol: /mongodb/ }),
  DB_NAME: z.string().default('recipe-box'),
  PORT: z.coerce.number().int().default(3000),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  SPA_ORIGIN: z.url().default('http://localhost:5173')
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid environment variables:\n', z.prettifyError(parsedEnv.error));
  process.exit(1);
}

export const { BETTER_AUTH_SECRET, BETTER_AUTH_URL, DB_NAME, MONGO_URI, PORT, SPA_ORIGIN } = parsedEnv.data;
