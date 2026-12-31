(() => {
  'use strict';
  const config = window.STORE_CONFIG || {};
  const products = Array.isArray(window.PRODUCTS) ? window.PRODUCTS : [];
  const $ = (selector) => document.querySelector(selector);
  const money = (value) => new Intl.NumberFormat('uk-UA').format(value) + ' грн';
  const state = { category: 'Усі', search: '', cart: loadCart() };
  const els = {
    grid: $('#productGrid'), filters: $('#categoryFilters'), count: $('#productCount'), empty: $('#emptyState'),
    cartCount: $('#cartCount'), drawerCount: $('#drawerCount'), drawer: $('#cartDrawer'), scrim: $('#scrim'),
    cartItems: $('#cartItems'), cartEmpty: $('#cartEmpty'), drawerFooter: $('#drawerFooter'), subtotal: $('#cartSubtotal'),
    modal: $('#checkoutModal'), form: $('#checkoutForm'), result: $('#orderResult'), orderText: $('#orderText'), toast: $('#toast')
  };

  function loadCart() {
    try { return JSON.parse(localStorage.getItem('postilna-cart') || '{}'); }
    catch (_) { return {}; }
  }
  function saveCart() {
    try { localStorage.setItem('postilna-cart', JSON.stringify(state.cart)); }
    catch (_) { /* localStorage може бути вимкнене — кошик працюватиме до закриття вкладки */ }
  }
  function cartRows() {
    return Object.entries(state.cart).map(([id, qty]) => ({ product: products.find(p => String(p.id) === String(id)), qty: Number(qty) }))
      .filter(row => row.product && row.qty > 0);
  }
  function cartQty() { return cartRows().reduce((sum, row) => sum + row.qty, 0); }
  function cartTotal() {
    const rows = cartRows();
    if (!rows.length || rows.some(row => !Number.isFinite(Number(row.product.price)) || Number(row.product.price) <= 0)) return null;
    return rows.reduce((sum, row) => sum + Number(row.product.price) * row.qty, 0);
  }
  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('show');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => els.toast.classList.remove('show'), 2400);
  }
  function productPhoto(product, small = false) {
    if (product.image) {
      return `<img src="${escapeAttr(product.image)}" alt="${escapeAttr(product.name)}" loading="lazy" onerror="this.remove();this.parentElement.querySelector('.photo-placeholder').hidden=false">` +
        `<div class="photo-placeholder" data-tone="${escapeAttr(product.tone || 'sand')}" hidden><div class="linen-fold"></div><span class="photo-letter">${escapeHtml((product.name || 'П').slice(0,1))}</span></div>`;
    }
    return `<div class="photo-placeholder" data-tone="${escapeAttr(product.tone || 'sand')}"><div class="linen-fold"></div><span class="photo-letter">${escapeHtml((product.name || 'П').slice(0,1))}</span></div>`;
  }
  function renderFilters() {
    const cats = ['Усі', ...new Set(products.map(p => p.category).filter(Boolean))];
    els.filters.innerHTML = cats.map(cat => `<button type="button" class="filter-button ${state.category === cat ? 'active' : ''}" data-category="${escapeAttr(cat)}">${escapeHtml(cat)}</button>`).join('');
  }
  function renderProducts() {
    const filtered = products.filter(p => {
      const matchCat = state.category === 'Усі' || p.category === state.category;
      const haystack = `${p.name} ${p.category} ${p.size} ${p.description}`.toLocaleLowerCase('uk');
      return matchCat && haystack.includes(state.search.toLocaleLowerCase('uk'));
    });
    els.count.textContent = `${filtered.length} ${plural(filtered.length, 'товар', 'товари', 'товарів')}`;
    els.empty.hidden = filtered.length > 0;
    els.grid.hidden = filtered.length === 0;
    els.grid.innerHTML = filtered.map(p => `
      <article class="product-card">
        <div class="product-photo">
          ${productPhoto(p)}
          ${p.tag ? `<span class="product-tag">${escapeHtml(p.tag)}</span>` : ''}
        </div>
        <div class="product-info">
          <div class="product-meta"><span>${escapeHtml(p.category || 'Текстиль')}</span><span>${escapeHtml(p.size || '')}</span></div>
          <h3>${escapeHtml(p.name)}</h3>
          <p class="product-description">${escapeHtml(p.description || '')}</p>
          <div class="product-bottom"><span class="product-price ${p.price ? '' : 'missing'}">${p.price ? money(p.price) : 'Ціну додайте'}</span><button class="add-button" type="button" data-add="${escapeAttr(p.id)}">До кошика <span>+</span></button></div>
        </div>
      </article>`).join('');
  }
  function renderCart() {
    const rows = cartRows();
    els.cartCount.textContent = cartQty();
    els.drawerCount.textContent = `(${cartQty()})`;
    els.cartEmpty.hidden = rows.length > 0;
    els.cartItems.hidden = rows.length === 0;
    els.drawerFooter.hidden = rows.length === 0;
    els.cartItems.innerHTML = rows.map(({ product: p, qty }) => `
      <div class="cart-row">
        <div class="cart-thumb">${productPhoto(p, true)}</div>
        <div class="cart-product"><h3>${escapeHtml(p.name)}</h3><small>${escapeHtml(p.size || '')} · ${p.price ? money(p.price) : 'Ціну уточнимо'}</small><div class="qty-control"><button type="button" data-qty="${escapeAttr(p.id)}" data-delta="-1" aria-label="Зменшити кількість">−</button><span>${qty}</span><button type="button" data-qty="${escapeAttr(p.id)}" data-delta="1" aria-label="Збільшити кількість">+</button></div></div>
        <span class="cart-line-price">${p.price ? money(p.price * qty) : '—'}</span>
      </div>`).join('');
    const total = cartTotal();
    els.subtotal.textContent = total === null ? 'Уточнюється' : money(total);
  }
  function addToCart(id) {
    state.cart[id] = (Number(state.cart[id]) || 0) + 1;
    saveCart(); renderCart(); openCart(); showToast('Додано до кошика');
  }
  function changeQty(id, delta) {
    const next = (Number(state.cart[id]) || 0) + delta;
    if (next <= 0) delete state.cart[id]; else state.cart[id] = next;
    saveCart(); renderCart();
  }
  function openCart() {
    els.drawer.classList.add('open'); els.scrim.classList.add('open');
    els.drawer.setAttribute('aria-hidden', 'false'); document.body.classList.add('locked');
  }
  function closeCart() {
    els.drawer.classList.remove('open'); els.scrim.classList.remove('open');
    els.drawer.setAttribute('aria-hidden', 'true'); document.body.classList.remove('locked');
  }
  function openCheckout() {
    if (!cartRows().length) return;
    closeCart(); els.modal.classList.add('open'); els.modal.setAttribute('aria-hidden', 'false');
    els.form.hidden = false; els.result.hidden = true; document.body.classList.add('locked');
  }
  function closeCheckout() {
    els.modal.classList.remove('open'); els.modal.setAttribute('aria-hidden', 'true'); document.body.classList.remove('locked');
  }
  function buildOrder(formData) {
    const rows = cartRows();
    const lines = rows.map(({product:p, qty}) => `• ${p.name} (${p.size || 'розмір уточнити'}) — ${qty} шт. × ${p.price ? money(p.price) : 'ціна уточнюється'}`);
    const total = cartTotal();
    return [
      `ЗАМОВЛЕННЯ — ${config.name || 'Постільна білизна'}`,
      '', ...lines, '', `Попередня сума: ${total === null ? 'уточнюється' : money(total)}`,
      '', `Ім’я: ${formData.get('name')}`, `Телефон: ${formData.get('phone')}`,
      `Місто: ${formData.get('city')}`, `Доставка: ${formData.get('delivery')}`,
      `Відділення / адреса: ${formData.get('address') || 'не вказано'}`,
      `Коментар: ${formData.get('comment') || 'немає'}`
    ].join('\n');
  }
  function buildOrderPayload(formData) {
    return {
      name: String(formData.get('name') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      city: String(formData.get('city') || '').trim(),
      delivery: String(formData.get('delivery') || '').trim(),
      address: String(formData.get('address') || '').trim(),
      comment: String(formData.get('comment') || '').trim(),
      website: String(formData.get('website') || '').trim(),
      items: cartRows().map(({product:p, qty}) => ({
        name: p.name,
        size: p.size || '',
        quantity: qty,
        price: Number.isFinite(Number(p.price)) && Number(p.price) > 0 ? Number(p.price) : null
      }))
    };
  }
  async function submitOrder(event) {
    event.preventDefault();
    if (!cartRows().length) { showToast('Кошик порожній'); return; }
    const formData = new FormData(els.form);
    const text = buildOrder(formData);
    const payload = buildOrderPayload(formData);
    const button = $('#submitOrderButton');
    const originalButtonText = button.innerHTML;
    button.disabled = true;
    button.textContent = 'Надсилаємо в Telegram…';
    try {
      const response = await fetch('/.netlify/functions/send-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || !result.ok) throw new Error(result.error || 'Не вдалося надіслати замовлення.');
      els.orderText.textContent = text;
      $('#orderResultTitle').textContent = 'Замовлення відправлено!';
      $('#resultText').textContent = 'Готово! Замовлення надіслано власнику магазину в Telegram. Очікуй підтвердження телефоном.';
      els.form.hidden = true; els.result.hidden = false;
      state.cart = {}; saveCart(); renderCart();
    } catch (error) {
      els.orderText.textContent = text;
      $('#orderResultTitle').textContent = 'Не вдалося надіслати автоматично';
      $('#resultText').textContent = 'Telegram поки не підтвердив отримання. Скопіюй замовлення нижче та надішли продавцю вручну. Кошик збережено.';
      els.form.hidden = true; els.result.hidden = false;
      showToast('Помилка надсилання в Telegram');
    } finally {
      button.disabled = false;
      button.innerHTML = originalButtonText;
    }
  }
  async function copyOrder() {
    try { await navigator.clipboard.writeText(els.orderText.textContent); showToast('Замовлення скопійовано'); }
    catch (_) { showToast('Виділи та скопіюй текст замовлення'); }
  }
  function plural(n, one, few, many) {
    const m10=n%10,m100=n%100;
    if(m10===1&&m100!==11)return one;
    if(m10>=2&&m10<=4&&(m100<12||m100>14))return few;
    return many;
  }
  function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function escapeAttr(value) { return escapeHtml(value); }
  function setupContact() {
    const link = $('#contactLink'); const details = $('#contactDetails');
    const telegram = String(config.telegram || '').trim().replace(/^@/, '');
    if (telegram) { link.href = `https://t.me/${encodeURIComponent(telegram)}`; link.target = '_blank'; link.rel = 'noopener'; link.textContent = 'Написати у Telegram ↗'; }
    else if (config.email) { link.href = `mailto:${config.email}`; link.textContent = 'Написати на email ↗'; }
    else if (config.phone) { link.href = `tel:${String(config.phone).replace(/[^+0-9]/g, '')}`; link.textContent = 'Зателефонувати ↗'; }
    else { link.href = '#catalog'; link.textContent = 'Переглянути каталог ↗'; }
    const parts = [];
    if (config.phone) parts.push(config.phone);
    if (telegram) parts.push('Telegram');
    if (config.email) parts.push(config.email);
    if (config.instagram) parts.push('Instagram');
    details.textContent = parts.length ? parts.join(' · ') : 'Додай Telegram, телефон, email або Instagram у файлі store-config.js.';
  }

  els.filters.addEventListener('click', event => {
    const btn = event.target.closest('[data-category]'); if (!btn) return;
    state.category = btn.dataset.category; renderFilters(); renderProducts();
  });
  els.grid.addEventListener('click', event => {
    const btn = event.target.closest('[data-add]'); if (btn) addToCart(btn.dataset.add);
  });
  els.cartItems.addEventListener('click', event => {
    const btn = event.target.closest('[data-qty]'); if (btn) changeQty(btn.dataset.qty, Number(btn.dataset.delta));
  });
  $('#searchInput').addEventListener('input', event => { state.search = event.target.value.trim(); renderProducts(); });
  $('#resetFilters').addEventListener('click', () => { state.category='Усі'; state.search=''; $('#searchInput').value=''; renderFilters(); renderProducts(); });
  $('#cartTrigger').addEventListener('click', openCart);
  $('#closeCart').addEventListener('click', closeCart);
  $('#continueShopping').addEventListener('click', () => { closeCart(); $('#catalog').scrollIntoView({behavior:'smooth'}); });
  $('#checkoutTrigger').addEventListener('click', openCheckout);
  $('#closeCheckout').addEventListener('click', closeCheckout);
  $('#copyOrder').addEventListener('click', copyOrder);
  $('#backToForm').addEventListener('click', () => { els.result.hidden=true; els.form.hidden=false; });
  els.form.addEventListener('submit', submitOrder);
  els.scrim.addEventListener('click', closeCart);
  els.modal.addEventListener('click', event => { if(event.target === els.modal) closeCheckout(); });
  $('#menuToggle').addEventListener('click', () => {
    const nav = $('.main-nav'); const open = nav.classList.toggle('open');
    $('#menuToggle').setAttribute('aria-expanded', String(open));
  });
  $('.main-nav').addEventListener('click', event => { if(event.target.closest('a')) $('.main-nav').classList.remove('open'); });
  document.addEventListener('keydown', event => { if(event.key === 'Escape') { closeCart(); closeCheckout(); } });
  $('#year').textContent = new Date().getFullYear();
  setupContact(); renderFilters(); renderProducts(); renderCart();
})();
