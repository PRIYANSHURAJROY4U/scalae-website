const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v) => Math.max(0, Math.min(1, v));
const root = document.documentElement;

// Preloader: counts to 100 once per session, then reveals the hero
const pre = $('.preloader');
const ready = () => { pre.classList.add('done'); root.classList.add('ready'); };
let seen = false;
try { seen = sessionStorage.getItem('scalae-seen') === '1'; sessionStorage.setItem('scalae-seen', '1'); } catch (e) {}
if (still || seen) { pre.style.display = 'none'; ready(); }
else {
  const t0 = performance.now(), num = $('.count span', pre);
  const tick = (t) => {
    const k = clamp((t - t0) / 1300), e = 1 - (1 - k) ** 3;
    num.textContent = Math.round(e * 100);
    pre.style.setProperty('--p', e);
    k < 1 ? requestAnimationFrame(tick) : setTimeout(ready, 150);
  };
  requestAnimationFrame(tick);
}

// Mobile menu
const burger = $('.burger'), mnav = $('#mnav');
const setMenu = (open) => {
  mnav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', open);
  root.style.overflow = open ? 'hidden' : '';
};
burger.onclick = () => setMenu(!mnav.classList.contains('open'));
mnav.onclick = (e) => e.target.closest('a') && setMenu(false);
addEventListener('keydown', (e) => e.key === 'Escape' && setMenu(false));

// Scroll: progress bar, hide-on-scroll nav, pinned story
const story = $('.story'), says = $$('.say'), rise = $$('.rise i'), nav = $('.nav'), bar = $('.progress');
let lastY = 0, queued = false;
function onScroll() {
  queued = false;
  const y = scrollY;
  bar.style.setProperty('--p', y / Math.max(1, root.scrollHeight - innerHeight));
  nav.classList.toggle('hidden', y > 300 && y > lastY && !mnav.classList.contains('open'));
  lastY = y;
  if (still) return;
  const r = story.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = clamp(-r.top / (r.height - innerHeight)) * says.length;
  const at = Math.min(says.length - 1, Math.floor(p));
  says.forEach((s, i) => {
    s.classList.toggle('on', i === at);
    s.style.setProperty('--w', 1 - (1 - clamp((p - i) * 1.25)) ** 2);
  });
  rise.forEach((b, i) => b.style.setProperty('--s', clamp(p - i)));
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } };
addEventListener('scroll', queue, {passive: true});
addEventListener('resize', queue);
onScroll();

