
import { MongoClient } from 'mongodb';

const client = new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017');
export const db = client.db(process.env.MONGODB_DB || 'second_home');

export async function connect() {
  await client.connect();
  await Promise.all([
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('sessions').createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    db.collection('applications').createIndex({ userId: 1, animalId: 1 }, { unique: true }),
    db.collection('volunteers').createIndex({ email: 1, opportunity: 1 }, { unique: true }),
    db.collection('animals').createIndex({ seedKey: 1 }, { unique: true, sparse: true })
  ]);
}

export function close() { return client.close(); }
