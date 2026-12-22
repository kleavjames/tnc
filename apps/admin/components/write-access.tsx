"use client";

import * as React from "react";

const WriteAccessContext = React.createContext(true);

/** Set by each page from the viewer's role. Read-only roles get `false`. */
export function WriteAccessProvider({
  canWrite,
  children,
}: {
  canWrite: boolean;
  children: React.ReactNode;
}) {
  return (
    <WriteAccessContext.Provider value={canWrite}>
      {children}
    </WriteAccessContext.Provider>
  );
}

/** Whether the viewer may create, edit, or delete on the current page. */
export function useCanWrite(): boolean {
  return React.useContext(WriteAccessContext);
}
