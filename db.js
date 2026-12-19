const Database = require('better-sqlite3');
const db = new Database(process.env.DB_FILE || 'board.db');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS internships (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  company TEXT NOT NULL,
  location TEXT,
  description TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  internship_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  message TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE
);`);

if (db.prepare('SELECT COUNT(*) c FROM internships').get().c === 0) {
  const ins = db.prepare(
    'INSERT INTO internships (title, company, location, description) VALUES (?, ?, ?, ?)'
  );
  ins.run('Full Stack Intern', 'Edvyro', 'Remote', 'Build web apps with Node.js and Express.');
  ins.run('Backend Intern', 'Thiranex', 'Chennai', 'Work on REST APIs and databases.');
}

module.exports = db;