'use strict';

// Учебный сервис бронирования отеля «Тестовый берег», версия 1.4.1 (stage).
// Версия 1.4.0 для стенда test поставляется готовой сборкой: build/stand-1.4.0.js

const path = require('path');
const crypto = require('crypto');
const express = require('express');
const guard = require(path.join(__dirname, '..', 'src', 'guard.js'));

const VERSION = '1.4.1';
const PORT = Number(process.env.PORT || 3000);
const PRICE_PER_NIGHT = 50;
const MAX_NIGHTS = 30;
const NAME_MAX = 50;
const HOTEL_TZ = process.env.HOTEL_TZ || 'Europe/Minsk';

// Сегодняшняя дата по времени отеля, ГГГГ-ММ-ДД
function hotelToday(shiftDays = 0) {
  const d = new Date(Date.now() + shiftDays * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: HOTEL_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

const USERS = {
  admin: { password: guard.ADMIN_PASSWORD, role: 'admin' },
  guest: { password: 'guest123', role: 'guest' },
};

const tokens = new Map(); // token -> username
let bookings = new Map(); // id -> { booking, owner }
let nextId = 1;

function seed() {
  bookings = new Map();
  nextId = 1;
  const demo = [
    ['Ольга', 'Петрова', '+375291112233', hotelToday(10), hotelToday(12), false],
    ['Игорь', 'Смирнов', '+375447778899', hotelToday(30), hotelToday(37), true],
    ['Анна', 'Ли', '+375255554433', hotelToday(60), hotelToday(61), false],
  ];
  for (const [firstname, lastname, phone, checkin, checkout, club] of demo) {
    const nights = nightsBetween(checkin, checkout);
    const booking = {
      firstname, lastname, phone, email: '', club,
      totalprice: calcPrice(nights, club).total,
      depositpaid: true,
      bookingdates: { checkin, checkout },
      additionalneeds: '',
    };
    bookings.set(nextId++, { booking, owner: 'admin' });
  }
}

// ---------- Бизнес-правила ----------

function nightsBetween(checkin, checkout) {
  const a = Date.parse(checkin + 'T00:00:00Z');
  const b = Date.parse(checkout + 'T00:00:00Z');
  return Math.round((b - a) / 86400000);
}

function discountPercent(nights, club) {
  if (!club) return 0;
  return nights >= 7 ? 10 : 5;
}

function calcPrice(nights, club) {
  const base = nights * PRICE_PER_NIGHT;
  const discount = discountPercent(nights, club);
  const total = Math.round(base * (100 - discount)) / 100;
  return { nights, base, discount, total };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const NAME_RE = /^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё' -]*$/;
const PHONE_RE = /^\+?\d{7,15}$/;

function validDate(s) {
  return typeof s === 'string' && DATE_RE.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
}

// Возвращает список ошибок; пустой список — данные корректны.
function validateBooking(b, { partial = false } = {}) {
  const errors = [];
  const need = (field) => !partial || b[field] !== undefined;

  if (typeof b !== 'object' || b === null || Array.isArray(b)) {
    return ['Тело запроса должно быть JSON-объектом'];
  }

  const nameMax = NAME_MAX;
  for (const field of ['firstname', 'lastname']) {
    if (!need(field)) continue;
    const v = b[field];
    if (typeof v !== 'string' || v.trim() === '') errors.push(`${field}: обязательное поле`);
    else if (v.length > nameMax) errors.push(`${field}: не длиннее ${nameMax} символов`);
    else if (!NAME_RE.test(v)) errors.push(`${field}: только буквы, пробел, дефис и апостроф`);
  }

  if (need('phone')) {
    const v = b.phone;
    if (typeof v !== 'string' || v.trim() === '') errors.push('phone: обязательное поле');
    else if (!PHONE_RE.test(v)) errors.push('phone: от 7 до 15 цифр, можно с + в начале');
  }

  if (b.email !== undefined && b.email !== '' && (typeof b.email !== 'string' || !b.email.includes('@'))) {
    errors.push('email: неверный формат');
  }

  if (need('totalprice')) {
    const v = b.totalprice;
    if (typeof v !== 'number' || !Number.isFinite(v)) errors.push('totalprice: должно быть числом');
    else if (v < 0) errors.push('totalprice: не может быть отрицательной');
  }

  if (need('depositpaid') && typeof b.depositpaid !== 'boolean') {
    errors.push('depositpaid: true или false');
  }

  if (b.club !== undefined && typeof b.club !== 'boolean') errors.push('club: true или false');

  if (need('bookingdates')) {
    const d = b.bookingdates;
    if (typeof d !== 'object' || d === null) errors.push('bookingdates: обязательное поле');
    else if (!validDate(d.checkin) || !validDate(d.checkout)) errors.push('bookingdates: даты в формате ГГГГ-ММ-ДД');
    else {
      const nights = nightsBetween(d.checkin, d.checkout);
      if (d.checkin < hotelToday()) errors.push('bookingdates: заезд не раньше сегодняшнего дня');
      if (nights === 0) errors.push('bookingdates: минимум одна ночь');
      else if (nights < 0) errors.push('bookingdates: выезд раньше заезда');
      else if (nights > MAX_NIGHTS) errors.push(`bookingdates: не больше ${MAX_NIGHTS} ночей`);
    }
  }

  if (b.additionalneeds !== undefined && typeof b.additionalneeds !== 'string') {
    errors.push('additionalneeds: строка');
  }
  return errors;
}

function pick(b) {
  return {
    firstname: b.firstname,
    lastname: b.lastname,
    phone: b.phone,
    email: b.email || '',
    club: Boolean(b.club),
    totalprice: b.totalprice,
    depositpaid: b.depositpaid,
    bookingdates: { checkin: b.bookingdates.checkin, checkout: b.bookingdates.checkout },
    additionalneeds: b.additionalneeds || '',
  };
}

// ---------- HTTP ----------

const app = express();
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set('X-App-Version', VERSION);
  next();
});
app.use(guard.rateLimiter());
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

function currentUser(req) {
  const cookie = req.headers.cookie || '';
  const m = cookie.match(/(?:^|;\s*)token=([a-f0-9]+)/);
  const auth = req.headers.authorization || '';
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const token = (m && m[1]) || bearer;
  return token ? tokens.get(token) : undefined;
}

function requireAuth(req, res, next) {
  const user = currentUser(req);
  if (!user) return res.status(401).json({ error: 'Нужна авторизация: POST /auth и токен в Cookie token=… или Authorization: Bearer …' });
  req.user = user;
  next();
}

app.get('/ping', (req, res) => res.status(201).send('Created'));

app.get('/config.js', (req, res) => {
  res.type('application/javascript').send(`window.APP_CONFIG = ${JSON.stringify({ version: VERSION, today: hotelToday() })};`);
});

app.get('/version', (req, res) => res.json({ version: VERSION }));

app.post('/auth', (req, res) => {
  const { username, password } = req.body || {};
  const user = USERS[username];
  if (!user || user.password !== password) return res.status(200).json({ reason: 'Bad credentials' });
  guard.trimTokens(tokens);
  const token = crypto.randomBytes(8).toString('hex');
  tokens.set(token, username);
  res.json({ token });
});

app.get('/price', (req, res) => {
  const { checkin, checkout } = req.query;
  const club = req.query.club === 'true';
  if (!validDate(checkin) || !validDate(checkout)) return res.status(400).json({ error: 'Даты в формате ГГГГ-ММ-ДД' });
  const nights = nightsBetween(checkin, checkout);
  if (nights < 1) return res.status(400).json({ error: 'Минимум одна ночь' });
  res.json(calcPrice(nights, club));
});

app.get('/booking', (req, res) => {
  let list = [...bookings.entries()];
  const { firstname, lastname } = req.query;
  if (firstname) list = list.filter(([, v]) => v.booking.firstname === firstname);
  if (lastname) list = list.filter(([, v]) => v.booking.lastname === lastname);
  res.json(list.map(([id]) => ({ bookingid: id })));
});

app.get('/booking/:id', (req, res) => {
  const item = bookings.get(Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'Бронь не найдена' });
  res.json(item.booking);
});

