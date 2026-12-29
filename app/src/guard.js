'use strict';

// Защита стенда, открытого в интернете (Render). Локально всё выключено:
// ограничения включаются только переменными окружения.
//
//   ADMIN_PASSWORD        пароль admin (по умолчанию password123)
//   MAX_BOOKINGS          сколько броней храним; при превышении данные сбрасываются к исходным (0 — без лимита)
//   RESET_INTERVAL_HOURS  автосброс данных раз в N часов (0 — выключен)
//   RATE_LIMIT_PER_MIN    запросов в минуту с одного IP (0 — без лимита)

const num = (name) => Math.max(0, Number(process.env[name]) || 0);

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'password123';
const MAX_BOOKINGS = num('MAX_BOOKINGS');
const RESET_INTERVAL_HOURS = num('RESET_INTERVAL_HOURS');
const RATE_LIMIT_PER_MIN = num('RATE_LIMIT_PER_MIN');
const MAX_TOKENS = 5000;

function clientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

function rateLimiter() {
  if (!RATE_LIMIT_PER_MIN) return (req, res, next) => next();
  let windowStart = Date.now();
  let counts = new Map();
  return (req, res, next) => {
    const now = Date.now();
    if (now - windowStart >= 60_000) {
      windowStart = now;
      counts = new Map();
    }
    const ip = clientIp(req);
    const n = (counts.get(ip) || 0) + 1;
    counts.set(ip, n);
    if (n > RATE_LIMIT_PER_MIN) {
      res.set('Retry-After', String(Math.ceil((windowStart + 60_000 - now) / 1000)));
      return res.status(429).json({ error: 'Слишком много запросов с вашего адреса, подождите минуту' });
    }
    next();
  };
}

/** Перед созданием брони: если хранилище переполнено, вернуть данные к исходным. */
function beforeCreate(size, reset) {
  if (MAX_BOOKINGS && size >= MAX_BOOKINGS) {
    console.log(`Броней ${size} из ${MAX_BOOKINGS}: данные сброшены к исходным`);
    reset();
  }
}

/** Токены живут в памяти: не даём им расти бесконечно. */
function trimTokens(tokens) {
  if (tokens.size > MAX_TOKENS) tokens.clear();
}

function scheduleReset(reset) {
  if (!RESET_INTERVAL_HOURS) return;
  const t = setInterval(() => {
    console.log(`Плановый сброс данных (раз в ${RESET_INTERVAL_HOURS} ч)`);
    reset();
  }, RESET_INTERVAL_HOURS * 3_600_000);
  t.unref();
}

module.exports = { ADMIN_PASSWORD, rateLimiter, beforeCreate, trimTokens, scheduleReset };
