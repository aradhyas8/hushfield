/* Global Navigation & Active Link State */
(() => {
  const path = location.pathname.endsWith("/") ? location.pathname : `${location.pathname}/`;
  document.querySelectorAll(".head-nav a, .nav-panel a").forEach((a) => {
    const href = a.getAttribute("href");
    if (href && href !== "/" && (path === href || (href !== "/places/" && href !== "/sounds/" && path.startsWith(href)))) {
      a.setAttribute("aria-current", "page");
    } else if (href === "/places/" && path === "/places/") {
      a.setAttribute("aria-current", "page");
    } else if (href === "/sounds/" && path === "/sounds/") {
      a.setAttribute("aria-current", "page");
    }
  });

  const navMenu = document.querySelector("details.nav-menu");
  if (!navMenu) return;

  document.addEventListener("click", (e) => {
    if (navMenu.open && !navMenu.contains(e.target)) {
      navMenu.open = false;
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && navMenu.open) {
      navMenu.open = false;
      navMenu.querySelector("summary")?.focus();
    }
  });

  navMenu.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      navMenu.open = false;
    });
  });

  // On mobile/tablet, "Get the app" (#get) scrolls directly to the App Store & Google Play buttons
  const scrollToStores = (instant = false) => {
    if (window.innerWidth >= 832) return false;
    const getSec = document.getElementById("get");
    const stores = getSec?.querySelector(".stores");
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
