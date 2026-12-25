// Integration tests. Need a running MongoDB (default: local). Uses a separate test database that is dropped afterwards.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-value-for-jest-only';
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');

const TEST_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/assignment_manager_test';
const pw = 'Passw0rdTest';
let faculty, student, student2, other, assignmentId, submissionId;
const auth = (t) => ({ Authorization: `Bearer ${t}` });
const future = () => new Date(Date.now() + 5 * 86400000).toISOString();
const body = (o = {}) => ({ title: 'Test Assignment', subject: 'Testing', description: 'Write about testing in detail.', dueDate: future(), maxMarks: 20, ...o });

beforeAll(async () => {
  await mongoose.connect(TEST_URI);
  await mongoose.connection.dropDatabase();
  await User.syncIndexes();
  await User.create({ name: 'Fac One', email: 'f1@test.com', password: pw, role: 'faculty' });
  await User.create({ name: 'Fac Two', email: 'f2@test.com', password: pw, role: 'faculty' });
  const login = async (email) => (await request(app).post('/api/auth/login').send({ email, password: pw })).body.token;
  faculty = await login('f1@test.com');
  other = await login('f2@test.com');
  const reg = await request(app).post('/api/auth/register').send({ name: 'Stu One', email: 's1@test.com', password: pw });
  student = reg.body.token;
  student2 = (await request(app).post('/api/auth/register').send({ name: 'Stu Two', email: 's2@test.com', password: pw })).body.token;
});
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

describe('auth', () => {
  test('register ignores a requested role and creates a student', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'Sneaky', email: 'sn@test.com', password: pw, role: 'faculty' });
    expect(r.status).toBe(201);
    expect(r.body.user.role).toBe('student');
  });
  test('weak password rejected', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'Weak', email: 'w@test.com', password: 'short' });
    expect(r.status).toBe(400);
  });
  test('duplicate email rejected', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'Dup', email: 's1@test.com', password: pw });
    expect(r.status).toBe(409);
  });
  test('wrong password gives 401', async () => {
    expect((await request(app).post('/api/auth/login').send({ email: 's1@test.com', password: 'nope12345' })).status).toBe(401);
  });
  test('protected route without token gives 401', async () => {
    expect((await request(app).get('/api/assignments')).status).toBe(401);
  });
  test('password is stored hashed', async () => {
    const u = await User.findOne({ email: 's1@test.com' }).select('+password');
    expect(u.password).not.toBe(pw);
  });
  test('student cannot create faculty; faculty can', async () => {
    const data = { name: 'New Fac', email: 'nf@test.com', password: pw };
    expect((await request(app).post('/api/auth/faculty').set(auth(student)).send(data)).status).toBe(403);
    expect((await request(app).post('/api/auth/faculty').set(auth(faculty)).send(data)).status).toBe(201);
  });
});

describe('assignments', () => {
  test('student cannot create', async () => {
    expect((await request(app).post('/api/assignments').set(auth(student)).send(body())).status).toBe(403);
  });
  test('validation errors', async () => {
    const r = await request(app).post('/api/assignments').set(auth(faculty)).send(body({ title: 'x', maxMarks: 0, dueDate: '2000-01-01' }));
    expect(r.status).toBe(400);
  });
  test('faculty creates; students are notified', async () => {
    const r = await request(app).post('/api/assignments').set(auth(faculty)).send(body());
    expect(r.status).toBe(201);
    assignmentId = r.body.assignment._id;
    const n = await request(app).get('/api/notifications').set(auth(student));
    expect(n.body.unread).toBeGreaterThan(0);
  });
  test('student sees it as pending; search works', async () => {
    const r = await request(app).get('/api/assignments?q=testing&status=pending').set(auth(student));
    expect(r.body.items.length).toBe(1);
    expect(r.body.items[0].myStatus).toBe('pending');
    expect((await request(app).get('/api/assignments?q=zzzz').set(auth(student))).body.items.length).toBe(0);
  });
  test('draft assignments are hidden from students', async () => {
    const d = await request(app).post('/api/assignments').set(auth(faculty)).send(body({ title: 'Hidden Draft', status: 'draft' }));
    expect((await request(app).get(`/api/assignments/${d.body.assignment._id}`).set(auth(student))).status).toBe(404);
  });
  test('another faculty cannot edit or delete', async () => {
    expect((await request(app).put(`/api/assignments/${assignmentId}`).set(auth(other)).send(body())).status).toBe(403);
    expect((await request(app).delete(`/api/assignments/${assignmentId}`).set(auth(other))).status).toBe(403);
  });
  test('invalid id gives 404', async () => {
    expect((await request(app).get('/api/assignments/not-an-id').set(auth(faculty))).status).toBe(404);
  });
});

