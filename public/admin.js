let adminKey = '';

const loginForm = document.getElementById('loginForm');
const loginStatus = document.getElementById('loginStatus');
const panel = document.getElementById('panel');
const addForm = document.getElementById('addForm');
const addStatus = document.getElementById('addStatus');
const internList = document.getElementById('internList');
const appRows = document.getElementById('appRows');

function headers() {
  return { 'Content-Type': 'application/json', 'x-admin-key': adminKey };
}

async function loadApplications() {
  const res = await fetch('/api/applications', { headers: headers() });
  if (!res.ok) return false;
  const { data } = await res.json();
  appRows.textContent = '';
  data.forEach((a) => {
    const tr = document.createElement('tr');
    [a.internship, a.name, a.email, a.phone, a.message, a.created_at].forEach((v) => {
      const td = document.createElement('td');
      td.textContent = v || '';
      tr.appendChild(td);
    });
    appRows.appendChild(tr);
  });
  return true;
}

async function loadInternships() {
  const res = await fetch('/api/internships?limit=50');
  const { data } = await res.json();
  internList.textContent = '';
  data.forEach((i) => {
    const card = document.createElement('div');
    card.className = 'card';
    const h = document.createElement('h3');
    h.textContent = `${i.title} - ${i.company}`;
    const del = document.createElement('button');
    del.className = 'danger';
    del.textContent = 'Delete';
    del.addEventListener('click', async () => {
      if (!window.confirm('Delete this internship and its applications?')) return;
      const r = await fetch(`/api/internships/${i.id}`, { method: 'DELETE', headers: headers() });
      if (r.ok) {
        loadInternships();
        loadApplications();
      }
    });
    card.append(h, del);
    internList.appendChild(card);
  });
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  adminKey = document.getElementById('adminKey').value;
  const ok = await loadApplications();
  if (!ok) {
    adminKey = '';
    loginStatus.textContent = 'Wrong admin key';
    return;
  }
  loginForm.hidden = true;
  panel.hidden = false;
  loadInternships();
});

addForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await fetch('/api/internships', {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({
      title: document.getElementById('title').value,
      company: document.getElementById('company').value,
      location: document.getElementById('location').value,
      description: document.getElementById('description').value
    })
  });
  const data = await res.json();
  if (res.ok) {
    addStatus.textContent = 'Added!';
    addForm.reset();
    loadInternships();
  } else {
    addStatus.textContent = (data.errors || ['Failed']).join(', ');
  }
});