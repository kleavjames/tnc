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
  "/settings",
  "/media",
]);

const STATIC_LABELS: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/resources": "Resources",
  "/resources/new": "New article",
  "/contents": "Contents",
  "/members": "Members",
  "/members/pending": "Pending registrations",
  "/glc": "GLC",
  "/dgroups": "DGroups",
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

export function memberIdFromPath(pathname: string): string | null {
  const path = normalizePath(pathname);
  const match = /^\/members\/([^/]+)$/.exec(path);
  if (!match || match[1] === "pending") {
    return null;
  }
  return match[1] ?? null;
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
  return path;
}

export function crumbFor(
  pathname: string,
  meta?: BreadcrumbPageMeta,
): BreadcrumbCrumb {
  const href = normalizePath(pathname);
  return { href, label: defaultLabel(href, meta) };
}

export function fallbackCrumbs(
  pathname: string,
  metaByHref: Record<string, BreadcrumbPageMeta> = {},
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

  return [crumbFor(path, meta)];
}

export function applyMeta(
  trail: BreadcrumbCrumb[],
  metaByHref: Record<string, BreadcrumbPageMeta>,
): BreadcrumbCrumb[] {
  return trail.map((crumb) => ({
    href: crumb.href,
    label: defaultLabel(crumb.href, metaByHref[crumb.href]),
  }));
}

export function nextTrail(options: {
  pathname: string;
  previousPathname: string | null;
  trail: BreadcrumbCrumb[];
  metaByHref?: Record<string, BreadcrumbPageMeta>;
}): BreadcrumbCrumb[] {
  const path = normalizePath(options.pathname);
  const previous = options.previousPathname
    ? normalizePath(options.previousPathname)
    : null;
  const metaByHref = options.metaByHref ?? {};
  const trail = applyMeta(options.trail, metaByHref);
  const current = crumbFor(path, metaByHref[path]);

  if (previous === null) {
    if (trail.at(-1)?.href === path) {
      return trail;
    }
    return fallbackCrumbs(path, metaByHref);
  }

  if (path === previous) {
    if (trail.at(-1)?.href === path) {
      return trail;
    }
    return fallbackCrumbs(path, metaByHref);
  }

  const existingIndex = trail.findIndex((crumb) => crumb.href === path);
  if (existingIndex >= 0) {
    return trail.slice(0, existingIndex + 1);
  }

  if (isSidebarRoot(path)) {
    return [current];
  }

  if (trail.at(-1)?.href === previous) {
    return [...trail, current];
  }

  return fallbackCrumbs(path, metaByHref);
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
      return [
        {
          href: normalizePath((item as BreadcrumbCrumb).href),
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
