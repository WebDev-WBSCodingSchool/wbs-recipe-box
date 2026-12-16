import express from 'express';
import { errorHandler, notFoundHandler } from '#middleware';

const app = express();
const port = process.env.PORT || '3000';

app.use(express.json());

// Mount your feature routers here, for example: app.use('/users', userRoutes);
app.use('*splat', notFoundHandler);
app.use(errorHandler);

app.listen(port, error => {
  if (error) throw error;
  console.log(`\x1b[35mExample app listening at http://localhost:${port}\x1b[0m`);
});
