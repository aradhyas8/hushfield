import { SITE } from "../data/site.mjs";

/**
 * Wrap schema nodes in a Schema.org @graph envelope.
 */
export function graphSchema(...nodes) {
  return {
    "@context": "https://schema.org",
    "@graph": nodes
  };
}

/**
 * Build a Schema.org BreadcrumbList node from { name, path } items.
 */
export function breadcrumbSchema(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => {
      const entry = {
        "@type": "ListItem",
        position: index + 1,
        name: item.name
      };
      if (item.path) {
        entry.item = `${SITE.domain}${item.path}`;
      }
      return entry;
    })
  };
}
