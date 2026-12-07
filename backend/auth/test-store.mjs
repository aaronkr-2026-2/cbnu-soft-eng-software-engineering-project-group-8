import { createUserStore } from './users.mjs';

// Collection double for HTTP tests; no connection to the developer's database.
export async function createTestStore() {
  const records = new Map();
  const store = await createUserStore({ collection: () => ({
    async createIndex() {},
    async findOne({ email }) { return records.get(email) || null; },
    async insertOne(user) {
      if (records.has(user.email)) throw Object.assign(new Error('Duplicate email'), { code: 11000 });
      const insertedId = String(records.size + 1);
      records.set(user.email, { ...user, _id: insertedId });
      return { insertedId };
    },
  }) });
  await store.create({ name: 'Test Student', email: 'student@demo.com', password: 'Student123!' });
  return store;
}
