require('dotenv').config();
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const db = require('./db');

const app = express();
const isTest = process.env.NODE_ENV === 'test';

app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(express.static('public'));
app.use('/api', rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  skip: () => isTest
}));
const applyLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  skip: () => isTest
});

// ---------- Admin auth ----------
function requireAdmin(req, res, next) {
  const key = String(req.get('x-admin-key') || '');
  const real = String(process.env.ADMIN_KEY || '');
  const a = Buffer.from(key);
  const b = Buffer.from(real);
  if (!real || a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ errors: ['Unauthorized'] });
  }
  next();
}

// ---------- Validation ----------
function validateInternship(b) {
  const e = [];
  if (typeof b.title !== 'string' || b.title.trim().length < 3 || b.title.length > 100) e.push('Title must be 3-100 chars');
  if (typeof b.company !== 'string' || b.company.trim().length < 2 || b.company.length > 100) e.push('Company must be 2-100 chars');
  if (b.location !== undefined && (typeof b.location !== 'string' || b.location.length > 100)) e.push('Location max 100 chars');
  if (b.description !== undefined && (typeof b.description !== 'string' || b.description.length > 1000)) e.push('Description max 1000 chars');
  return e;
}

function validateApplication(b) {
  const e = [];
  if (!Number.isInteger(b.internship_id)) e.push('Invalid internship_id');
  if (typeof b.name !== 'string' || b.name.trim().length < 2 || b.name.length > 100) e.push('Name must be 2-100 chars');
  if (typeof b.email !== 'string' || b.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(b.email)) e.push('Invalid email');
  if (b.phone !== undefined && b.phone !== '' && !/^\d{10}$/.test(b.phone)) e.push('Phone must be 10 digits');
  if (b.message !== undefined && (typeof b.message !== 'string' || b.message.length > 500)) e.push('Message max 500 chars');
  return e;
}

// ---------- Internships ----------
app.get('/api/internships', (req, res) => {
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);
  const total = db.prepare('SELECT COUNT(*) AS c FROM internships').get().c;
  const data = db.prepare('SELECT * FROM internships ORDER BY id DESC LIMIT ? OFFSET ?')
    .all(limit, (page - 1) * limit);
  res.json({ page, limit, total, data });
});

app.get('/api/internships/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM internships WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ errors: ['Not found'] });
  res.json(row);
});

app.post('/api/internships', requireAdmin, (req, res) => {
  const errors = validateInternship(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const { title, company, location = '', description = '' } = req.body;
  const info = db.prepare(
    'INSERT INTO internships (title, company, location, description) VALUES (?, ?, ?, ?)'
  ).run(title.trim(), company.trim(), location.trim(), description.trim());
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.delete('/api/internships/:id', requireAdmin, (req, res) => {
  const info = db.prepare('DELETE FROM internships WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ errors: ['Not found'] });
  res.status(204).end();
});

// ---------- Applications ----------
app.post('/api/applications', applyLimiter, (req, res) => {
  const errors = validateApplication(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const { internship_id, name, email, phone = '', message = '' } = req.body;
  const exists = db.prepare('SELECT id FROM internships WHERE id = ?').get(internship_id);
  if (!exists) return res.status(404).json({ errors: ['Internship not found'] });

  const info = db.prepare(
    'INSERT INTO applications (internship_id, name, email, phone, message) VALUES (?, ?, ?, ?, ?)'
  ).run(internship_id, name.trim(), email.trim(), phone, message.trim());
  res.status(201).json({ id: Number(info.lastInsertRowid) });
});

app.get('/api/applications', requireAdmin, (req, res) => {
  const data = db.prepare(`
    SELECT a.id, a.name, a.email, a.phone, a.message, a.created_at, i.title AS internship
    FROM applications a JOIN internships i ON i.id = a.internship_id
    ORDER BY a.id DESC
  `).all();
  res.json({ data });
});

// ---------- Errors ----------
app.use('/api', (req, res) => res.status(404).json({ errors: ['Route not found'] }));

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ errors: ['Invalid JSON'] });
  console.error(err);
  res.status(500).json({ errors: ['Server error'] });
});

module.exports = app;
if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Running on http://localhost:${port}`));
}