import mongoose from 'mongoose';
import { DB_NAME, MONGO_URI } from '#config';

try {
  await mongoose.connect(MONGO_URI, { dbName: DB_NAME });
  console.log('\x1b[35mMongoDB connected via Mongoose\x1b[0m');
} catch (error) {
  console.error('MongoDB connection error:', error);
  process.exit(1);
}

export const db = mongoose.connection.db!;
