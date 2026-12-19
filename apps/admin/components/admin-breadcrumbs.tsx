"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  fallbackCrumbs,
  nextTrail,
  normalizePath,
  readStoredTrail,
  writeStoredTrail,
  type BreadcrumbCrumb,
  type BreadcrumbPageMeta,
} from "@/lib/admin-breadcrumbs";

type BreadcrumbContextValue = {
  crumbs: BreadcrumbCrumb[];
  setPageMeta: (href: string, meta: BreadcrumbPageMeta) => void;
};

const BreadcrumbContext = React.createContext<BreadcrumbContextValue | null>(
  null,
);

function sameCrumbs(left: BreadcrumbCrumb[], right: BreadcrumbCrumb[]) {
  return (
    left.length === right.length &&
    left.every(
      (crumb, index) =>
        crumb.href === right[index]?.href && crumb.label === right[index]?.label,
    )
  );
}

function sameHrefs(left: BreadcrumbCrumb[], right: BreadcrumbCrumb[]) {
  return (
    left.length === right.length &&
    left.every((crumb, index) => crumb.href === right[index]?.href)
  );
}

export function AdminBreadcrumbProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const path = normalizePath(pathname);
  const [metaByHref, setMetaByHref] = React.useState<
    Record<string, BreadcrumbPageMeta>
  >({});
  const [trail, setTrail] = React.useState<BreadcrumbCrumb[]>(() =>
    fallbackCrumbs(path),
  );
  const previousPathname = React.useRef<string | null>(null);
  const restored = React.useRef(false);
  const trailKind = React.useRef<"fallback" | "origin">("fallback");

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
    if (!restored.current) {
      restored.current = true;
      const stored = readStoredTrail();
      const restoredTrail =
        stored.at(-1)?.href === path
          ? applyMeta(stored, metaByHref)
          : fallbackCrumbs(path, metaByHref);
      trailKind.current = sameHrefs(restoredTrail, fallbackCrumbs(path))
        ? "fallback"
        : "origin";
      previousPathname.current = path;
      setTrail(restoredTrail);
      writeStoredTrail(restoredTrail);
      return;
    }

    setTrail((current) => {
      const navigated = previousPathname.current !== path;
      const next = navigated
        ? nextTrail({
            pathname: path,
            previousPathname: previousPathname.current,
            trail: current,
            metaByHref,
          })
        : trailKind.current === "fallback"
          ? fallbackCrumbs(path, metaByHref)
          : applyMeta(current, metaByHref);
      if (navigated) {
        trailKind.current = sameHrefs(next, fallbackCrumbs(path, metaByHref))
          ? "fallback"
          : "origin";
      }
      previousPathname.current = path;
      writeStoredTrail(next);
      return sameCrumbs(current, next) ? current : next;
    });
  }, [path, metaByHref]);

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
