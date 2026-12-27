import { escapeHtml } from "../templates/layout.mjs";

export const INTENT_USE_CASE = {
  sleep: { href: "/for/sleep/", label: "More for Sleep" },
  focus: { href: "/for/focus/", label: "More for Focus" },
  relax: { href: "/for/relax/", label: "More for Relaxation" },
  mask: { href: "/for/noise-masking/", label: "More for Noise Masking" }
};

export const COMPLEMENTARY_SOUNDS = {
  "air-conditioner": ["deep-brown-noise", "soft-brown-noise", "rainy-window"],
  "fireplace-crackle": ["rainy-window", "forest-stream", "subtle-crickets"],
  "soft-synth-pad": ["soft-brown-noise", "rainy-window", "forest-at-night"]
};

export function renderSoundCard(id, s) {
  const thumb = s.thumb || `/assets/sounds/${id}.webp`;
  return `<a class="card card--sound" href="/sounds/${id}/">
    <div class="card__body">
      <div class="card__row">
        <img class="card__thumb" src="${escapeHtml(thumb)}" alt="" width="56" height="56">
        <div>
          <span class="eyebrow">${escapeHtml(s.category)}</span>
          <h3>${escapeHtml(s.name)}</h3>
        </div>
      </div>
      <p>${escapeHtml(s.short)}</p>
    </div>
  </a>`;
}

export function renderPlaceCard(p, headingTag = "h3") {
  return `<a class="card" href="/places/${p.id}/" data-intent="${escapeHtml(p.intent)}" data-also="${escapeHtml(p.also.join(","))}">
    <img class="card__img" src="/assets/places/${p.id}-sm.webp" alt="${escapeHtml(p.name)}" width="480" height="300">
    <div class="card__body">
      <span class="eyebrow">${escapeHtml(p.intent)} · ${escapeHtml(p.duration)}</span>
      <${headingTag}>${escapeHtml(p.name)}</${headingTag}>
      <p>${escapeHtml(p.short)}</p>
    </div>
  </a>`;
}

export function renderFilterScript(groupName, matchFnBody) {
  return `<script>
(() => {
  const row = document.querySelector('[data-filter-group="${groupName}"]');
  const grid = row && row.nextElementSibling;
  if (!row || !grid) return;
  const chips = Array.from(row.querySelectorAll('.chip'));
  const cards = Array.from(grid.querySelectorAll(':scope > .card'));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cs = getComputedStyle(document.documentElement);
  const duration = parseFloat(cs.getPropertyValue('--dur-short')) || 220;
  const easing = cs.getPropertyValue('--ease-out').trim() || 'cubic-bezier(0.16,1,0.3,1)';
  row.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip[data-filter]');
    if (!btn) return;
    const val = btn.dataset.filter;
    chips.forEach((c) => {
      const active = c === btn;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (reduce) {
      cards.forEach((card) => {
        card.hidden = val !== 'all' && !(${matchFnBody});
      });
      return;
    }
    // Bridge the grid's height and the survivors' old positions so filtering
    // settles instead of collapsing the page in one frame.
    const beforeHeight = grid.getBoundingClientRect().height;
    const before = cards.map((card) => card.getBoundingClientRect());
    cards.forEach((card) => {
      card.hidden = val !== 'all' && !(${matchFnBody});
    });
    const afterHeight = grid.getBoundingClientRect().height;
    // A 1400px collapse has no graceful 220ms form: large jumps stay instant.
    let travel = 0;
    cards.forEach((card, i) => {
      const prev = before[i];
      if (card.hidden || !prev.width) return;
      const now = card.getBoundingClientRect();
      travel = Math.max(travel, Math.abs(prev.left - now.left), Math.abs(prev.top - now.top));
    });
    if (Math.abs(beforeHeight - afterHeight) > 600 || travel > 400) return;
    if (Math.abs(beforeHeight - afterHeight) > 1) {
      grid.classList.add('is-flipping');
      clearTimeout(grid._flipTimer);
      grid._flipTimer = setTimeout(() => grid.classList.remove('is-flipping'), duration + 80);
      grid.animate(
        [{ height: beforeHeight + 'px' }, { height: afterHeight + 'px' }],
        { duration: duration, easing: easing }
      );
    }
    cards.forEach((card, i) => {
      if (card.hidden) return;
      const prev = before[i];
      if (!prev.width) return;
      const now = card.getBoundingClientRect();
      const dx = prev.left - now.left;
      const dy = prev.top - now.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) return;
      card.animate(
        [{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }],
        { duration: duration, easing: easing }
      );
    });
  });
})();
</script>`;
}

