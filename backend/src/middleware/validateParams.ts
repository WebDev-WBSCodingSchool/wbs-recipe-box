import type { RequestHandler } from 'express';
import type { ZodObject } from 'zod';
import { z } from 'zod';

const validateParams =
  (zodSchema: ZodObject): RequestHandler =>
  (req, res, next) => {
    const { error, success } = zodSchema.safeParse(req.params);
    if (!success) {
      next(
        new Error(z.prettifyError(error), {
          cause: {
            status: 400
          }
        })
      );
    } else {
      next();
    }
  };

export default validateParams;
