"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@repo/ui/components/breadcrumb";
import {
  applyMeta,
  crumbHref,
  fallbackCrumbs,
  LIST_SEARCH_PATHS,
  nextTrail,
  normalizePath,
  readStoredTrail,
  writeStoredTrail,
  type BreadcrumbCrumb,
  type BreadcrumbPageMeta,
} from "@/lib/admin-breadcrumbs";
import { readStoredListSearch } from "@/lib/use-list-search-query";

type BreadcrumbContextValue = {
  crumbs: BreadcrumbCrumb[];
  setPageMeta: (href: string, meta: BreadcrumbPageMeta) => void;
};

const BreadcrumbContext = React.createContext<BreadcrumbContextValue | null>(
  null,
);

function withStoredListSearch(
  trail: BreadcrumbCrumb[],
  currentPath: string,
): BreadcrumbCrumb[] {
  return trail.map((crumb) => {
    const crumbPath = normalizePath(crumb.href);
    if (crumbPath === currentPath || !LIST_SEARCH_PATHS.has(crumbPath)) {
      return crumb;
    }
    const stored = readStoredListSearch(crumbPath);
    const params = new URLSearchParams();
    if (stored) {
      params.set("q", stored);
    }
    const href = crumbHref(crumbPath, params.toString());
    return href === crumb.href ? crumb : { ...crumb, href };
  });
}

function sameCrumbs(left: BreadcrumbCrumb[], right: BreadcrumbCrumb[]) {
  return (
    left.length === right.length &&
    left.every(
      (crumb, index) =>
        crumb.href === right[index]?.href && crumb.label === right[index]?.label,
    )
  );
}

const SuspendedBreadcrumbContext: BreadcrumbContextValue = {
  crumbs: [],
  setPageMeta: () => {},
};

export function AdminBreadcrumbProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <React.Suspense
      fallback={
        <BreadcrumbContext.Provider value={SuspendedBreadcrumbContext}>
          {children}
        </BreadcrumbContext.Provider>
      }
    >
      <AdminBreadcrumbProviderInner>{children}</AdminBreadcrumbProviderInner>
    </React.Suspense>
  );
}

function AdminBreadcrumbProviderInner({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const path = normalizePath(pathname);
  const search = searchParams.toString();
  const [metaByHref, setMetaByHref] = React.useState<
    Record<string, BreadcrumbPageMeta>
  >({});
  const [trail, setTrail] = React.useState<BreadcrumbCrumb[]>(() =>
    fallbackCrumbs(path, {}, search),
  );
  const previousPathname = React.useRef<string | null>(null);
  const restored = React.useRef(false);

  const setPageMeta = React.useCallback(
    (href: string, meta: BreadcrumbPageMeta) => {
      const key = normalizePath(href);
      setMetaByHref((current) => {
        const previous = current[key];
        if (
          previous?.label === meta.label &&
          previous?.pending === meta.pending
        ) {
          return current;
        }
        return { ...current, [key]: meta };
      });
    },
    [],
  );

  React.useEffect(() => {
    const livePath = normalizePath(window.location.pathname);
    const liveSearch = window.location.search.replace(/^\?/, "");
    if (livePath !== path) {
      return;
    }

    if (!restored.current) {
      restored.current = true;
      const stored = readStoredTrail();
      const restoredTrail =
        normalizePath(stored.at(-1)?.href ?? "") === path
          ? nextTrail({
              pathname: path,
              previousPathname: path,
              trail: stored,
              metaByHref,
              search: liveSearch,
            })
          : fallbackCrumbs(path, metaByHref, liveSearch);
      previousPathname.current = path;
      const restoredWithSearch = withStoredListSearch(restoredTrail, path);
      setTrail(restoredWithSearch);
      writeStoredTrail(restoredWithSearch);
      return;
    }

    setTrail((current) => {
      const next = withStoredListSearch(
        nextTrail({
          pathname: path,
          previousPathname: previousPathname.current,
          trail: current,
          metaByHref,
          search: liveSearch,
        }),
        path,
      );
      previousPathname.current = path;
      writeStoredTrail(next);
      return sameCrumbs(current, next) ? current : next;
    });
  }, [path, search, metaByHref]);

  const crumbs = applyMeta(trail, metaByHref);
  const value = React.useMemo(
    () => ({ crumbs, setPageMeta }),
    [crumbs, setPageMeta],
  );

  return (
    <BreadcrumbContext.Provider value={value}>
      {children}
    </BreadcrumbContext.Provider>
  );
}

export function AdminBreadcrumbs() {
  const context = React.useContext(BreadcrumbContext);
  if (!context) {
    throw new Error(
      "AdminBreadcrumbs must be used within AdminBreadcrumbProvider.",
    );
  }

  const { crumbs } = context;
  if (crumbs.length === 0) {
    return null;
  }

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList>
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <React.Fragment key={`${crumb.href}-${index}`}>
              {index > 0 ? <BreadcrumbSeparator /> : null}
              <BreadcrumbItem className="min-w-0">
                {last ? (
                  <BreadcrumbPage className="truncate">
                    {crumb.label}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink
                    className="truncate"
                    render={<Link href={crumb.href} />}
                  >
                    {crumb.label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </React.Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function BreadcrumbCurrent({
  href,
  label,
  pending,
}: {
  href: string;
  label: string;
  pending?: boolean;
}) {
  const context = React.useContext(BreadcrumbContext);
  if (!context) {
    throw new Error(
      "BreadcrumbCurrent must be used within AdminBreadcrumbProvider.",
    );
  }
  const { setPageMeta } = context;

  React.useEffect(() => {
    setPageMeta(href, { label, pending });
  }, [href, label, pending, setPageMeta]);

  return null;
}
