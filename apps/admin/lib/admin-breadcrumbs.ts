export type BreadcrumbCrumb = {
  href: string;
  label: string;
};

export type BreadcrumbPageMeta = {
  label?: string;
  pending?: boolean;
};

const STORAGE_KEY = "tnc.admin-breadcrumb-trail";

const SIDEBAR_ROOTS = new Set([
  "/dashboard",
  "/resources",
  "/contents",
  "/members",
  "/glc",
  "/dgroups",
  "/bndc/confirmed-slots",
  "/pending-actions",
  "/settings",
  "/media",
]);

export const LIST_SEARCH_PATHS = new Set(["/members", "/glc", "/dgroups"]);

const STATIC_LABELS: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/resources": "Resources",
  "/resources/new": "New article",
  "/contents": "Contents",
  "/members": "Members",
  "/members/pending": "Pending registrations",
  "/glc": "GLC",
  "/dgroups": "DGroups",
  "/bndc/confirmed-slots": "Confirmed slots",
  "/pending-actions": "Pending actions",
  "/settings": "Settings",
  "/media": "Media library",
};

export function normalizePath(pathname: string): string {
  if (!pathname) {
    return "/";
  }
  const path = pathname.split("?")[0] ?? pathname;
  if (path.length > 1 && path.endsWith("/")) {
    return path.slice(0, -1);
  }
  return path;
}

export function isSidebarRoot(pathname: string): boolean {
  return SIDEBAR_ROOTS.has(normalizePath(pathname));
}

export function crumbHref(pathname: string, search = ""): string {
  const path = normalizePath(pathname);
  if (!LIST_SEARCH_PATHS.has(path)) {
    return path;
  }
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  const query = params.get("q");
  if (!query) {
    return path;
  }
  return `${path}?q=${encodeURIComponent(query)}`;
}

function crumbPath(href: string): string {
  return normalizePath(href);
}

export function memberIdFromPath(pathname: string): string | null {
  const path = normalizePath(pathname);
  const match = /^\/members\/([^/]+)$/.exec(path);
  if (!match || match[1] === "pending") {
    return null;
  }
  return match[1] ?? null;
}

export function reportIdFromPath(pathname: string): string | null {
  const path = normalizePath(pathname);
  const match = /^\/report\/([^/]+)$/.exec(path);
  return match?.[1] ?? null;
}

export function articleIdFromPath(pathname: string): string | null {
  const path = normalizePath(pathname);
  const match = /^\/resources\/([^/]+)$/.exec(path);
  if (!match || match[1] === "new") {
    return null;
  }
  return match[1] ?? null;
}

export function defaultLabel(
  pathname: string,
  meta?: BreadcrumbPageMeta,
): string {
  const path = normalizePath(pathname);
  if (meta?.label) {
    return meta.label;
  }
  const staticLabel = STATIC_LABELS[path];
  if (staticLabel) {
    return staticLabel;
  }
  if (memberIdFromPath(path)) {
    return "Member";
  }
  if (articleIdFromPath(path)) {
    return "Article";
  }
  if (reportIdFromPath(path)) {
    return "Leader report";
  }
  return path;
}

export function crumbFor(
  pathname: string,
  meta?: BreadcrumbPageMeta,
  search = "",
): BreadcrumbCrumb {
  const path = normalizePath(pathname);
  return { href: crumbHref(path, search), label: defaultLabel(path, meta) };
}

export function fallbackCrumbs(
  pathname: string,
  metaByHref: Record<string, BreadcrumbPageMeta> = {},
  search = "",
): BreadcrumbCrumb[] {
  const path = normalizePath(pathname);
  const meta = metaByHref[path];

  if (path === "/members/pending") {
    return [crumbFor("/members"), crumbFor(path, meta)];
  }

  if (memberIdFromPath(path)) {
    const current = crumbFor(path, meta);
    if (meta?.pending) {
      return [
        crumbFor("/members"),
        crumbFor("/members/pending"),
        current,
      ];
    }
    return [crumbFor("/members"), current];
  }

  if (path === "/resources/new" || articleIdFromPath(path)) {
    return [crumbFor("/resources"), crumbFor(path, meta)];
  }

  if (reportIdFromPath(path)) {
    return [crumbFor("/dgroups"), crumbFor(path, meta)];
  }

  return [crumbFor(path, meta, search)];
}

export function applyMeta(
  trail: BreadcrumbCrumb[],
  metaByHref: Record<string, BreadcrumbPageMeta>,
): BreadcrumbCrumb[] {
  return trail.map((crumb) => ({
    href: crumb.href,
    label: defaultLabel(crumb.href, metaByHref[crumbPath(crumb.href)]),
  }));
}

function withCurrentHref(
  trail: BreadcrumbCrumb[],
  path: string,
  search: string,
  metaByHref: Record<string, BreadcrumbPageMeta>,
): BreadcrumbCrumb[] {
  const last = trail.at(-1);
  if (!last || crumbPath(last.href) !== path) {
    return fallbackCrumbs(path, metaByHref, search);
  }
  const href = crumbHref(path, search);
  if (last.href === href) {
    return trail;
  }
  return [
    ...trail.slice(0, -1),
    { href, label: defaultLabel(path, metaByHref[path]) },
  ];
}

export function nextTrail(options: {
  pathname: string;
  previousPathname: string | null;
  trail: BreadcrumbCrumb[];
  metaByHref?: Record<string, BreadcrumbPageMeta>;
  search?: string;
}): BreadcrumbCrumb[] {
  const path = normalizePath(options.pathname);
  const previous = options.previousPathname
    ? normalizePath(options.previousPathname)
    : null;
  const metaByHref = options.metaByHref ?? {};
  const search = options.search ?? "";
  const trail = applyMeta(options.trail, metaByHref);
  const current = crumbFor(path, metaByHref[path], search);

  if (previous === null) {
    return withCurrentHref(trail, path, search, metaByHref);
  }

  if (path === previous) {
    return withCurrentHref(trail, path, search, metaByHref);
  }

  const existingIndex = trail.findIndex(
    (crumb) => crumbPath(crumb.href) === path,
  );
  if (existingIndex >= 0) {
    return withCurrentHref(
      trail.slice(0, existingIndex + 1),
      path,
      search,
      metaByHref,
    );
  }

  if (isSidebarRoot(path)) {
    return [current];
  }

  if (crumbPath(trail.at(-1)?.href ?? "") === previous) {
    return [...trail, current];
  }

  return fallbackCrumbs(path, metaByHref, search);
}

export function readStoredTrail(): BreadcrumbCrumb[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.flatMap((item) => {
      if (
        !item ||
        typeof item !== "object" ||
        typeof (item as BreadcrumbCrumb).href !== "string" ||
        typeof (item as BreadcrumbCrumb).label !== "string"
      ) {
        return [];
      }
      const href = (item as BreadcrumbCrumb).href;
      const queryIndex = href.indexOf("?");
      return [
        {
          href: crumbHref(
            href,
            queryIndex >= 0 ? href.slice(queryIndex + 1) : "",
          ),
          label: (item as BreadcrumbCrumb).label,
        },
      ];
    });
  } catch {
    return [];
  }
}

export function writeStoredTrail(trail: BreadcrumbCrumb[]): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(trail));
  } catch {
    // Ignore quota or private-mode failures; the in-memory trail still works.
  }
}
