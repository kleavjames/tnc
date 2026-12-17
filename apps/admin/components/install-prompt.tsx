"use client";

import { useEffect, useState } from "react";
import { Button } from "@repo/ui/components/button";

const DISMISS_KEY = "tnc-admin-install-dismissed";

export function InstallPrompt() {
  const [visible, setVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    if (standalone || window.localStorage.getItem(DISMISS_KEY) === "1") {
      return;
    }

    setIsIOS(
      /iPad|iPhone|iPod/.test(navigator.userAgent) && !("MSStream" in window),
    );
    setVisible(true);
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <div className="flex items-start justify-between gap-3 border-b px-4 py-2 text-sm">
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-medium">Install app</p>
        {isIOS ? (
          <p className="text-muted-foreground">
            To install this app on your iOS device, tap the share button
            <span role="img" aria-label="share icon">
              {" "}
              ⎋{" "}
            </span>
            and then &quot;Add to Home Screen&quot;
            <span role="img" aria-label="plus icon">
              {" "}
              ➕
            </span>
            .
          </p>
        ) : (
          <p className="text-muted-foreground">
            Install True North Church Admin from your browser&apos;s install
            icon.
          </p>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-1 w-fit"
        >
          Add to Home Screen
        </Button>
      </div>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => {
          window.localStorage.setItem(DISMISS_KEY, "1");
          setVisible(false);
        }}
      >
        Dismiss
      </Button>
    </div>
  );
}
