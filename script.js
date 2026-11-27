'use strict';
document.addEventListener('DOMContentLoaded', () => {
  initBackground();
  initHeader();
  initDawnMode();
  initReveal();
  initCounters();
  initCalculator();
  initBreathing();
  initQuiz();
  initChecklist();
  initChallengeForm();
  initPrivacyModal();
  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
});

/* ---------- Утилиты ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* приватный режим */ }
  }
};

/* ---------- Тосты ---------- */
const TOAST_ICONS = { success: '#i-check', info: '#i-spark', warn: '#i-alert', error: '#i-x' };

function showToast(message, opts = {}) {
  const wrap = $('#toasts');
  if (!wrap) return;
  const { type = 'info', actionLabel, onAction, duration = 4200 } = opts;
  while (wrap.children.length >= 3) wrap.firstChild.remove();

  const toast = document.createElement('div');
  toast.className = `toast toast--${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<svg class="ic" aria-hidden="true"><use href="${TOAST_ICONS[type] || TOAST_ICONS.info}"/></svg>`;

  const msg = document.createElement('span');
  msg.className = 'toast__msg';
  msg.textContent = message;
  toast.appendChild(msg);

  let closed = false;
  function dismiss() {
    if (closed) return;
    closed = true;
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 300);
  }

  if (actionLabel && typeof onAction === 'function') {
    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'toast__action';
    action.textContent = actionLabel;
    action.addEventListener('click', () => { onAction(); dismiss(); });
    toast.appendChild(action);
  }

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast__close';
  close.setAttribute('aria-label', 'Закрыть уведомление');
  close.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-x"/></svg>';
  close.addEventListener('click', dismiss);
  toast.appendChild(close);

  wrap.appendChild(toast);
  setTimeout(dismiss, duration);
}

/* ---------- Конфетти (один rAF-цикл, авто-остановка) ---------- */
const Confetti = (() => {
  const COLORS = ['#38BDF8', '#22D3EE', '#F59E0B', '#FCD34D', '#34D399', '#FB7185', '#A78BFA'];
  let canvas, ctx, parts = [], raf = null, W = 0, H = 0;

  function ensure() {
    if (canvas) return;
    canvas = $('#confetti-canvas');
    ctx = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function burst(x, y, count = 130) {
    if (reduceMotion()) return;
    ensure();
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 6 + Math.random() * 9;
      parts.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        g: 0.16 + Math.random() * 0.08,
        drag: 0.985,
        size: 5 + Math.random() * 7,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        shape: Math.random() < 0.35 ? 'c' : 'r',
        life: 0,
        ttl: 80 + Math.random() * 50
      });
    }
    if (!raf) loop();
  }
  function burstAt(el, count) {
    if (!el) return;
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + Math.min(r.height * 0.3, 120), count);
  }
  function loop() {
    raf = requestAnimationFrame(loop);
    ctx.clearRect(0, 0, W, H);
    parts = parts.filter(p => p.life < p.ttl && p.y < H + 40);
    if (!parts.length) {
      cancelAnimationFrame(raf);
      raf = null;
      ctx.clearRect(0, 0, W, H);
      return;
    }
    for (const p of parts) {
      p.life++;
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.g;
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.globalAlpha = Math.max(1 - p.life / p.ttl, 0);
      ctx.fillStyle = p.color;
      if (p.shape === 'c') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }
  return { burst, burstAt };
})();

/* ---------- Фон: звёзды ---------- */
function initBackground() {
  const stars = $('#stars');
  if (!stars) return;
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('span');
    s.className = 'star';
    const size = 1 + Math.random() * 2.2;
    s.style.left = (Math.random() * 100) + '%';
    s.style.top = (Math.random() * 72) + '%';
    s.style.width = size + 'px';
    s.style.height = size + 'px';
    s.style.animationDelay = (Math.random() * 5) + 's';
    s.style.animationDuration = (2.6 + Math.random() * 3.4) + 's';
    stars.appendChild(s);
  }
}

