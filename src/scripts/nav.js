/* Header state, full-screen menu dialog, and Get-the-app scroll. No-JS fallback:
   the Menu link points at #site-foot, which lists every link. */
(() => {
  const path = location.pathname.endsWith("/") ? location.pathname : `${location.pathname}/`;
  document.querySelectorAll(".site-head a[href^='/'], .menu a[href^='/']").forEach((a) => {
    const href = a.getAttribute("href");
    if (href && href !== "/" && (path === href || (href !== "/places/" && href !== "/sounds/" && path.startsWith(href)))) {
      a.setAttribute("aria-current", "page");
    }
  });

  const menu = document.querySelector("[data-menu]");
  if (menu) {
    document.querySelectorAll("[data-menu-open]").forEach((link) => {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        if (menu.showModal) menu.showModal();
        else menu.setAttribute("open", "");
      });
    });
    menu.addEventListener("click", (e) => {
      if (e.target === menu) menu.close();
    });
  }

  // Shared element for the cross-page dissolve: the place name you clicked becomes the title of its page.
  const PLACE_LINK = ".names__name[href^='/places/'], .home-place__name a[href^='/places/'], a.card[href^='/places/']";
  document.addEventListener("click", (e) => {
    const link = e.target.closest?.(PLACE_LINK);
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === "_blank") return;
    const href = link.getAttribute("href");
    if (!href || href === location.pathname) return;
    document.querySelectorAll("#place-h, .place-hero__name").forEach((el) => { el.style.viewTransitionName = "none"; });
    link.style.viewTransitionName = "place-name";
  });

  // On mobile/tablet, "Get the app" (#get) scrolls directly to the store buttons
  const scrollToStores = (instant = false) => {
    if (window.innerWidth >= 832) return false;
    const getSec = document.getElementById("get");
    const stores = getSec?.querySelector(".stores, .acts");
    if (!stores) return false;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    stores.scrollIntoView({ behavior: instant || reduce ? "auto" : "smooth", block: "center" });
    return true;
  };

  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href="#get"]');
    if (!link) return;
    if (scrollToStores(false)) {
      e.preventDefault();
      if (history.replaceState) history.replaceState(null, "", "#get");
    }
  });

  if (location.hash === "#get") {
    requestAnimationFrame(() => scrollToStores(true));
  }
})();
