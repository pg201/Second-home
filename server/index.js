
import express from 'express';
import { ObjectId } from 'mongodb';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { connect, db } from './db.js';
import { hashPassword, verifyPassword, tokenHash } from './accounts.js';
import { opportunities, adoptionStatuses, reviewStatuses, types, sizes, genders } from './data.js';

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
const collection = name => db.collection(name);
const sessionCookie = { httpOnly: true, sameSite: 'lax', secure: process.env.SECURE_COOKIE === 'true', path: '/' };
const sessionLength = 7 * 24 * 60 * 60 * 1000;

function fail(status, message) { throw Object.assign(new Error(message), { status }); }
function id(value) {
  if (!ObjectId.isValid(value)) fail(404, 'Record not found.');
  return new ObjectId(value);
}
function field(body, key, max = 120, required = true) {
  const value = typeof body?.[key] === 'string' ? body[key].trim() : '';
  if ((required && !value) || value.length > max) fail(400, 'Check the ' + key + ' field.');
  return value;
}
function choice(value, options) {
  if (!options.includes(value)) fail(400, 'Choose a valid option.');
  return value;
}
function email(body) {
  const value = field(body, 'email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) fail(400, 'Enter a valid email address.');
  return value;
}
function password(body) {
  const value = body?.password;
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) fail(400, 'Use a password of 8–128 characters.');
  return value;
}
function publicUser(user) {
  const { _id, name, email, phone, role, favorites } = user;
  return { _id, name, email, phone, role, favorites };
}
async function startSession(req, res, user) {
  if (req.sessionId) await collection('sessions').deleteOne({ _id: req.sessionId });
  const token = randomBytes(32).toString('hex');
  await collection('sessions').insertOne({ _id: tokenHash(token), userId: user._id, expires: new Date(Date.now() + sessionLength) });
  res.cookie('shelter_session', token, { ...sessionCookie, maxAge: sessionLength }).json(publicUser(user));
}
app.use('/api', async (req, res, next) => {
  const origin = req.get('origin');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin && new URL(origin).host !== req.get('host') && origin !== process.env.APP_ORIGIN) {
    fail(403, 'Request origin is not allowed.');
  }
  const match = req.get('cookie')?.match(/(?:^|;\s*)shelter_session=([a-f0-9]{64})(?:;|$)/);
  if (match) {
    req.sessionId = tokenHash(match[1]);
    const session = await collection('sessions').findOne({ _id: req.sessionId, expires: { $gt: new Date() } });
    if (session) req.user = await collection('users').findOne({ _id: session.userId });
  }
  next();
});
function signedIn(req, res, next) {
  if (!req.user) fail(401, 'Sign in to continue.');
  next();
}
function admin(req, res, next) {
  if (req.user.role !== 'admin') fail(403, 'Administrator access required.');
  next();
}

app.post('/api/register', async (req, res) => {
  const user = { name: field(req.body, 'name'), email: email(req.body), phone: '', passwordHash: hashPassword(password(req.body)), role: 'member', favorites: [] };
  user._id = (await collection('users').insertOne(user)).insertedId;
  await startSession(req, res.status(201), user);
});
app.post('/api/login', async (req, res) => {
  const user = await collection('users').findOne({ email: email(req.body) });
  const supplied = password(req.body);
  const stored = user?.passwordHash || '00000000000000000000000000000000:' + '0'.repeat(128);
  if (!verifyPassword(supplied, stored) || !user) fail(401, 'Email or password is incorrect.');
  await startSession(req, res, user);
});
app.post('/api/logout', async (req, res) => {
  if (req.sessionId) await collection('sessions').deleteOne({ _id: req.sessionId });
  res.clearCookie('shelter_session', sessionCookie).json({ ok: true });
});
app.get('/api/me', (req, res) => res.json(req.user ? publicUser(req.user) : null));
app.patch('/api/me', signedIn, async (req, res) => {
  const updates = { name: field(req.body, 'name'), email: email(req.body), phone: field(req.body, 'phone', 40, false) };
  const updated = await collection('users').findOneAndUpdate({ _id: req.user._id }, { $set: updates }, { returnDocument: 'after' });
  res.json(publicUser(updated));
});

