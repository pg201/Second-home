
import { connect, close, db } from './db.js';
import { hashPassword } from './accounts.js';

const animals = [
  ['maple', 'Maple', 'Dog', 'Golden Retriever', 3, 'Female', 'Large', 'Available', 'Maple is a friendly, easygoing companion who loves slow walks and a good game of fetch.', 'No special care reported.'],
  ['miso', 'Miso', 'Cat', 'Domestic Shorthair', 1, 'Male', 'Small', 'Available', 'Miso follows the sun from room to room and warms up with a little patience.', 'Needs a quiet space to settle in.'],
  ['olive', 'Olive', 'Dog', 'Beagle', 5, 'Female', 'Medium', 'Pending', 'Olive loves sniffing around the yard and curling up next to her favorite people.', 'Keep Olive leashed or in a secure yard.'],
  ['pepper', 'Pepper', 'Cat', 'Domestic Shorthair', 2, 'Male', 'Small', 'Adopted', 'Pepper is an outgoing cat who loves a feather wand and a sunny perch.', 'Provide scratching posts and daily play.']
];
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD;
if (!adminEmail || !adminPassword || adminPassword.length < 8) {
  throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 8 characters) in .env before seeding.');
}
try {
  await connect();
  for (const [seedKey, name, type, breed, age, gender, size, status, description, specialCare] of animals) {
    await db.collection('animals').updateOne({ seedKey }, { $setOnInsert: {
      seedKey, name, type, breed, age, gender, size, status, description, specialCare,
      photo: '/photos/' + seedKey + '.jpg', vaccinations: 'Up to date',
      spayNeuter: gender === 'Female' ? 'Spayed' : 'Neutered',
      diet: 'Standard adult ' + type.toLowerCase() + ' food', behavior: description
    } }, { upsert: true });
  }
  const result = await db.collection('users').updateOne({ email: adminEmail }, { $setOnInsert: {
    email: adminEmail, name: 'Shelter Admin', phone: '', role: 'admin', favorites: [], passwordHash: hashPassword(adminPassword)
  } }, { upsert: true });
  if (!result.upsertedCount && !await db.collection('users').findOne({ email: adminEmail, role: 'admin' })) {
    throw new Error('The configured admin email is already used by a member. Choose a different email.');
  }
  console.log('Example animals and administrator are ready.');
} finally {
  await close();
}