/* ---------- Шапка: прогресс, scrollspy, параллакс, бургер, «наверх» ---------- */
function initHeader() {
  const header = $('#site-header');
  const bar = $('#scroll-progress');
  const toggle = $('#nav-toggle');
  const toTop = $('#to-top');
  const links = $$('.nav__link');
  const sections = links.map(l => document.getElementById(l.dataset.section)).filter(Boolean);
  const orbs = $$('.orb');
  let ticking = false;

  function update() {
    ticking = false;
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 10);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    toTop.classList.toggle('is-visible', y > 700);

    if (!reduceMotion()) {
      orbs.forEach(o => {
        const speed = parseFloat(o.dataset.speed || '0');
        o.style.transform = `translate3d(0, ${y * speed * -1}px, 0)`;
      });
    }

    const probe = y + header.offsetHeight + 140;
    let current = null;
    sections.forEach(sec => { if (sec.offsetTop <= probe) current = sec.id; });
    links.forEach(l => {
      const active = l.dataset.section === current;
      l.classList.toggle('is-active', active);
      if (active) l.setAttribute('aria-current', 'true');
      else l.removeAttribute('aria-current');
    });
  }

  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();

  function closeNav() {
    header.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
  }
  toggle.addEventListener('click', () => {
    const open = header.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  links.forEach(l => l.addEventListener('click', closeNav));
  document.addEventListener('click', e => {
    if (header.classList.contains('nav-open') && !header.contains(e.target)) closeNav();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('nav-open')) { closeNav(); toggle.focus(); }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 860) closeNav(); });

  toTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
  });
}

/* ---------- Режим тишины (точка выбора) ---------- */
function initDawnMode() {
  const btn = $('#power-toggle');
  const label = $('#power-label');
  const caption = $('#scene-caption');
  const modeText = $('#scene-mode-text');
  const KEY = 'db_dawn';

  function apply(on, announce) {
    document.body.classList.toggle('dawn', on);
    btn.setAttribute('aria-pressed', String(on));
    label.textContent = on ? 'Включить экран' : 'Выключить экран';
    caption.textContent = on
      ? 'Экран погас. Начался рассвет твоего дня.'
      : 'Нажми на кнопку питания — сделай свою точку выбора.';
    modeText.textContent = on ? 'Режим тишины' : 'Экран включён';
    store.set(KEY, on);
    if (announce) {
      showToast(
        on ? 'Режим тишины включён — рассвет начался.' : 'Экран включён. Выбор всегда за тобой.',
        { type: on ? 'success' : 'info' }
      );
    }
  }

  apply(Boolean(store.get(KEY, false)), false);
  btn.addEventListener('click', () => apply(!document.body.classList.contains('dawn'), true));
}

/* ---------- Появление секций ---------- */
function initReveal() {
  const els = $$('.reveal');
  if (!('IntersectionObserver' in window) || reduceMotion()) {
    els.forEach(el => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  els.forEach(el => io.observe(el));
}

/* ---------- Анимированные счётчики ---------- */
function initCounters() {
  const els = $$('.stat__value');
  const fmt = (v, d) => d > 0 ? v.toFixed(d).replace('.', ',') : String(Math.round(v));

  function run(el) {
    const target = parseFloat(el.dataset.target);
    const dec = parseInt(el.dataset.decimals || '0', 10);
    const pre = el.dataset.prefix || '';
    const suf = el.dataset.suffix || '';
    if (reduceMotion()) { el.textContent = pre + fmt(target, dec) + suf; return; }
    const dur = 1400;
    const t0 = performance.now();
    function step(now) {
      const p = Math.min((now - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + fmt(target * eased, dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  if (!('IntersectionObserver' in window)) { els.forEach(run); return; }
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) { run(entry.target); obs.unobserve(entry.target); }
    });
  }, { threshold: 0.6 });
  els.forEach(el => io.observe(el));
}

/* ---------- Калькулятор ---------- */
function initCalculator() {
  const box = $('#calc-box');
  const range = $('#hours-range');
  const hours = $('#hours-display');
  const days = $('#days-year');
  const percent = $('#calc-percent');
  const advice = $('#calc-advice');
  const donut = $('#donut-progress');
  const live = $('#calc-live');
  const eq = { books: $('#eq-books'), km: $('#eq-km'), films: $('#eq-films') };
  const presets = $$('.calc-preset');

  const DAYS_IN_YEAR = 365;
  const HOURS_IN_DAY = 24;
  const RADIUS = 84;                          // радиус окружности диаграммы (viewBox 200×200)
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS; // длина окружности = 2πr ≈ 527.79
  donut.style.strokeDasharray = String(CIRCUMFERENCE);

  const ADVICE = {
    low: 'Отличный результат! Вы уверенно контролируете своё экранное время.',
    mid: 'Умеренный уровень. Попробуйте убрать телефон за 1 час до сна, чтобы освободить ещё ~15 дней в году.',
    high: 'Высокая нагрузка! Столько времени хватило бы на изучение нового языка или освоение профессии.'
  };

  function announce() {
    live.textContent = `${days.textContent} дней в году — ${percent.textContent}.`;
  }

  function update() {
    const v = Number(range.value);
    const min = Number(range.min), max = Number(range.max);
    box.style.setProperty('--fill', ((v - min) / (max - min) * 100) + '%');
    hours.textContent = `${v} ч.`;
    range.setAttribute('aria-valuetext', `${v} ч в день`);

    const totalHours = v * DAYS_IN_YEAR;
    const daysLost = Math.round(totalHours / HOURS_IN_DAY);
    const pct = Math.round(daysLost / DAYS_IN_YEAR * 100);
    days.textContent = String(daysLost);
    percent.textContent = `${pct}% года`;
    donut.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - daysLost / DAYS_IN_YEAR));

    const state = v <= 2 ? 'low' : v <= 5 ? 'mid' : 'high';
    box.dataset.state = state;
    donut.setAttribute('stroke', `url(#grad-${state})`);
    advice.textContent = ADVICE[state];

    eq.books.textContent = String(Math.round(totalHours / 8));
    eq.km.textContent = String(Math.round(totalHours * 4));
    eq.films.textContent = String(Math.round(totalHours / 2));

    presets.forEach(p => p.classList.toggle('is-active', Number(p.dataset.hours) === v));
  }

  range.addEventListener('input', update);
  range.addEventListener('change', announce);
  presets.forEach(p => p.addEventListener('click', () => {
    range.value = p.dataset.hours;
    update();
    announce();
  }));
  update();
}