describe('submissions and grading', () => {
  test('student submits text', async () => {
    const r = await request(app).post(`/api/assignments/${assignmentId}/submission`).set(auth(student)).field('text', 'My answer');
    expect(r.status).toBe(201);
    submissionId = r.body.submission._id;
  });
  test('resubmission updates the same record (no duplicates)', async () => {
    const r = await request(app).post(`/api/assignments/${assignmentId}/submission`).set(auth(student)).field('text', 'Better answer');
    expect(r.status).toBe(200);
    expect(r.body.submission._id).toBe(submissionId);
  });
  test('empty submission rejected', async () => {
    expect((await request(app).post(`/api/assignments/${assignmentId}/submission`).set(auth(student2))).status).toBe(400);
  });
  test('disallowed file type rejected', async () => {
    const r = await request(app).post(`/api/assignments/${assignmentId}/submission`).set(auth(student2)).attach('file', Buffer.from('x'), 'virus.exe');
    expect(r.status).toBe(400);
  });
  test('allowed file accepted and downloadable by owner only', async () => {
    const r = await request(app).post(`/api/assignments/${assignmentId}/submission`).set(auth(student2)).attach('file', Buffer.from('%PDF-1.4 test'), 'work.pdf');
    expect(r.status).toBe(201);
    const id = r.body.submission._id;
    expect(r.body.submission.file.storedName).toBeUndefined();
    expect((await request(app).get(`/api/submissions/${id}/file`).set(auth(student2))).status).toBe(200);
    expect((await request(app).get(`/api/submissions/${id}/file`).set(auth(student))).status).toBe(403);
    expect((await request(app).get(`/api/submissions/${id}/file`).set(auth(faculty))).status).toBe(200);
    expect((await request(app).get(`/api/submissions/${id}/file`).set(auth(other))).status).toBe(403);
  });
  test('faculty sees submissions and pending students', async () => {
    const r = await request(app).get(`/api/assignments/${assignmentId}/submissions`).set(auth(faculty));
    expect(r.status).toBe(200);
    expect(r.body.submissions.length).toBe(2);
  });
  test('student cannot view submissions list or grade', async () => {
    expect((await request(app).get(`/api/assignments/${assignmentId}/submissions`).set(auth(student))).status).toBe(403);
    expect((await request(app).put(`/api/submissions/${submissionId}/grade`).set(auth(student)).send({ marks: 20 })).status).toBe(403);
  });
  test('marks above maximum rejected; other faculty blocked', async () => {
    expect((await request(app).put(`/api/submissions/${submissionId}/grade`).set(auth(faculty)).send({ marks: 21 })).status).toBe(400);
    expect((await request(app).put(`/api/submissions/${submissionId}/grade`).set(auth(other)).send({ marks: 10 })).status).toBe(403);
  });
  test('faculty grades; student sees result and cannot resubmit', async () => {
    expect((await request(app).put(`/api/submissions/${submissionId}/grade`).set(auth(faculty)).send({ marks: 17, feedback: 'Well done' })).status).toBe(200);
    const d = await request(app).get(`/api/assignments/${assignmentId}`).set(auth(student));
    expect(d.body.myStatus).toBe('graded');
    expect(d.body.mySubmission.marks).toBe(17);
    expect((await request(app).post(`/api/assignments/${assignmentId}/submission`).set(auth(student)).field('text', 'again')).status).toBe(400);
  });
  test('CSV export works for owner only', async () => {
    const ok = await request(app).get(`/api/assignments/${assignmentId}/submissions/export`).set(auth(faculty));
    expect(ok.status).toBe(200);
    expect(ok.headers['content-type']).toMatch(/text\/csv/);
    expect(ok.text).toContain('Stu One');
    expect((await request(app).get(`/api/assignments/${assignmentId}/submissions/export`).set(auth(other))).status).toBe(403);
  });
});

describe('dashboard, audit, delete', () => {
  test('dashboards', async () => {
    const s = await request(app).get('/api/dashboard').set(auth(student));
    expect(s.body.stats.graded).toBe(1);
    const f = await request(app).get('/api/dashboard').set(auth(faculty));
    expect(f.body.stats.submissions).toBe(2);
  });
  test('audit log is faculty only and has entries', async () => {
    expect((await request(app).get('/api/audit').set(auth(student))).status).toBe(403);
    expect((await request(app).get('/api/audit').set(auth(faculty))).body.total).toBeGreaterThan(0);
  });
  test('owner deletes assignment and its submissions', async () => {
    expect((await request(app).delete(`/api/assignments/${assignmentId}`).set(auth(faculty))).status).toBe(200);
    expect((await request(app).get(`/api/assignments/${assignmentId}`).set(auth(faculty))).status).toBe(404);
  });
});
