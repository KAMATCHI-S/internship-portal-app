process.env.DB_FILE = ':memory:';
process.env.NODE_ENV = 'test';
process.env.ADMIN_KEY = 'test-key';

const request = require('supertest');
const app = require('../server');

const validApp = () => ({
  internship_id: 1,
  name: 'Kamatchi',
  email: 'k@example.com',
  phone: '9876543210',
  message: 'Interested'
});

describe('internships', () => {
  test('list with pagination', async () => {
    const r = await request(app).get('/api/internships?page=1&limit=1');
    expect(r.status).toBe(200);
    expect(r.body.data.length).toBeLessThanOrEqual(1);
  });

  test('unknown id -> 404', async () => {
    const r = await request(app).get('/api/internships/99999');
    expect(r.status).toBe(404);
  });

  test('create without admin key -> 401', async () => {
    const r = await request(app).post('/api/internships')
      .send({ title: 'Test Intern', company: 'ABC' });
    expect(r.status).toBe(401);
  });

  test('create with admin key -> 201', async () => {
    const r = await request(app).post('/api/internships')
      .set('x-admin-key', 'test-key')
      .send({ title: 'Test Intern', company: 'ABC' });
    expect(r.status).toBe(201);
  });

  test('invalid internship data -> 400', async () => {
    const r = await request(app).post('/api/internships')
      .set('x-admin-key', 'test-key')
      .send({ title: 'x' });
    expect(r.status).toBe(400);
  });

  test('delete without admin key -> 401', async () => {
    const r = await request(app).delete('/api/internships/1');
    expect(r.status).toBe(401);
  });
});

describe('applications', () => {
  test('valid application -> 201', async () => {
    const r = await request(app).post('/api/applications').send(validApp());
    expect(r.status).toBe(201);
  });

  test('invalid email -> 400', async () => {
    const r = await request(app).post('/api/applications')
      .send({ ...validApp(), email: 'bad' });
    expect(r.status).toBe(400);
  });

  test('invalid phone -> 400', async () => {
    const r = await request(app).post('/api/applications')
      .send({ ...validApp(), phone: 'abc' });
    expect(r.status).toBe(400);
  });

  test('unknown internship -> 404', async () => {
    const r = await request(app).post('/api/applications')
      .send({ ...validApp(), internship_id: 99999 });
    expect(r.status).toBe(404);
  });

  test('SQL injection string is stored safely', async () => {
    const r = await request(app).post('/api/applications')
      .send({ ...validApp(), name: "Robert'); DROP TABLE applications;--" });
    expect(r.status).toBe(201);
  });

  test('list applications without key -> 401', async () => {
    const r = await request(app).get('/api/applications');
    expect(r.status).toBe(401);
  });

  test('list applications with key -> 200', async () => {
    const r = await request(app).get('/api/applications')
      .set('x-admin-key', 'test-key');
    expect(r.status).toBe(200);
    expect(Array.isArray(r.body.data)).toBe(true);
  });
});