/* ---------- Дыхательная практика 4-4-6 ---------- */
function initBreathing() {
  const circle = $('#breath-circle');
  const phaseEl = $('#breath-phase');
  const countEl = $('#breath-count');
  const btn = $('#breath-toggle');
  const btnLabel = $('#breath-label');
  const cyclesEl = $('#breath-cycles');
  const live = $('#breath-live');

  const PHASES = [
    { name: 'Вдох',  dur: 4, from: 1,    to: 1.32 },
    { name: 'Пауза', dur: 4, from: 1.32, to: 1.32 },
    { name: 'Выдох', dur: 6, from: 1.32, to: 1 }
  ];
  const TOTAL = PHASES.reduce((s, p) => s + p.dur, 0);
  const ease = p => (1 - Math.cos(Math.PI * p)) / 2;

  let running = false, raf = null, t0 = 0, lastPhase = -1;

  function tick(now) {
    const t = (now - t0) / 1000;
    const ct = t % TOTAL;
    let acc = 0, idx = 0, local = 0;
    for (let i = 0; i < PHASES.length; i++) {
      if (ct < acc + PHASES[i].dur) { idx = i; local = ct - acc; break; }
      acc += PHASES[i].dur;
    }
    const ph = PHASES[idx];
    const p = local / ph.dur;
    const scale = reduceMotion() ? 1 : ph.from + (ph.to - ph.from) * ease(p);
    circle.style.transform = `scale(${scale.toFixed(3)})`;
    circle.style.setProperty('--glow', ((scale - 1) / 0.32).toFixed(3));
    countEl.textContent = String(Math.ceil(ph.dur - local));
    if (idx !== lastPhase) {
      lastPhase = idx;
      phaseEl.textContent = ph.name;
      live.textContent = ph.name;
    }
    cyclesEl.textContent = 'Цикл ' + (Math.floor(t / TOTAL) + 1);
    raf = requestAnimationFrame(tick);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    lastPhase = -1;
    circle.style.transform = 'scale(1)';
    circle.style.setProperty('--glow', '0');
    phaseEl.textContent = 'Готовы?';
    countEl.textContent = '4·4·6';
    cyclesEl.textContent = '3 цикла ≈ 42 секунды';
    btnLabel.textContent = 'Начать дыхание';
    btn.classList.remove('is-active');
    btn.setAttribute('aria-pressed', 'false');
    live.textContent = 'Дыхательная практика остановлена.';
  }

  btn.addEventListener('click', () => {
    if (running) { stop(); return; }
    running = true;
    t0 = performance.now();
    lastPhase = -1;
    btnLabel.textContent = 'Остановить';
    btn.classList.add('is-active');
    btn.setAttribute('aria-pressed', 'true');
    raf = requestAnimationFrame(tick);
  });
}

