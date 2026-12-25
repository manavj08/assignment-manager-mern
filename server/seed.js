// Loads fictional demo data. Refuses to run on a non-empty database unless --force is given.
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');
const Notification = require('./models/Notification');
const AuditLog = require('./models/AuditLog');

const day = 24 * 60 * 60 * 1000;
const at = (d) => new Date(Date.now() + d * day);

(async () => {
  await connectDB(process.env.MONGO_URI);
  if ((await User.countDocuments()) > 0 && !process.argv.includes('--force')) {
    console.log('Database already has data. Use "npm run seed -- --force" to wipe and reseed.');
    return mongoose.disconnect();
  }
  await Promise.all([User, Assignment, Submission, Notification, AuditLog].map((m) => m.deleteMany({})));

  const [f1, f2] = await User.create([
    { name: 'Prof. Meera Kulkarni', email: 'faculty@example.com', password: 'Faculty@123', role: 'faculty' },
    { name: 'Prof. Rahul Deshmukh', email: 'faculty2@example.com', password: 'Faculty@123', role: 'faculty' },
  ]);
  const students = await User.create(
    ['Aarav Patil', 'Diya Sharma', 'Kabir Joshi', 'Isha Kulkarni', 'Rohan More', 'Sneha Pawar'].map((name, i) => ({
      name, email: `student${i + 1}@example.com`, password: 'Student@123', role: 'student',
    }))
  );

  const [a1, a2, a3, a4, a5] = await Assignment.create([
    { title: 'Responsive Web Design', subject: 'Web Technologies', description: 'Build a responsive multi-page website using HTML5, CSS Grid and Flexbox. Submit a ZIP of the project or a text summary with the hosted link.', dueDate: at(-3), maxMarks: 20, createdBy: f1._id },
    { title: 'JavaScript Array Methods', subject: 'JavaScript', description: 'Solve ten problems using map, filter and reduce. Explain the approach for each solution in your own words.', dueDate: at(4), maxMarks: 10, createdBy: f1._id },
    { title: 'REST API with Express', subject: 'Node.js', description: 'Create a CRUD REST API for a library system using Express and Mongoose. Include screenshots of Postman tests.', dueDate: at(9), maxMarks: 25, createdBy: f1._id },
    { title: 'React Components Practical', subject: 'React', description: 'Build a small React app that uses props, useState, useEffect and React Router. Explain component structure.', dueDate: at(14), maxMarks: 20, createdBy: f2._id },
    { title: 'MongoDB Schema Design (Draft)', subject: 'MongoDB', description: 'Design collections for a hotel booking system and justify embedding versus referencing.', dueDate: at(20), maxMarks: 15, status: 'draft', createdBy: f1._id },
  ]);

  const mk = (a, s, text, marks, feedback, late = false) => ({
    assignment: a._id, student: s._id, text, isLate: late, submittedAt: at(-4),
    ...(marks !== null ? { marks, feedback, gradedAt: new Date(), gradedBy: a.createdBy } : {}),
  });
  await Submission.create([
    mk(a1, students[0], 'Hosted at https://example.com/aarav-portfolio. Used CSS Grid for layout and media queries for mobile.', 18, 'Great layout. Add alt text to images.'),
    mk(a1, students[1], 'Portfolio site with three pages and a contact form validated in JavaScript.', 16, 'Good work, improve colour contrast.'),
    mk(a1, students[2], 'Submitted a day late because of exams. Single page site with Flexbox navigation.', 12, 'Late submission. Layout is basic.', true),
    mk(a1, students[3], 'Responsive blog template with dark mode toggle.', null),
    mk(a2, students[0], 'Used reduce to build a frequency map and filter for even numbers.', null),
  ]);

  const published = [a1, a2, a3, a4];
  await Notification.insertMany(
    students.flatMap((s) => published.map((a) => ({ user: s._id, message: `New assignment: ${a.title} (${a.subject})`, link: `/assignments/${a._id}` })))
  );
  await Notification.insertMany([
    { user: students[0]._id, message: `Your "${a1.title}" was graded: 18/20`, link: `/assignments/${a1._id}` },
    { user: f1._id, message: `${students[3].name} submitted "${a1.title}"`, link: `/assignments/${a1._id}` },
  ]);
  await AuditLog.insertMany([
    { actor: f1._id, actorName: f1.name, action: 'create', entity: 'assignment', entityId: String(a1._id), details: `Created "${a1.title}"` },
    { actor: f1._id, actorName: f1.name, action: 'grade', entity: 'submission', entityId: 'seed', details: `Graded "${a1.title}" for ${students[0].name}` },
    { actor: students[0]._id, actorName: students[0].name, action: 'submit', entity: 'submission', entityId: 'seed', details: `"${a2.title}"` },
  ]);

  console.log('Seed complete.');
  console.log('Faculty : faculty@example.com / Faculty@123  (also faculty2@example.com)');
  console.log('Students: student1@example.com ... student6@example.com / Student@123');
  await mongoose.disconnect();
})().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
