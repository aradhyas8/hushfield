/* Places index filter: dim places that do not match instead of removing them. */
(() => {
  const group = document.querySelector("[data-filter-group='places']");
  if (!group) return;
  const tiles = [...document.querySelectorAll(".places-row")].flatMap((row) => {
    const groups = (row.dataset.intents || "").split(";");
    return [...row.querySelectorAll(".blend__item")].map((tile, i) => ({
      tile,
      intents: (groups[i] || "").split(",").filter(Boolean)
    }));
  });
  group.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    group.querySelectorAll("[data-filter]").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    const val = btn.dataset.filter;
    tiles.forEach(({ tile, intents }) => {
      tile.classList.toggle("is-dimmed", val !== "all" && !intents.includes(val));
    });
  });
})();