/* ---------- Экспресс-тест ---------- */
function initQuiz() {
  const quizData = [
    {
      question: 'Что вы делаете в первые 10 минут после пробуждения?',
      options: [
        { text: 'Делаю зарядку, умываюсь, завтракаю', score: 0 },
        { text: 'Проверяю время и погоду', score: 1 },
        { text: 'Сразу открываю соцсети или мессенджеры', score: 2 }
      ]
    },
    {
      question: 'Как вы реагируете, если забыли телефон дома?',
      options: [
        { text: 'Спокойно продолжаю день без него', score: 0 },
        { text: 'Немного переживаю, но быстро отвлекаюсь', score: 1 },
        { text: 'Чувствую сильную тревогу и возвращаюсь за ним', score: 2 }
      ]
    },
    {
      question: 'Проверяете ли вы уведомления во время живого общения с друзьями?',
      options: [
        { text: 'Никогда, телефон лежит в сумке или кармане', score: 0 },
        { text: 'Только если жду важный звонок', score: 1 },
        { text: 'Постоянно смотрю на экран', score: 2 }
      ]
    },
    {
      question: 'Как часто вы засыпаете со смартфоном в руках?',
      options: [
        { text: 'Почти никогда', score: 0 },
        { text: 'Иногда перед выходными', score: 1 },
        { text: 'Почти каждый вечер', score: 2 }
      ]
    },
    {
      question: 'Можете ли вы посмотреть фильм, не отвлекаясь на телефон?',
      options: [
        { text: 'Да, легко', score: 0 },
        { text: 'Иногда проверяю сообщения', score: 1 },
        { text: 'Нет, постоянно листаю ленту параллельно', score: 2 }
      ]
    }
  ];
  const LETTERS = ['А', 'Б', 'В'];
  const MAX_SCORE = quizData.length * 2;

  let step = 0, score = 0, locked = false;

  const box = $('#quiz-box');
  const content = $('#quiz-content');
  const result = $('#quiz-result');
  const body = $('#quiz-body');
  const stepEl = $('#quiz-step');
  const qEl = $('#quiz-question');
  const opts = $('#quiz-options');
  const bar = $('#quiz-progress-bar');
  const progress = $('#quiz-progress');
  const restart = $('#quiz-restart');
  const rTitle = $('#result-title');
  const rDesc = $('#result-desc');
  const rIcon = $('#result-icon');
  const marker = $('#result-marker');

  function render(focus) {
    const item = quizData[step];
    stepEl.textContent = `Вопрос ${step + 1} из ${quizData.length}`;
    qEl.textContent = item.question;
    bar.style.width = ((step + 1) / quizData.length * 100) + '%';
    progress.setAttribute('aria-valuenow', String(step + 1));

    opts.textContent = '';
    item.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option-btn';
      const letter = document.createElement('span');
      letter.className = 'quiz-option-letter';
      letter.textContent = LETTERS[i];
      letter.setAttribute('aria-hidden', 'true');
      const txt = document.createElement('span');
      txt.textContent = opt.text;
      btn.append(letter, txt);
      btn.addEventListener('click', () => answer(opt.score, btn));
      opts.appendChild(btn);
    });

    body.classList.remove('q-anim');
    void body.offsetWidth; // перезапуск анимации
    body.classList.add('q-anim');

    if (focus) {
      qEl.setAttribute('tabindex', '-1');
      qEl.focus({ preventScroll: true });
    }
  }

  function answer(s, btn) {
    if (locked) return;
    locked = true;
    btn.classList.add('is-chosen');
    score += s;
    setTimeout(() => {
      locked = false;
      step++;
      if (step < quizData.length) render(true);
      else showResult();
    }, 260);
  }

  function showResult() {
    content.classList.add('hidden');
    result.classList.remove('hidden');

    let tier, icon, title, desc;
    if (score <= 3) {
      tier = 'low'; icon = '#i-leaf';
      title = `Ваш результат: ${score} из ${MAX_SCORE} — Мастер цифрового баланса`;
      desc = 'Гаджеты для вас — лишь удобный инструмент. Вы умеете отдыхать без экрана и цените живое общение.';
    } else if (score <= 7) {
      tier = 'mid'; icon = '#i-target';
      title = `Ваш результат: ${score} из ${MAX_SCORE} — Умеренная привязанность`;
      desc = 'Вы соблюдаете баланс, но иногда соцсети забирают больше времени, чем планировалось. Попробуйте выполнить наш чек-лист!';
    } else {
      tier = 'high'; icon = '#i-alert';
      title = `Ваш результат: ${score} из ${MAX_SCORE} — Высокий риск цифровой усталости`;
      desc = 'Смартфон занимает слишком много места в вашей жизни. Рекомендуем начать 7-дневный цифровой детокс прямо сегодня.';
    }

    box.dataset.tier = tier;
    rTitle.textContent = title;
    rDesc.textContent = desc;
    rIcon.innerHTML = `<svg class="ic" aria-hidden="true"><use href="${icon}"/></svg>`;
    marker.style.left = (score / MAX_SCORE * 100) + '%';
    marker.parentElement.setAttribute('aria-label', `Оценка ${score} из ${MAX_SCORE}`);

    rTitle.setAttribute('tabindex', '-1');
    rTitle.focus({ preventScroll: true });
    if (tier === 'low') Confetti.burstAt(result, 90);
  }

  restart.addEventListener('click', () => {
    step = 0; score = 0;
    result.classList.add('hidden');
    content.classList.remove('hidden');
    render(true);
  });

  render(false);
}

