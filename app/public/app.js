'use strict';

(function () {
  const cfg = window.APP_CONFIG || { version: '?' };
  const form = document.getElementById('booking-form');
  const $ = (id) => document.querySelector(`[data-testid="${id}"]`);
  $('version').textContent = cfg.version;
  if (cfg.today) {
    form.checkin.min = cfg.today;
    form.checkout.min = cfg.today;
  }

  const priceEl = $('price');
  const detailsEl = $('price-details');
  const errorsEl = $('errors');
  const messageEl = $('message');
  let lastPrice = null;

  function nights(checkin, checkout) {
    return Math.round((Date.parse(checkout) - Date.parse(checkin)) / 86400000);
  }

  async function updatePrice() {
    const checkin = form.checkin.value;
    const checkout = form.checkout.value;
    const club = form.club.checked;
    lastPrice = null;
    if (!checkin || !checkout) {
      priceEl.textContent = '—';
      detailsEl.textContent = '';
      return;
    }
    const res = await fetch(`/price?checkin=${checkin}&checkout=${checkout}&club=${club}`);
    if (!res.ok) {
      priceEl.textContent = '—';
      detailsEl.textContent = 'Проверьте даты';
      return;
    }
    const p = await res.json();
    lastPrice = p.total;
    priceEl.textContent = `${p.total} BYN`;
    detailsEl.textContent = `${p.nights} ноч. × 50 BYN${p.discount ? `, скидка ${p.discount}%` : ''}`;
  }

  ['checkin', 'checkout', 'club'].forEach((n) => form[n].addEventListener('change', updatePrice));

  function clientErrors(data) {
    const errs = [];
    if (!data.firstname.trim()) errs.push('Укажите имя');
    if (!data.lastname.trim()) errs.push('Укажите фамилию');
    if (!/^\+?\d{7,15}$/.test(data.phone)) errs.push('Телефон: от 7 до 15 цифр, можно с + в начале');
    if (data.email && !data.email.includes('@')) errs.push('Email указан неверно');
    const { checkin, checkout } = data.bookingdates;
    if (!checkin || !checkout) errs.push('Выберите даты заезда и выезда');
    else {
      const n = nights(checkin, checkout);
      if (cfg.today && checkin < cfg.today) errs.push('Заезд не раньше сегодняшнего дня');
      if (n < 1) errs.push('Выезд должен быть позже заезда');
      if (n > 30) errs.push('Не больше 30 ночей');
    }
    return errs;
  }

  function showErrors(list) {
    errorsEl.innerHTML = '';
    list.forEach((e) => {
      const li = document.createElement('li');
      li.textContent = e;
      errorsEl.appendChild(li);
    });
    errorsEl.hidden = list.length === 0;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    messageEl.hidden = true;
    const data = {
      firstname: form.firstname.value,
      lastname: form.lastname.value,
      phone: form.phone.value.trim(),
      email: form.email.value.trim(),
      club: form.club.checked,
      depositpaid: form.depositpaid.checked,
      totalprice: lastPrice ?? 0,
      bookingdates: { checkin: form.checkin.value, checkout: form.checkout.value },
      additionalneeds: form.additionalneeds.value,
    };
    const errs = clientErrors(data);
    showErrors(errs);
    if (errs.length) return;

    const res = await fetch('/booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = await res.json().catch(() => ({}));

    if (!res.ok) {
      showErrors(body.errors || ['Не удалось создать бронь, попробуйте позже']);
      return;
    }

    messageEl.textContent = `Бронь №${body.bookingid} создана. Ждём вас ${data.bookingdates.checkin}!`;
    messageEl.hidden = false;

    form.reset();
    updatePrice();
  });
})();
