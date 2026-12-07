import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const deriveKey = promisify(scrypt);
const dummySalt = randomBytes(16).toString('hex');

export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = await deriveKey(password, salt, 64);
  return { salt, hash: hash.toString('hex') };
}

export async function verifyPassword(password, credentials) {
  const hash = await deriveKey(password, credentials?.salt || dummySalt, 64);
  const expected = credentials ? Buffer.from(credentials.hash, 'hex') : Buffer.alloc(64);
  return expected.length === hash.length && timingSafeEqual(hash, expected) && Boolean(credentials);
}

export async function createUserStore(db) {
  const users = db.collection('users');
  await users.createIndex({ email: 1 }, { unique: true });
  return {
    findByEmail: email => users.findOne({ email }),
    async create({ name, email, password }) {
      const user = { name, email, credentials: await hashPassword(password), createdAt: new Date() };
      const { insertedId } = await users.insertOne(user);
      return { ...user, _id: insertedId };
    },
  };
}

export async function connectUserStore() {
  const { connectDb } = await import('../db/db.mjs');
  return createUserStore(await connectDb());
}
