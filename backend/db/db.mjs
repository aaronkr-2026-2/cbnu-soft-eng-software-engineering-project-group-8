import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error('Thiếu MONGODB_URI trong .env');

export const mongoClient = new MongoClient(uri, {
  serverSelectionTimeoutMS: 10000,
});

export async function connectDb() {
  await mongoClient.connect();
  const db = mongoClient.db(process.env.MONGODB_DB || 'studentai');
  await db.command({ ping: 1 });
  return db;
}