// Reveals and counters
const count = (el) => {
  const end = +el.dataset.n, tail = el.textContent.replace(/^\d+/, ''), t0 = performance.now();
  const step = (t) => {
    const k = clamp((t - t0) / 1400);
    el.textContent = Math.round(end * (1 - (1 - k) ** 4)) + tail;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
const io = new IntersectionObserver((list) => list.forEach((e) => {
  if (!e.isIntersecting) return;
  io.unobserve(e.target);
  e.target.classList.add('in');
  const n = $('[data-n]', e.target);
  if (n && !still) count(n);
}), {threshold: 0.12});
$$('[data-r]').forEach((el) => io.observe(el));

// Spotlight on bento cells
$$('.cell').forEach((c) => c.addEventListener('pointermove', (e) => {
  const b = c.getBoundingClientRect();
  c.style.setProperty('--mx', e.clientX - b.left + 'px');
  c.style.setProperty('--my', e.clientY - b.top + 'px');
}));

// Cursor (fine pointers only)
if (matchMedia('(pointer: fine)').matches && !still) {
  const ring = $('.cursor'), dot = $('.cursor-dot'), label = $('span', ring);
  root.classList.add('has-cursor');
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, magnet = null;
  const loop = () => {
    rx += (x - rx) * 0.18; ry += (y - ry) * 0.18;
    ring.style.translate = `${rx}px ${ry}px`; dot.style.translate = `${x}px ${y}px`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    ring.classList.remove('hide'); dot.classList.remove('hide');
    if (magnet) {
      const b = magnet.getBoundingClientRect();
      magnet.style.transform = `translate(${(x - b.left - b.width / 2) * 0.3}px, ${(y - b.top - b.height / 2) * 0.3}px)`;
    }
  });
  addEventListener('pointerover', (e) => {
    const t = e.target, lab = t.closest('[data-cursor]'), link = t.closest('a, button, label, select, [role=tab]'), mag = t.closest('[data-magnetic]');
    if (mag !== magnet) { if (magnet) magnet.style.transform = ''; magnet = mag; }
    ring.classList.toggle('is-label', !!lab);
    ring.classList.toggle('is-link', !lab && !!link);
    label.textContent = lab ? lab.dataset.cursor : '';
  });
  document.addEventListener('pointerleave', () => { ring.classList.add('hide'); dot.classList.add('hide'); });
}

// Glass loop in the hero, paused offscreen
const loop = $('.disc video');
if (!still) new IntersectionObserver(([e]) => e.isIntersecting ? loop.play().catch(() => {}) : loop.pause()).observe(loop);

const lockScroll = (on) => { root.style.overflow = on ? 'hidden' : ''; };

// Intro film opens out of the disc
const film = $('.film'), reel = $('video', film);
$$('[data-film]').forEach((b) => b.onclick = () => {
  const r = b.getBoundingClientRect();
  film.style.setProperty('--x', r.left + r.width / 2 + 'px');
  film.style.setProperty('--y', r.top + r.height / 2 + 'px');
  film.style.setProperty('--r', r.width / 2 + 'px');
  film.showModal(); lockScroll(true);
  reel.currentTime = 0; reel.play().catch(() => {});
});
$('.close', film).onclick = () => film.close();
film.onclose = () => { reel.pause(); lockScroll(false); };
reel.onended = () => film.close();

// Industry tabs (arrow keys move between tabs)
const tabs = $$('[role=tab]');
const pick = (t, focus) => {
  tabs.forEach((x) => {
    const on = x === t;
    x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
    $('#' + x.getAttribute('aria-controls')).hidden = !on;
  });
  if (focus) t.focus();
};
tabs.forEach((t, i) => {
  t.onclick = () => pick(t);
  t.onkeydown = (e) => {
    const d = {ArrowRight: 1, ArrowLeft: -1}[e.key];
    if (d) { e.preventDefault(); pick(tabs[(i + d + tabs.length) % tabs.length], true); }
  };
});

// Deck viewer: slides as images in a swipeable track
const DECKS = {
  restaurants: ['Restaurants & cafes deck', 7], clinics: ['Clinics deck', 7], 'hotels-travel': ['Hotels & travel deck', 7],
  'real-estate': ['Real estate deck', 7], salons: ['Salons deck', 7], portfolio: ['SCALAE portfolio', 13],
};
const viewer = $('.viewer'), track = $('.v-track', viewer), counter = $('.v-count', viewer);
const prev = $('.v-prev', viewer), next = $('.v-next', viewer);
const current = () => Math.round(track.scrollLeft / track.clientWidth);
const sync = () => {
  const i = current(), n = track.children.length;
  counter.textContent = `${i + 1} / ${n}`;
  prev.disabled = i === 0; next.disabled = i === n - 1;
};
const go = (i) => track.scrollTo({left: i * track.clientWidth, behavior: still ? 'auto' : 'smooth'});
track.addEventListener('scroll', () => requestAnimationFrame(sync), {passive: true});
prev.onclick = () => go(current() - 1);
next.onclick = () => go(current() + 1);
addEventListener('keydown', (e) => {
  if (!viewer.open) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(current() + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(current() - 1); }
});
$('.close', viewer).onclick = () => viewer.close();
viewer.onclose = () => lockScroll(false);
$$('[data-deck]').forEach((b) => b.addEventListener('click', () => {
  const slug = b.dataset.deck, [title, n] = DECKS[slug], start = (+b.dataset.start || 1) - 1;
  $('#v-title').textContent = title;
  $('.v-dl', viewer).href = `assets/decks/scalae-${slug}.pdf`;
  track.innerHTML = Array.from({length: n}, (_, i) =>
    `<figure><img src="assets/decks/${slug}/${String(i + 1).padStart(2, '0')}.jpg" width="1600" height="900" alt="${title}, slide ${i + 1} of ${n}" ${Math.abs(i - start) > 1 ? 'loading="lazy"' : ''}></figure>`).join('');
  viewer.showModal(); lockScroll(true);
  track.scrollLeft = start * track.clientWidth;
  sync(); track.focus();
}));

// Portfolio rail arrows
const rail = $('.rail');
const step = () => rail.firstElementChild.getBoundingClientRect().width + 18;
$('.rail-prev').onclick = () => rail.scrollBy({left: -step(), behavior: 'smooth'});
$('.rail-next').onclick = () => rail.scrollBy({left: step(), behavior: 'smooth'});

// Case-study links preselect the project type; the form hands off to WhatsApp
const form = $('form');
$$('[data-project]').forEach((a) => a.addEventListener('click', () => { form.elements.type.value = a.dataset.project; }));
form.onsubmit = (e) => {
  e.preventDefault();
  const d = new FormData(form);
  const text = [['Name', 'name'], ['Company', 'company'], ['Phone', 'phone'], ['Email', 'email'], ['Project', 'type']]
    .filter(([, k]) => d.get(k)).map(([l, k]) => `${l}: ${d.get(k)}`).concat('', d.get('message')).join('\n');
  window.open('https://wa.me/918310582071?text=' + encodeURIComponent(text), '_blank', 'noopener');
  $('[role=status]', form).textContent = 'WhatsApp opened in a new tab. Press send there to reach us.';
};
