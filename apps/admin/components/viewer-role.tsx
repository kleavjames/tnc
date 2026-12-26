"use client";

import * as React from "react";
import type { AccessRole } from "../lib/accounts";

const ViewerRoleContext = React.createContext<AccessRole | null>(null);

/** Set by the dashboard layout from the signed-in session. */
export function ViewerRoleProvider({
  role,
  children,
}: {
  role: AccessRole;
  children: React.ReactNode;
}) {
  return (
    <ViewerRoleContext.Provider value={role}>
      {children}
    </ViewerRoleContext.Provider>
  );
}

/** Whether the viewer is a superadmin, who can see every church branch. */
export function useIsSuperadmin(): boolean {
  return React.useContext(ViewerRoleContext) === "superadmin";
}
