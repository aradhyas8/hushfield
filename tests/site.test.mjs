import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../site.js', import.meta.url), 'utf8');

function run(hostname, globalPrivacyControl = false) {
  const sent = [];
  const links = ['appStore', 'googlePlay'].map((link) => ({
    dataset: { link, placement: 'hero' },
    href: '',
    addEventListener(_event, handler) { this.click = handler; }
  }));
  const legalLinks = ['privacy', 'terms', 'support'].map((link) => ({
    dataset: { link },
    href: `https://legal.hushfield.xyz/${link}/`
  }));
  const allLinks = [...links, ...legalLinks];
  const audio = { addEventListener(_event, handler) { this.play = handler; } };
  const document = {
    referrer: 'https://search.example/results?q=private',
    querySelectorAll(selector) { return selector === '[data-link]' ? allLinks : selector === '[data-placement]' ? links : []; },
    querySelector(selector) { return selector === '.sound-preview audio' ? audio : null; },
    getElementById() { return null; }
  };
  vm.runInNewContext(source, {
    document, location: { hostname }, navigator: { globalPrivacyControl },
    crypto: { randomUUID: () => 'visit-id' }, URL, innerWidth: 390, window: {},
    fetch(_url, options) { sent.push(JSON.parse(options.body)); return Promise.resolve(); }
  });
  return { sent, links, legalLinks, audio };
}

const live = run('hushfield.xyz');
assert.equal(live.sent[0].event, 'landing_view');
assert.equal(live.sent[0].properties.referrer_domain, 'search.example');
assert.equal(live.sent[0].properties.$process_person_profile, false);
assert.equal(live.links[0].href, 'https://apps.apple.com/app/id6802781534');
assert.equal(live.links[1].href, 'https://play.google.com/store/apps/details?id=com.inethan18.hushfield');
assert.deepEqual(live.legalLinks.map(link => link.href), ['/privacy/', '/terms/', '/support/']);
live.links[1].click();
assert.equal(live.sent[1].event, 'store_click');
assert.equal(live.sent[1].properties.store, 'google_play');
assert.equal(live.sent[1].properties.placement, 'hero');
live.audio.play();
assert.equal(live.sent[2].event, 'audio_preview_play');
assert.equal(run('localhost').sent.length, 0);
assert.equal(run('hushfield.xyz', true).sent.length, 0);

const observers = [];
const classes = new Set();
const bar = {
  hidden: true,
  classList: {
    add(name) { classes.add(name); },
    remove(name) { classes.delete(name); },
    contains(name) { return classes.has(name); }
  },
  addEventListener(_event, handler) { this.transitionEnd = handler; }
};
const tour = {};
const close = {};
class FakeIntersectionObserver {
  constructor(callback) { this.callback = callback; observers.push(this); }
  observe(target) { this.target = target; }
  emit(isIntersecting, top) {
    this.callback([{ isIntersecting, boundingClientRect: { top } }]);
  }
}
const stickyDocument = {
  querySelectorAll() { return []; },
  querySelector() { return null; },
  getElementById(id) { return { ctaSticky: bar, tour, close }[id] ?? null; }
};
vm.runInNewContext(source, {
  document: stickyDocument, location: { hostname: 'localhost' }, navigator: {},
  window: { IntersectionObserver: FakeIntersectionObserver },
  IntersectionObserver: FakeIntersectionObserver,
  requestAnimationFrame(callback) { callback(); }
});
const tourObserver = observers.find(observer => observer.target === tour);
const closeObserver = observers.find(observer => observer.target === close);
tourObserver.emit(true, 200);
assert.equal(bar.hidden, true, 'sticky CTA stays hidden during the tour');
tourObserver.emit(false, -100);
assert.equal(classes.has('is-shown'), true, 'sticky CTA appears after the tour');
closeObserver.emit(true, 200);
assert.equal(classes.has('is-shown'), false, 'sticky CTA hides at the close section');
closeObserver.emit(false, -100);
assert.equal(classes.has('is-shown'), false, 'sticky CTA stays hidden after the close section');
bar.transitionEnd({ propertyName: 'transform' });
assert.equal(bar.hidden, true);
console.log('site checks passed');

