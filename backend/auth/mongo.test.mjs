import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createUserStore, verifyPassword } from './users.mjs';

test('MongoDB persists accounts and enforces unique email under concurrent registration', { skip: !process.env.MONGODB_URI }, async () => {
  const { connectDb, mongoClient } = await import('../db/db.mjs');
  const db = await connectDb();
  // Only this run's isolated collection is created and removed.
  const collection = db.collection(`auth_test_${randomUUID().replaceAll('-', '')}`);
  try {
    const isolatedDb = { collection: () => collection };
    const store = await createUserStore(isolatedDb);
    const account = { name: 'Integration Test', email: 'test@example.com', password: 'TestPassword123!' };
    const results = await Promise.allSettled([store.create(account), store.create(account)]);
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(results.find(result => result.status === 'rejected').reason.code, 11000);
    const restored = await createUserStore(isolatedDb);
    const user = await restored.findByEmail(account.email);
    assert.equal(user.name, account.name);
    assert.equal(user.password, undefined);
    assert.equal(await verifyPassword(account.password, user.credentials), true);
    assert.equal(await verifyPassword('wrong', user.credentials), false);
  } finally {
    await collection.drop().catch(error => { if (error.code !== 26) throw error; });
    await mongoClient.close();
  }
});