/* ---------- Чек-лист (делегирование + localStorage + undo) ---------- */
function initChecklist() {
  const list = $('#checklist-items');
  const boxes = $$('.checkbox-input', list);
  const counter = $('#checklist-counter');
  const bar = $('#checklist-bar');
  const progress = $('#checklist-progress');
  const done = $('#checklist-done');
  const reset = $('#checklist-reset');
  const KEY = 'digital_balance_tasks';

  let state = store.get(KEY, {});
  if (typeof state !== 'object' || state === null) state = {};
  boxes.forEach(cb => { cb.checked = Boolean(state[cb.dataset.task]); });

  function update(celebrate) {
    const n = boxes.filter(cb => cb.checked).length;
    counter.textContent = `${n} / ${boxes.length}`;
    bar.style.width = (n / boxes.length * 100) + '%';
    progress.setAttribute('aria-valuenow', String(n));
    const full = n === boxes.length;
    const wasFull = !done.classList.contains('hidden');
    done.classList.toggle('hidden', !full);
    if (full && !wasFull && celebrate) {
      Confetti.burstAt(done, 160);
      showToast('Все 5 шагов выполнены. Отличный день!', { type: 'success' });
    }
  }

  list.addEventListener('change', e => {
    const cb = e.target.closest('.checkbox-input');
    if (!cb) return;
    state[cb.dataset.task] = cb.checked;
    store.set(KEY, state);
    update(true);
  });

  reset.addEventListener('click', () => {
    const hadAny = boxes.some(cb => cb.checked);
    if (!hadAny) {
      showToast('Пока нечего сбрасывать — отметь первый шаг.', { type: 'info' });
      return;
    }
    const snapshot = { ...state };
    boxes.forEach(cb => { cb.checked = false; });
    state = {};
    store.set(KEY, state);
    update(false);
    showToast('Прогресс сброшен.', {
      type: 'warn',
      actionLabel: 'Вернуть',
      onAction: () => {
        state = { ...snapshot };
        boxes.forEach(cb => { cb.checked = Boolean(state[cb.dataset.task]); });
        store.set(KEY, state);
        update(false);
        showToast('Прогресс восстановлен.', { type: 'success' });
      }
    });
  });

  update(false);
}