test('internal link integrity across all 48 indexable pages', () => {
  const distDir = path.resolve('dist');
  const sitemap = readFileSync(path.join(distDir, 'sitemap.xml'), 'utf8');
  const routes = [...sitemap.matchAll(/<loc>https:\/\/hushfield\.xyz([^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.equal(routes.length, 48, `Expected 48 indexable routes in sitemap.xml, got ${routes.length}`);

  const routeSet = new Set(routes);
  const validTargets = new Set([...routes, '/404.html', '/embed/']);
  const incoming = new Map(routes.map((r) => [r, new Set()]));
  const mainLinksByRoute = new Map();

  for (const route of routes) {
    const filePath =
      route === '/'
        ? path.join(distDir, 'index.html')
        : path.join(distDir, route.replace(/^\/+/, ''), 'index.html');
    const html = readFileSync(filePath, 'utf8');

    const allHrefs = [...html.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/gi)].map((m) => m[1]);
    for (const rawHref of allHrefs) {
      if (rawHref.startsWith('//')) continue;
      const cleanPath = rawHref.split('#')[0].split('?')[0] || '/';
      const isBuiltRoute = validTargets.has(cleanPath);
      const isBuiltAsset = existsSync(path.join(distDir, cleanPath.replace(/^\/+/, '')));
      assert.ok(isBuiltRoute || isBuiltAsset, `Broken internal link "${rawHref}" on ${route}`);

      if (routeSet.has(cleanPath) && cleanPath !== route) {
        incoming.get(cleanPath).add(route);
      }
    }

    const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
    assert.ok(mainMatch, `Missing <main> on ${route}`);
    const mainHrefs = [...mainMatch[1].matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"/gi)]
      .map((m) => m[1])
      .filter((h) => !h.startsWith('//'));
    mainLinksByRoute.set(route, mainHrefs);

    const outgoingRoutes = mainHrefs
      .map((h) => h.split('#')[0].split('?')[0] || '/')
      .filter((p) => routeSet.has(p) && p !== route);
    assert.ok(outgoingRoutes.length > 0, `Expected outgoing contextual links in <main> on ${route}`);
  }

  for (const route of routes) {
    assert.ok(incoming.get(route).size > 0, `Orphan page detected: ${route} has 0 incoming internal links`);
  }

  // Homepage <main> contextual links
  const homeMain = mainLinksByRoute.get('/').map((h) => h.split('#')[0].split('?')[0]);
  for (const target of ['/places/', '/sounds/', '/noise-generator/', '/focus-timer/', '/mix/', '/for/sleep/', '/for/focus/']) {
    assert.ok(homeMain.includes(target), `Homepage <main> missing contextual link to ${target}`);
  }

  // Comparison pages <main> contextual links
  for (const comp of ['/compare/calm-alternative/', '/compare/noisli-alternative/', '/compare/portal-alternative/']) {
    const links = mainLinksByRoute.get(comp);
    const paths = links.map((h) => h.split('#')[0].split('?')[0]);
    for (const target of [
      '/places/',
      '/sounds/',
      '/for/sleep/',
      '/for/focus/',
      '/noise-generator/',
      '/focus-timer/',
      '/mix/',
      '/places/apartment-after-midnight/',
      '/places/empty-office-rain-outside/',
      '/places/corner-table-rain-outside/'
    ]) {
      assert.ok(paths.includes(target), `${comp} <main> missing contextual link to ${target}`);
    }
  }

  // All 19 Sound pages <main> have Places, Related Sounds, /mix/?p=sound-<id>, and /for/* links
  const soundRoutes = routes.filter((r) => r.startsWith('/sounds/') && r !== '/sounds/');
  assert.equal(soundRoutes.length, 19);
  for (const sr of soundRoutes) {
    const slug = sr.replace(/^\/sounds\/|\/$/g, '');
    const links = mainLinksByRoute.get(sr);
    assert.ok(
      links.some((h) => h.startsWith('/places/') && h !== '/places/'),
      `${sr} <main> must link to at least one Place`
    );
    assert.ok(
      links.some((h) => h.startsWith('/sounds/') && h !== '/sounds/' && h !== sr),
      `${sr} <main> must link to at least one Related Sound`
    );
    assert.ok(links.includes(`/mix/?p=sound-${slug}`), `${sr} <main> must link to /mix/?p=sound-${slug}`);
    assert.ok(links.some((h) => h.startsWith('/for/')), `${sr} <main> must link to a /for/* use-case page`);
  }

  // All 12 Place pages <main> link to /mix/?p=<id> and at least one /for/* page
  const placeRoutes = routes.filter((r) => r.startsWith('/places/') && r !== '/places/');
  assert.equal(placeRoutes.length, 12);
  for (const pr of placeRoutes) {
    const slug = pr.replace(/^\/places\/|\/$/g, '');
    const links = mainLinksByRoute.get(pr);
    assert.ok(links.includes(`/mix/?p=${slug}`), `${pr} <main> must link to /mix/?p=${slug}`);
    assert.ok(links.some((h) => h.startsWith('/for/')), `${pr} <main> must link to a /for/* use-case page`);
  }
});
