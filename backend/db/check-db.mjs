import { connectDb, mongoClient } from './db.mjs';

try {
  await connectDb();
  console.log('Kết nối MongoDB thành công!');
} catch (error) {
  console.error('Kết nối thất bại:', error.message);
  process.exitCode = 1;
} finally {
  await mongoClient.close();
}