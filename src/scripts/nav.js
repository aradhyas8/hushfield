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
})();
