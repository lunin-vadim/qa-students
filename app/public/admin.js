'use strict';

(function () {
  const cfg = window.APP_CONFIG || { version: '?' };
  const $ = (id) => document.querySelector(`[data-testid="${id}"]`);
  $('version').textContent = cfg.version;

  const login = document.getElementById('login');
  const panel = document.getElementById('panel');
  const tbody = document.querySelector('[data-testid="bookings"] tbody');

  function setSession(token, user) {
    document.cookie = `token=${token}; path=/; SameSite=Lax`;
    sessionStorage.setItem('user', user);
  }

  function clearSession() {
    document.cookie = 'token=; path=/; max-age=0';
    sessionStorage.removeItem('user');
  }

  async function loadBookings() {
    const ids = await (await fetch('/booking')).json();
    tbody.innerHTML = '';
    for (const { bookingid } of ids) {
      const b = await (await fetch(`/booking/${bookingid}`)).json();
      const tr = document.createElement('tr');
      tr.dataset.testid = `booking-${bookingid}`;
      const cells = [
        bookingid,
        `${b.firstname} ${b.lastname}`,
        b.phone,
        `${b.bookingdates.checkin} — ${b.bookingdates.checkout}`,
        `${b.totalprice} BYN`,
      ];
      cells.forEach((c) => {
        const td = document.createElement('td');
        td.textContent = c;
        tr.appendChild(td);
      });
      const td = document.createElement('td');
      const btn = document.createElement('button');
      btn.textContent = 'Отменить';
      btn.className = 'small';
      btn.dataset.testid = `delete-${bookingid}`;
      btn.addEventListener('click', async () => {
        const res = await fetch(`/booking/${bookingid}`, { method: 'DELETE' });
        const errEl = $('admin-error');
        errEl.hidden = res.status !== 403;
        errEl.textContent = 'Это не ваша бронь: отменить её может только admin';
        await loadBookings();
      });
      td.appendChild(btn);
      tr.appendChild(td);
      tbody.appendChild(tr);
    }
  }

  function showPanel(user) {
    login.hidden = true;
    panel.hidden = false;
    $('who').textContent = user;
    loadBookings();
  }

  login.addEventListener('submit', async (e) => {
    e.preventDefault();
    const res = await fetch('/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: login.username.value, password: login.password.value }),
    });
    const body = await res.json();
    if (!body.token) {
      $('login-error').hidden = false;
      return;
    }
    setSession(body.token, login.username.value);
    showPanel(login.username.value);
  });

  document.getElementById('logout').addEventListener('click', (e) => {
    e.preventDefault();
    clearSession();
    panel.hidden = true;
    login.hidden = false;
  });

  const user = sessionStorage.getItem('user');
  if (user && document.cookie.includes('token=')) showPanel(user);
})();
