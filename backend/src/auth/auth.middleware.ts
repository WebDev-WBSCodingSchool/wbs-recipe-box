import type { Request, RequestHandler } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from './auth.ts';

const getSessionUser = async (req: Request) => {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  return session?.user;
};

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const user = await getSessionUser(req);
  if (!user) return next(new Error('Not signed in', { cause: { status: 401 } }));
  req.user = user;
  next();
};

export const optionalAuth: RequestHandler = async (req, _res, next) => {
  const user = await getSessionUser(req);
  if (user) req.user = user;
  next();
};