app.post('/booking', (req, res) => {
  const errors = validateBooking(req.body);
  if (errors.length) return res.status(400).json({ errors });
  guard.beforeCreate(bookings.size, seed);
  const booking = pick(req.body);
  const id = nextId++;
  bookings.set(id, { booking, owner: currentUser(req) || null });
  res.status(200).json({ bookingid: id, booking });
});

function canModify(user, item) {
  if (USERS[user].role === 'admin') return true;
  return item.owner === user;
}

app.put('/booking/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const item = bookings.get(id);
  if (!item) return res.status(404).json({ error: 'Бронь не найдена' });
  if (!canModify(req.user, item)) return res.status(403).json({ error: 'Это не ваша бронь' });
  const errors = validateBooking(req.body);
  if (errors.length) return res.status(400).json({ errors });
  item.booking = pick(req.body);
  res.json(item.booking);
});

app.patch('/booking/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const item = bookings.get(id);
  if (!item) return res.status(404).json({ error: 'Бронь не найдена' });
  if (!canModify(req.user, item)) return res.status(403).json({ error: 'Это не ваша бронь' });
  const merged = { ...item.booking, ...req.body };
  if (req.body && req.body.bookingdates) merged.bookingdates = { ...item.booking.bookingdates, ...req.body.bookingdates };
  const errors = validateBooking(merged);
  if (errors.length) return res.status(400).json({ errors });
  item.booking = pick(merged);
  res.json(item.booking);
});

app.delete('/booking/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const item = bookings.get(id);
  if (!item) return res.status(404).json({ error: 'Бронь не найдена' });
  if (!canModify(req.user, item)) return res.status(403).json({ error: 'Это не ваша бронь' });
  bookings.delete(id);
  res.status(201).send('Created');
});

// Сброс данных к исходным — удобно перед прогоном тестов
app.post('/admin/reset', requireAuth, (req, res) => {
  if (USERS[req.user].role !== 'admin') return res.status(403).json({ error: 'Только для admin' });
  seed();
  res.json({ ok: true });
});

// Обработка ошибок
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Некорректный JSON в теле запроса' });
  }
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера' });
});

seed();
guard.scheduleReset(seed);
if (require.main === module) {
  app.listen(PORT, () => console.log(`Тестовый берег ${VERSION} на http://localhost:${PORT}`));
}

module.exports = { app, calcPrice, validateBooking };
