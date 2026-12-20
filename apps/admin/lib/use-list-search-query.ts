"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

const STORAGE_PREFIX = "tnc.list-search:";

export function readStoredListSearch(pathname: string): string {
  if (typeof window === "undefined") {
    return "";
  }
  try {
    return window.sessionStorage.getItem(`${STORAGE_PREFIX}${pathname}`) ?? "";
  } catch {
    return "";
  }
}

export function writeStoredListSearch(pathname: string, query: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const key = `${STORAGE_PREFIX}${pathname}`;
    if (query) {
      window.sessionStorage.setItem(key, query);
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore quota or private-mode failures; the URL still holds the query.
  }
}

export function useListSearchQuery(): [string, (next: string) => void] {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = React.useState(urlQuery);
  const writtenRef = React.useRef<string | null>(null);

  React.useEffect(() => {
    writeStoredListSearch(pathname, urlQuery || query);
  }, [pathname, query, urlQuery]);

  React.useEffect(() => {
    if (writtenRef.current !== null && urlQuery !== writtenRef.current) {
      return;
    }
    writtenRef.current = null;
    setQuery(urlQuery);
  }, [urlQuery]);

  const setQueryAndUrl = React.useCallback(
    (next: string) => {
      writtenRef.current = next;
      setQuery(next);
      writeStoredListSearch(pathname, next);
      const params = new URLSearchParams(searchParams.toString());
      if (next) {
        params.set("q", next);
      } else {
        params.delete("q");
      }
      const qs = params.toString();
      window.history.replaceState(
        null,
        "",
        qs ? `${pathname}?${qs}` : pathname,
      );
    },
    [pathname, searchParams],
  );

  return [query, setQueryAndUrl];
}