/* ---------- Челлендж: форма + карточка + PNG ---------- */
function initChallengeForm() {
  const form = $('#challenge-form');
  const name = $('#user-name');
  const goal = $('#user-goal');
  const agree = $('#privacy-agree');
  const errs = { name: $('#name-error'), goal: $('#goal-error'), privacy: $('#privacy-error') };
  const counter = $('#goal-counter');
  const card = $('#participant-card');
  const avatar = $('#pc-avatar');
  const pcName = $('#pc-name');
  const pcGoal = $('#pc-goal');
  const pcDate = $('#pc-date');
  const dl = $('#pc-download');
  const edit = $('#pc-edit');
  const KEY = 'db_participant';

  let participant = store.get(KEY, null);

  goal.addEventListener('input', () => { counter.textContent = `${goal.value.length}/140`; });

  function setError(input, el, msg) {
    el.textContent = msg;
    if (input) {
      input.classList.toggle('is-invalid', Boolean(msg));
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
  }
  function fmtDate(ts) {
    return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function initials(n) {
    return n.trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');
  }
  function renderCard() {
    avatar.textContent = initials(participant.name);
    pcName.textContent = `Участник челленджа: ${participant.name}`;
    pcGoal.textContent = `Цель на 7 дней: «${participant.goal}». Удачи в достижении баланса!`;
    pcDate.textContent = 'Старт: ' + fmtDate(participant.date);
    form.classList.add('hidden');
    card.classList.remove('hidden');
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const n = name.value.trim();
    const g = goal.value.trim();
    let ok = true, first = null;

    setError(name, errs.name, '');
    setError(goal, errs.goal, '');
    setError(agree, errs.privacy, '');

    if (n.length < 2) { setError(name, errs.name, 'Введите имя (минимум 2 символа).'); ok = false; first = first || name; }
    if (g.length < 5) { setError(goal, errs.goal, 'Опишите вашу цель (минимум 5 символов).'); ok = false; first = first || goal; }
    if (!agree.checked) { setError(agree, errs.privacy, 'Необходимо согласие с политикой конфиденциальности.'); ok = false; first = first || agree; }
    if (!ok) { first.focus(); return; }

    participant = { name: n, goal: g, date: Date.now() };
    store.set(KEY, participant);
    renderCard();
    Confetti.burstAt(card, 140);
    showToast('Ты в челлендже! Карточка сохранена в браузере.', { type: 'success' });
  });

  edit.addEventListener('click', () => {
    card.classList.add('hidden');
    form.classList.remove('hidden');
    name.value = participant.name;
    goal.value = participant.goal;
    counter.textContent = `${goal.value.length}/140`;
    agree.checked = true;
    name.focus();
  });

  dl.addEventListener('click', async () => {
    try {
      if (document.fonts && document.fonts.load) {
        await Promise.all([
          document.fonts.load('800 64px "Unbounded"', 'АБВ'),
          document.fonts.load('600 30px "Manrope"', 'АБВ')
        ]).catch(() => {});
      }
      const url = await drawParticipantCard(participant);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tochka-vybora-kartochka.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Карточка скачана — покажи её друзьям.', { type: 'success' });
    } catch (err) {
      showToast('Не удалось создать изображение. Попробуй ещё раз.', { type: 'error' });
    }
  });

  if (participant && participant.name && participant.goal) renderCard();
}

/* Отрисовка PNG-карточки участника */
function drawParticipantCard(p) {
  return new Promise((resolve, reject) => {
    const W = 1200, H = 720;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) { reject(new Error('no ctx')); return; }

    function rr(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function blob(x, y, r, color) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    function wrap(text, maxWidth, maxLines) {
      const words = text.split(/\s+/);
      const lines = [];
      let line = '';
      for (const w of words) {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > maxWidth && line) {
          lines.push(line);
          line = w;
          if (lines.length === maxLines) break;
        } else line = test;
      }
      if (lines.length < maxLines && line) lines.push(line);
      if (lines.length === maxLines && words.join(' ') !== lines.join(' ')) {
        let last = lines[maxLines - 1];
        while (ctx.measureText(last + '…').width > maxWidth && last.length) last = last.slice(0, -1);
        lines[maxLines - 1] = last + '…';
      }
      return lines;
    }

    // Фон
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0B1026');
    bg.addColorStop(0.55, '#141B3C');
    bg.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    blob(980, 110, 320, 'rgba(34,211,238,.30)');
    blob(140, 660, 300, 'rgba(245,158,11,.28)');
    blob(620, 720, 240, 'rgba(52,211,153,.16)');

    // Рамка
    rr(14, 14, W - 28, H - 28, 30);
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Логотип
    const lg = ctx.createLinearGradient(64, 56, 112, 104);
    lg.addColorStop(0, '#22D3EE'); lg.addColorStop(0.5, '#818CF8'); lg.addColorStop(1, '#F59E0B');
    ctx.beginPath(); ctx.arc(88, 80, 24, 0, Math.PI * 2); ctx.fillStyle = lg; ctx.fill();
    ctx.beginPath();
    const cx = 88, cy = 80, r = 15, k = 0.28;
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * k, cy - r * k); ctx.lineTo(cx + r, cy);
    ctx.lineTo(cx + r * k, cy + r * k); ctx.lineTo(cx, cy + r);
    ctx.lineTo(cx - r * k, cy + r * k); ctx.lineTo(cx - r, cy);
    ctx.lineTo(cx - r * k, cy - r * k);
    ctx.closePath(); ctx.fillStyle = '#0B1026'; ctx.fill();

    ctx.fillStyle = '#EAF0FB';
    ctx.font = '700 24px "Unbounded", "Manrope", sans-serif';
    ctx.fillText('ЦИФРОВОЙ БАЛАНС', 128, 90);

    // Заголовок
    ctx.fillStyle = '#FCD34D';
    ctx.font = '800 22px "Manrope", sans-serif';
    ctx.fillText('УЧАСТНИК 7-ДНЕВНОГО ЧЕЛЛЕНДЖА «ТОЧКА ВЫБОРА»', 80, 178);

    // Имя (авто-уменьшение)
    let size = 64;
    ctx.font = `800 ${size}px "Unbounded", "Manrope", sans-serif`;
    while (ctx.measureText(p.name).width > 1040 && size > 32) {
      size -= 2;
      ctx.font = `800 ${size}px "Unbounded", "Manrope", sans-serif`;
    }
    ctx.fillStyle = '#F4F7FF';
    ctx.fillText(p.name, 80, 262);

    // Цель
    ctx.font = '500 30px "Manrope", sans-serif';
    ctx.fillStyle = '#C9D4E8';
    const lines = wrap('«' + p.goal + '»', 1040, 3);
    lines.forEach((line, i) => ctx.fillText(line, 80, 330 + i * 44));

    // Дата
    const date = new Date(p.date).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
    ctx.font = '600 24px "Manrope", sans-serif';
    ctx.fillStyle = '#9AA8C2';
    ctx.fillText('Старт: ' + date, 80, 486);

    // 7 дней
    ctx.font = '800 16px "Manrope", sans-serif';
    ctx.fillStyle = '#6B7A96';
    ctx.fillText('ДЕНЬ 1 ИЗ 7', 80, 536);
    for (let i = 0; i < 7; i++) {
      const x = 98 + i * 66, y = 578;
      ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2);
      if (i === 0) {
        const dg = ctx.createLinearGradient(x - 18, y - 18, x + 18, y + 18);
        dg.addColorStop(0, '#FCD34D'); dg.addColorStop(1, '#FB923C');
        ctx.save();
        ctx.shadowColor = 'rgba(245,158,11,.7)'; ctx.shadowBlur = 20;
        ctx.fillStyle = dg; ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#201002';
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = '#8FA0BC';
      }
      ctx.font = '800 15px "Manrope", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x, y + 5);
      ctx.textAlign = 'left';
    }

    // Подпись
    ctx.font = '600 24px "Manrope", sans-serif';
    ctx.fillStyle = '#FCD34D';
    ctx.fillText('жизнь за пределами экрана', 80, 664);
    ctx.font = '700 18px "Manrope", sans-serif';
    ctx.fillStyle = '#6B7A96';
    ctx.textAlign = 'right';
    ctx.fillText('ТОЧКА ВЫБОРА · ' + new Date().getFullYear(), W - 80, 664);
    ctx.textAlign = 'left';

    canvas.toBlob(blob => {
      if (!blob) { reject(new Error('blob failed')); return; }
      resolve(URL.createObjectURL(blob));
    }, 'image/png');
  });
}

/* ---------- Модальное окно: focus-trap, Escape, возврат фокуса ---------- */
function initPrivacyModal() {
  const modal = $('#privacy-modal');
  const dialog = $('.modal__content', modal);
  const closeBtn = $('#close-privacy');
  const ok = $('#privacy-ok');
  const openers = ['#open-privacy', '#footer-privacy'].map(s => $(s)).filter(Boolean);
  let lastFocus = null;

  function open() {
    lastFocus = document.activeElement;
    modal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    closeBtn.focus();
  }
  function close() {
    modal.classList.add('hidden');
    document.body.classList.remove('modal-open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  openers.forEach(b => b.addEventListener('click', open));
  closeBtn.addEventListener('click', close);
  ok.addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });

  modal.addEventListener('keydown', e => {
    if (e.key === 'Escape') { close(); return; }
    if (e.key !== 'Tab') return;
    const focusable = $$('button, [href], input, textarea, [tabindex]:not([tabindex="-1"])', dialog)
      .filter(el => el.offsetParent !== null);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}