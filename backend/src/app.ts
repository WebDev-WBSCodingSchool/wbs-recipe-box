import express from 'express';
import { toNodeHandler } from 'better-auth/node';
import '#db';
import { PORT } from '#config';
import { errorHandler, notFoundHandler } from '#middleware';
import { auth } from './auth/auth.ts';
import collectionRouter from './collection/collection.routes.ts';
import recipesRouter from './recipes/recipes.routes.ts';

const app = express();

app.all('/api/auth/*splat', toNodeHandler(auth));
app.use(express.json());

app.use('/api/recipes', recipesRouter);
app.use('/api/collection', collectionRouter);

app.use('*splat', notFoundHandler);
app.use(errorHandler);

app.listen(PORT, error => {
  if (error) throw error;
  console.log(`\x1b[35mAPI listening at http://localhost:${PORT}\x1b[0m`);
});
