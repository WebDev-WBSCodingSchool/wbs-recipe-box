import type { RequestHandler } from 'express';
import type { ZodObject } from 'zod';
import { z } from 'zod';

const validateBody =
  (zodSchema: ZodObject): RequestHandler =>
  (req, res, next) => {
    const { data, error, success } = zodSchema.safeParse(req.body);
    if (!success) {
      next(
        new Error(z.prettifyError(error), {
          cause: {
            status: 400
          }
        })
      );
    } else {
      req.body = data;
      next();
    }
  };

export default validateBody;
