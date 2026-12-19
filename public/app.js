const list = document.getElementById('list');
const loading = document.getElementById('loading');
const form = document.getElementById('appForm');
const statusEl = document.getElementById('status');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const pageInfo = document.getElementById('pageInfo');

let page = 1;
const limit = 5;

async function loadInternships() {
  loading.hidden = false;
  try {
    const res = await fetch(`/api/internships?page=${page}&limit=${limit}`);
    if (!res.ok) throw new Error('Failed to load');
    const { data, total } = await res.json();
    list.textContent = '';

    if (data.length === 0) {
      list.textContent = 'No internships available.';
    }

    data.forEach((i) => {
      const card = document.createElement('div');
      card.className = 'card';

      const h = document.createElement('h3');
      h.textContent = i.title;

      const company = document.createElement('p');
      company.textContent = `${i.company}${i.location ? ' - ' + i.location : ''}`;

      const desc = document.createElement('p');
      desc.textContent = i.description || '';

      const btn = document.createElement('button');
      btn.textContent = 'Apply';
      btn.addEventListener('click', () => {
        form.hidden = false;
        document.getElementById('internshipId').value = i.id;
        document.getElementById('formTitle').textContent = `Apply: ${i.title}`;
        statusEl.textContent = '';
        form.scrollIntoView({ behavior: 'smooth' });
      });

      card.append(h, company, desc, btn);
      list.appendChild(card);
    });

    const pages = Math.max(Math.ceil(total / limit), 1);
    pageInfo.textContent = `Page ${page} of ${pages}`;
    prevBtn.disabled = page <= 1;
    nextBtn.disabled = page >= pages;
  } catch (err) {
    list.textContent = 'Could not load internships. Please try again.';
  } finally {
    loading.hidden = true;
  }
}

prevBtn.addEventListener('click', () => { page--; loadInternships(); });
nextBtn.addEventListener('click', () => { page++; loadInternships(); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  statusEl.textContent = 'Submitting...';
  try {
    const res = await fetch('/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        internship_id: Number(document.getElementById('internshipId').value),
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        message: document.getElementById('message').value
      })
    });
    const data = await res.json();
    if (res.ok) {
      statusEl.textContent = 'Applied successfully!';
      form.reset();
    } else {
      statusEl.textContent = (data.errors || ['Something went wrong']).join(', ');
    }
  } catch (err) {
    statusEl.textContent = 'Network error. Please try again.';
  }
});

loadInternships();