app.get('/api/animals', async (req, res) => res.json(await collection('animals').find().sort({ name: 1 }).toArray()));
app.put('/api/favorites/:id', signedIn, async (req, res) => {
  const animalId = id(req.params.id);
  if (typeof req.body?.saved !== 'boolean') fail(400, 'Specify whether to save this animal.');
  if (req.body.saved && !await collection('animals').findOne({ _id: animalId })) fail(404, 'Animal not found.');
  const update = req.body.saved ? { $addToSet: { favorites: animalId } } : { $pull: { favorites: animalId } };
  res.json(publicUser(await collection('users').findOneAndUpdate({ _id: req.user._id }, update, { returnDocument: 'after' })));
});
app.get('/api/applications', signedIn, async (req, res) => {
  res.json(await collection('applications').find({ userId: req.user._id }).sort({ createdAt: -1 }).toArray());
});
app.post('/api/applications', signedIn, async (req, res) => {
  const animal = await collection('animals').findOne({ _id: id(req.body?.animalId) });
  if (!animal) fail(404, 'Animal not found.');
  if (animal.status !== 'Available') fail(409, 'This animal is currently unavailable for applications.');
  const data = {
    userId: req.user._id, animalId: animal._id, animalName: animal.name,
    name: field(req.body, 'name'), email: email(req.body), phone: field(req.body, 'phone', 40),
    livingSituation: field(req.body, 'livingSituation', 2000), experience: field(req.body, 'experience', 2000),
    status: 'Submitted', createdAt: new Date()
  };
  await collection('applications').insertOne(data);
  res.status(201).json(data);
});
app.get('/api/opportunities', (req, res) => res.json(opportunities));
app.post('/api/volunteers', async (req, res) => {
  const option = opportunities.find(item => item.id === req.body?.opportunity);
  if (!option) fail(400, 'Choose a volunteer opportunity.');
  await collection('volunteers').insertOne({
    name: field(req.body, 'name'), email: email(req.body), phone: field(req.body, 'phone', 40),
    opportunity: option.id, opportunityTitle: option.title, availability: field(req.body, 'availability', 1000),
    experience: field(req.body, 'experience', 2000, false), status: 'Submitted', createdAt: new Date()
  });
  res.status(201).json({ ok: true });
});
app.post('/api/messages', async (req, res) => {
  const animalId = field(req.body, 'animalId', 24, false);
  const animal = animalId ? await collection('animals').findOne({ _id: id(animalId) }) : null;
  if (animalId && !animal) fail(404, 'Animal not found.');
  await collection('messages').insertOne({
    name: field(req.body, 'name'), email: email(req.body), animalName: animal?.name,
    message: field(req.body, 'message', 3000), status: 'Unread', createdAt: new Date()
  });
  res.status(201).json({ ok: true });
});

app.use('/api/admin', signedIn, admin);
function animalInput(body) {
  const ageText = field(body, 'age', 6);
  const age = Number(ageText);
  if (!/^\d+(\.\d+)?$/.test(ageText) || age > 100) fail(400, 'Enter an age from 0 to 100.');
  const photo = field(body, 'photo', 500);
  if (!/^https:\/\/[^\s]+$/i.test(photo) && !/^\/photos\/[\w.-]+$/.test(photo)) fail(400, 'Use an HTTPS photo URL or a bundled photo path.');
  return {
    name: field(body, 'name'), type: choice(body.type, types), breed: field(body, 'breed'), age,
    gender: choice(body.gender, genders), size: choice(body.size, sizes), status: choice(body.status, adoptionStatuses),
    photo, description: field(body, 'description', 3000), vaccinations: field(body, 'vaccinations', 500, false),
    spayNeuter: field(body, 'spayNeuter', 500, false), diet: field(body, 'diet', 1000, false),
    behavior: field(body, 'behavior', 1000, false), specialCare: field(body, 'specialCare', 1000, false)
  };
}
app.post('/api/admin/animals', async (req, res) => {
  const data = animalInput(req.body);
  await collection('animals').insertOne(data);
  res.status(201).json(data);
});
app.put('/api/admin/animals/:id', async (req, res) => {
  const animal = await collection('animals').findOneAndUpdate({ _id: id(req.params.id) }, { $set: animalInput(req.body) }, { returnDocument: 'after' });
  if (!animal) fail(404, 'Animal not found.');
  res.json(animal);
});
app.delete('/api/admin/animals/:id', async (req, res) => {
  const result = await collection('animals').deleteOne({ _id: id(req.params.id) });
  if (!result.deletedCount) fail(404, 'Animal not found.');
  // Applications retain the name as submitted even after a profile is removed.
  res.json({ ok: true });
});
const queues = {
  applications: reviewStatuses,
  volunteers: reviewStatuses,
  messages: ['Unread', 'Read', 'Resolved']
};
app.get('/api/admin/:queue', async (req, res) => {
  const { queue } = req.params;
  if (!Object.hasOwn(queues, queue)) fail(404, 'Queue not found.');
  res.json(await collection(queue).find().sort({ createdAt: -1 }).toArray());
});
app.patch('/api/admin/:queue/:id', async (req, res) => {
  const { queue } = req.params;
  if (!Object.hasOwn(queues, queue)) fail(404, 'Queue not found.');
  const row = await collection(queue).findOneAndUpdate({ _id: id(req.params.id) }, {
    $set: { status: choice(req.body?.status, queues[queue]) }
  }, { returnDocument: 'after' });
  if (!row) fail(404, 'Record not found.');
  res.json(row);
});

app.use('/api', (req, res) => res.status(404).json({ error: 'API route not found.' }));
const buildDirectory = fileURLToPath(new URL('../dist/', import.meta.url));
app.use(express.static(buildDirectory));
app.get('/{*path}', (req, res) => res.sendFile('index.html', { root: buildDirectory }));
app.use((error, req, res, next) => {
  if (error.code === 11000) return res.status(409).json({ error: 'A record with those details already exists.' });
  const status = error.status || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong. Try again.' : error.message });
});

await connect();
app.listen(Number(process.env.PORT || 3000), () => console.log('Second Home API is ready.'));
