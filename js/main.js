(() => {
  'use strict';

  // Single source of truth for confirmed products and warehouse self-pickup prices
  const PRODUCTS = [
    {
      id: 'firewood',
      title: 'Дрова берёзовые сухие в сетке',
      meta: '30 см (±1 см), влажность до 20% • ~15 кг',
      price: 270,
      weightKg: 15,
      unit: 'сетка',
      shortUnit: 'сет.'
    },
    {
      id: 'ruf_birch_sawdust',
      title: 'Брикеты RUF берёза (опилки)',
      meta: 'Упаковка 10 кг (12 шт.)',
      price: 180,
      weightKg: 10,
      unit: 'упаковка',
      shortUnit: 'уп.'
    },
    {
      id: 'ruf_birch_dust',
      title: 'Брикеты RUF берёза (пыль)',
      meta: 'Упаковка 10 кг • повышенная плотность',
      price: 200,
      weightKg: 10,
      unit: 'упаковка',
      shortUnit: 'уп.'
    },
    {
      id: 'ruf_oak_dust',
      title: 'Брикеты RUF дуб (пыль)',
      meta: 'Упаковка 10 кг • максимальная теплоотдача',
      price: 250,
      weightKg: 10,
      unit: 'упаковка',
      shortUnit: 'уп.'
    }
  ];

  const PRESETS = {
    weekend: { firewood: 4, ruf_birch_sawdust: 0, ruf_birch_dust: 0, ruf_oak_dust: 0 },
    banya: { firewood: 8, ruf_birch_sawdust: 2, ruf_birch_dust: 2, ruf_oak_dust: 0 },
    crossover: { firewood: 12, ruf_birch_sawdust: 0, ruf_birch_dust: 3, ruf_oak_dust: 2 },
    reset: { firewood: 0, ruf_birch_sawdust: 0, ruf_birch_dust: 0, ruf_oak_dust: 0 }
  };

  const state = {
    qty: { firewood: 4, ruf_birch_sawdust: 0, ruf_birch_dust: 0, ruf_oak_dust: 0 },
    deliveryType: 'pickup',
    deliveryPoint: '',
    customerName: ''
  };

  const els = {
    calcItems: document.getElementById('calcItems'),
    summaryBreakdown: document.getElementById('summaryBreakdown'),
    totalPrice: document.getElementById('totalPrice'),
    totalWeight: document.getElementById('totalWeight'),
    trunkBadge: document.getElementById('trunkBadge'),
    trunkMeterFill: document.getElementById('trunkMeterFill'),
    trunkHint: document.getElementById('trunkHint'),
    totalModeLabel: document.getElementById('totalModeLabel'),
    totalNote: document.getElementById('totalNote'),
    deliveryAddressWrap: document.getElementById('deliveryAddressWrap'),
    deliveryPoint: document.getElementById('deliveryPoint'),
    customerName: document.getElementById('customerName'),
    sendWaBtn: document.getElementById('sendWaBtn'),
    copyOrderBtn: document.getElementById('copyOrderBtn'),
    copyFeedback: document.getElementById('copyFeedback'),
    mobileBarCount: document.getElementById('mobileBarCount'),
    burgerBtn: document.getElementById('burgerBtn'),
    mobileMenu: document.getElementById('mobileMenu'),
    lightbox: document.getElementById('lightbox'),
    lightboxImg: document.getElementById('lightboxImg'),
    lightboxCaption: document.getElementById('lightboxCaption'),
    lightboxClose: document.getElementById('lightboxClose'),
    policyModal: document.getElementById('policyModal'),
    openPolicyBtn: document.getElementById('openPolicyBtn'),
    openCookieBtn: document.getElementById('openCookieBtn'),
    policyClose: document.getElementById('policyClose'),
    policyBackdrop: document.getElementById('policyBackdrop'),
    cookieBanner: document.getElementById('cookieBanner'),
    cookieAcceptBtn: document.getElementById('cookieAcceptBtn'),
    cookieDeclineBtn: document.getElementById('cookieDeclineBtn'),
    cookiePolicyBtn: document.getElementById('cookiePolicyBtn')
  };

  const formatRub = (n) => `${n.toLocaleString('ru-RU')} ₽`;

  function getTrunkStatus(weightKg, totalItems) {
    if (totalItems === 0) {
      return {
        badge: 'Выберите позиции',
        pct: 0,
        hint: 'Подскажем, какой автомобиль подойдёт или когда выгоднее наша доставка.'
      };
    }
    if (weightKg <= 100) {
      return {
        badge: 'В багажник седана',
        pct: Math.max(12, Math.round((weightKg / 350) * 100)),
        hint: 'Лёгкий объём — свободно поместится в багажник обычного легкового авто.'
      };
    }
    if (weightKg <= 260) {
      return {
        badge: 'В багажник кроссовера',
        pct: Math.round((weightKg / 350) * 100),
        hint: 'Оптимально для кроссовера или универсала — на складе поможем аккуратно уложить.'
      };
    }
    return {
      badge: 'Лучше с доставкой',
      pct: 100,
      hint: 'Крупная партия — удобно заказать доставку по СПб и ЛО или забирать с разложенным задним рядом.'
    };
  }

  function buildOrderText(totals) {
    const lines = ['Здравствуйте! Хочу оформить заказ в «Дрова&Брикеты»:'];
    if (state.customerName.trim()) {
      lines.push(`Имя: ${state.customerName.trim()}`);
    }
    totals.selected.forEach((item) => {
      lines.push(`• ${item.title}: ${item.count} ${item.shortUnit} (${formatRub(item.subtotal)})`);
    });
    if (totals.selected.length === 0) {
      lines.push('• Нужна консультация по наличию дров и брикетов.');
    } else {
      lines.push(`Итого по ценам склада: ${formatRub(totals.sum)} (~${totals.weight} кг)`);
    }
    if (state.deliveryType === 'delivery') {
      const point = state.deliveryPoint.trim() || 'уточнить адрес';
      lines.push(`Получение: доставка (${point}) — прошу рассчитать стоимость.`);
    } else {
      lines.push('Получение: самовывоз со склада (Скотное, Шоссейная ул., 9).');
    }
    return lines.join('\n');
  }

  function renderCalcRows() {
    els.calcItems.innerHTML = PRODUCTS.map((p) => {
      const count = state.qty[p.id] || 0;
      return `
        <div class="calc-item ${count > 0 ? 'is-selected' : ''}" data-product="${p.id}">
          <div class="calc-item__info">
            <strong>${p.title} — ${formatRub(p.price)}</strong>
            <span class="calc-item__meta">${p.meta}</span>
          </div>
          <div class="stepper" aria-label="Количество: ${p.title}">
            <button type="button" class="stepper__btn" data-action="dec" data-id="${p.id}" aria-label="Уменьшить">−</button>
            <input type="number" min="0" max="500" class="stepper__input" data-id="${p.id}" value="${count}" aria-label="Количество штук" />
            <button type="button" class="stepper__btn" data-action="inc" data-id="${p.id}" aria-label="Увеличить">+</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function updateSummary() {
    let sum = 0;
    let weight = 0;
    let totalItems = 0;
    const selected = [];

    PRODUCTS.forEach((p) => {
      const count = Math.max(0, Number(state.qty[p.id]) || 0);
      if (count > 0) {
        const subtotal = count * p.price;
        sum += subtotal;
        weight += count * p.weightKg;
        totalItems += count;
        selected.push({ ...p, count, subtotal });
      }
    });

    if (selected.length === 0) {
      els.summaryBreakdown.innerHTML = '<p class="calc-summary__empty">Добавьте дрова в сетках или брикеты RUF слева, чтобы увидеть вес и стоимость.</p>';
    } else {
      els.summaryBreakdown.innerHTML = selected.map((item) => `
        <div class="summary-row">
          <span>${item.title} × ${item.count}</span>
          <strong>${formatRub(item.subtotal)}</strong>
        </div>
      `).join('');
    }

    els.totalPrice.textContent = formatRub(sum);
    els.totalWeight.textContent = `${weight} кг`;
    els.mobileBarCount.textContent = totalItems > 0 ? `(${totalItems})` : '';

    const trunk = getTrunkStatus(weight, totalItems);
    els.trunkBadge.textContent = trunk.badge;
    els.trunkMeterFill.style.width = `${trunk.pct}%`;
    els.trunkHint.textContent = trunk.hint;

    if (state.deliveryType === 'delivery') {
      els.totalModeLabel.textContent = 'Товары со склада:';
      els.totalNote.textContent = '+ доставка рассчитывается индивидуально';
    } else {
      els.totalModeLabel.textContent = 'Сумма при самовывозе:';
      els.totalNote.textContent = 'Оплата наличными или картой';
    }

    const msg = buildOrderText({ selected, sum, weight });
    els.sendWaBtn.href = `https://wa.me/79219097989?text=${encodeURIComponent(msg)}`;
  }

  function setQty(id, value) {
    const clean = Math.max(0, Math.min(500, Number.parseInt(value, 10) || 0));
    state.qty[id] = clean;
    renderCalcRows();
    updateSummary();
  }

  // Event wiring for calculator
  els.calcItems.addEventListener('click', (e) => {
    const btn = e.target.closest('.stepper__btn');
    if (!btn) return;
    const { id, action } = btn.dataset;
    const current = state.qty[id] || 0;
    setQty(id, action === 'inc' ? current + 1 : current - 1);
  });

  els.calcItems.addEventListener('change', (e) => {
    const input = e.target.closest('.stepper__input');
    if (!input) return;
    setQty(input.dataset.id, input.value);
  });

  // Product card "+ В расчёт" buttons
  document.querySelectorAll('.add-to-calc').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      setQty(id, (state.qty[id] || 0) + 1);
      const calcEl = document.getElementById('calculator');
      if (calcEl) calcEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // Presets
  document.querySelectorAll('.preset-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.preset;
      if (!PRESETS[key]) return;
      state.qty = { ...PRESETS[key] };
      document.querySelectorAll('.preset-chip').forEach((c) => c.classList.remove('is-active'));
      if (key !== 'reset') chip.classList.add('is-active');
      renderCalcRows();
      updateSummary();
    });
  });

  // Delivery toggle and quick places
  document.querySelectorAll('input[name="deliveryType"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      state.deliveryType = radio.value;
      els.deliveryAddressWrap.hidden = state.deliveryType !== 'delivery';
      updateSummary();
    });
  });

  document.querySelectorAll('.place-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      els.deliveryPoint.value = chip.dataset.place;
      state.deliveryPoint = chip.dataset.place;
      updateSummary();
    });
  });

  els.deliveryPoint.addEventListener('input', () => {
    state.deliveryPoint = els.deliveryPoint.value;
    updateSummary();
  });

  els.customerName.addEventListener('input', () => {
    state.customerName = els.customerName.value;
    updateSummary();
  });

  // Copy order text button
  els.copyOrderBtn.addEventListener('click', async () => {
    let sum = 0;
    let weight = 0;
    const selected = [];
    PRODUCTS.forEach((p) => {
      const count = state.qty[p.id] || 0;
      if (count > 0) {
        const subtotal = count * p.price;
        sum += subtotal;
        weight += count * p.weightKg;
        selected.push({ ...p, count, subtotal });
      }
    });
    const text = buildOrderText({ selected, sum, weight });
    try {
      await navigator.clipboard.writeText(text);
      els.copyFeedback.textContent = 'Текст заказа скопирован — вставьте его в Telegram или чат.';
    } catch {
      els.copyFeedback.textContent = 'Не удалось скопировать автоматически — используйте кнопку WhatsApp.';
    }
    setTimeout(() => {
      els.copyFeedback.textContent = '';
    }, 4000);
  });

  // Mobile Menu
  els.burgerBtn.addEventListener('click', () => {
    const open = els.mobileMenu.classList.toggle('is-open');
    els.burgerBtn.classList.toggle('is-open', open);
    els.burgerBtn.setAttribute('aria-expanded', String(open));
    els.mobileMenu.setAttribute('aria-hidden', String(!open));
  });

  document.querySelectorAll('.mobile-menu__link').forEach((link) => {
    link.addEventListener('click', () => {
      els.mobileMenu.classList.remove('is-open');
      els.burgerBtn.classList.remove('is-open');
      els.burgerBtn.setAttribute('aria-expanded', 'false');
    });
  });

  // Gallery Lightbox
  function closeLightbox() {
    els.lightbox.classList.remove('is-open');
    els.lightbox.setAttribute('aria-hidden', 'true');
  }

  document.querySelectorAll('.gallery-card').forEach((card) => {
    card.addEventListener('click', () => {
      els.lightboxImg.src = card.dataset.full;
      els.lightboxImg.alt = card.dataset.caption || '';
      els.lightboxCaption.textContent = card.dataset.caption || '';
      els.lightbox.classList.add('is-open');
      els.lightbox.setAttribute('aria-hidden', 'false');
    });
  });

  els.lightboxClose.addEventListener('click', closeLightbox);
  els.lightbox.addEventListener('click', (e) => {
    if (e.target === els.lightbox) closeLightbox();
  });

  // Privacy Policy Modal
  function togglePolicy(show) {
    els.policyModal.classList.toggle('is-open', show);
    els.policyModal.setAttribute('aria-hidden', String(!show));
  }

  els.openPolicyBtn.addEventListener('click', () => togglePolicy(true));
  els.policyClose.addEventListener('click', () => togglePolicy(false));
  els.policyBackdrop.addEventListener('click', () => togglePolicy(false));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeLightbox();
      togglePolicy(false);
    }
  });

  // FAQ Accordion
  document.querySelectorAll('.faq-item__btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const panel = item.querySelector('.faq-item__panel');
      const isOpen = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(isOpen));
      panel.hidden = !isOpen;
    });
  });

  // Map tabs (Architectural route scheme vs live Yandex Map)
  const mapSchemePanel = document.getElementById('mapSchemePanel');
  const mapYandexPanel = document.getElementById('mapYandexPanel');
  const yandexMapIframe = document.getElementById('yandexMapIframe');
  document.querySelectorAll('.map-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.mapTab;
      document.querySelectorAll('.map-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-selected', String(active));
      });
      if (target === 'yandex') {
        mapSchemePanel.hidden = true;
        mapYandexPanel.hidden = false;
        if (yandexMapIframe && !yandexMapIframe.src && yandexMapIframe.dataset.src) {
          yandexMapIframe.src = yandexMapIframe.dataset.src;
        }
      } else {
        mapSchemePanel.hidden = false;
        mapYandexPanel.hidden = true;
      }
    });
  });

  // Scroll Reveal with graceful fallback
  const revealItems = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }

  // Cookie Consent & Conditional Analytics (152-FZ)
  const COOKIE_KEY = 'db_cookie_consent';
  const METRIKA_ID = null; // Указать номер счётчика Яндекс Метрики после переноса на основной домен
  let analyticsInitialized = false;

  function initAnalytics() {
    if (analyticsInitialized || !METRIKA_ID) return;
    analyticsInitialized = true;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      for (let j = 0; j < document.scripts.length; j += 1) {
        if (document.scripts[j].src === r) return;
      }
      k = e.createElement(t);
      a = e.getElementsByTagName(t)[0];
      k.async = 1;
      k.src = r;
      a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(METRIKA_ID, 'init', {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true
    });
  }

  function readConsent() {
    try {
      return window.localStorage.getItem(COOKIE_KEY);
    } catch (_) {
      return null;
    }
  }

  function saveConsent(value) {
    try {
      window.localStorage.setItem(COOKIE_KEY, value);
    } catch (_) {
      // Игнорируем ограничения приватного режима браузера
    }
    if (els.cookieBanner) els.cookieBanner.hidden = true;
    if (value === 'accepted') initAnalytics();
  }

  function initCookieBanner() {
    if (!els.cookieBanner) return;
    const saved = readConsent();
    if (saved === 'accepted') {
      els.cookieBanner.hidden = true;
      initAnalytics();
    } else if (saved === 'declined') {
      els.cookieBanner.hidden = true;
    } else {
      els.cookieBanner.hidden = false;
    }

    if (els.cookieAcceptBtn) {
      els.cookieAcceptBtn.addEventListener('click', () => saveConsent('accepted'));
    }
    if (els.cookieDeclineBtn) {
      els.cookieDeclineBtn.addEventListener('click', () => saveConsent('declined'));
    }
    if (els.cookiePolicyBtn) {
      els.cookiePolicyBtn.addEventListener('click', () => togglePolicy(true));
    }
    if (els.openCookieBtn) {
      els.openCookieBtn.addEventListener('click', () => {
        els.cookieBanner.hidden = false;
      });
    }
  }

  // Initial render
  initCookieBanner();
  renderCalcRows();
  updateSummary();
})();
