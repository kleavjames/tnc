"use client";

import { useEffect } from "react";

export function registerPushServiceWorker(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.register(
    new URL("../lib/service-worker.js", import.meta.url),
    {
      scope: "/",
      updateViaCache: "none",
    },
  );
}

export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }
    void registerPushServiceWorker();
  }, []);

  return null;
}
