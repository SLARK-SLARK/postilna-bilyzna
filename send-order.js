const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body)
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return json(405, { ok: false, error: 'Method not allowed' });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) {
    console.error('Telegram environment variables are missing.');
    return json(500, { ok: false, error: 'Telegram ще не налаштовано. Спробуйте пізніше.' });
  }

  let data;
  try {
    data = JSON.parse(event.body || '{}');
  } catch (_) {
    return json(400, { ok: false, error: 'Некоректні дані замовлення.' });
  }

  // Honeypot: тихо відхиляємо автоматичний спам.
  if (String(data.website || '').trim()) return json(200, { ok: true });

  const name = String(data.name || '').trim().slice(0, 80);
  const phone = String(data.phone || '').trim().slice(0, 30);
  const city = String(data.city || '').trim().slice(0, 80);
  const delivery = String(data.delivery || '').trim().slice(0, 80);
  const address = String(data.address || '').trim().slice(0, 140);
  const comment = String(data.comment || '').trim().slice(0, 500);
  const items = Array.isArray(data.items) ? data.items.slice(0, 30) : [];

  if (!name || !phone || !city || !delivery || items.length === 0) {
    return json(400, { ok: false, error: 'Перевірте контактні дані та товари в замовленні.' });
  }

  let allPricesKnown = true;
  let total = 0;
  const lines = items.map((item) => {
    const title = escapeHtml(String(item.name || 'Товар').slice(0, 120));
    const size = escapeHtml(String(item.size || 'розмір уточнити').slice(0, 60));
    const quantity = Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1)));
    const rawPrice = item.price;
    const hasPrice = rawPrice !== null && rawPrice !== '' && Number.isFinite(Number(rawPrice)) && Number(rawPrice) >= 0;
    if (hasPrice) total += Number(rawPrice) * quantity;
    else allPricesKnown = false;
    const priceText = hasPrice
      ? `${new Intl.NumberFormat('uk-UA').format(Number(rawPrice))} грн/шт.`
      : 'ціна уточнюється';
    return `• <b>${title}</b> (${size}) — ${quantity} шт. × ${priceText}`;
  });

  const money = (value) => `${new Intl.NumberFormat('uk-UA').format(value)} грн`;
  const message = [
    '🛏 <b>НОВЕ ЗАМОВЛЕННЯ — Постільна білизна</b>',
    '',
    ...lines,
    '',
    `<b>Попередня сума:</b> ${allPricesKnown ? money(total) : 'уточнюється'}`,
    '',
    `<b>Ім’я:</b> ${escapeHtml(name)}`,
    `<b>Телефон:</b> ${escapeHtml(phone)}`,
    `<b>Місто:</b> ${escapeHtml(city)}`,
    `<b>Доставка:</b> ${escapeHtml(delivery)}`,
    `<b>Відділення / адреса:</b> ${escapeHtml(address || 'не вказано')}`,
    `<b>Коментар:</b> ${escapeHtml(comment || 'немає')}`
  ].join('\n');

  if (message.length > 3900) {
    return json(400, { ok: false, error: 'Занадто багато даних у замовленні. Скоротіть коментар або кількість позицій.' });
  }

  try {
    const telegramResponse = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });
    const telegramResult = await telegramResponse.json();
    if (!telegramResponse.ok || !telegramResult.ok) {
      console.error('Telegram API rejected sendMessage:', telegramResult.description || telegramResponse.status);
      return json(502, { ok: false, error: 'Telegram не прийняв замовлення. Спробуйте ще раз або зв’яжіться з магазином.' });
    }
    return json(200, { ok: true });
  } catch (error) {
    console.error('Telegram send failed:', error && error.message ? error.message : 'unknown error');
    return json(502, { ok: false, error: 'Не вдалося зв’язатися з Telegram. Спробуйте ще раз.' });
  }
};
