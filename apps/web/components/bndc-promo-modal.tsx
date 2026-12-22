"use client";

import { useEffect, useRef, useState } from "react";
import { XIcon } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalTitle,
} from "@repo/ui/components/modal";

const STORAGE_KEY = "tnc-bndc-promo-seen";
const REGISTER_URL = "https://bndc.tnc.org.ph";

export function BndcPromoModal() {
  const [open, setOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY) === "1") {
      return;
    }
    setOpen(true);
    const timeoutId = window.setTimeout(() => {
      sessionStorage.setItem(STORAGE_KEY, "1");
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, []);

  function onOpenChange(next: boolean) {
    if (!next) {
      videoRef.current?.pause();
    }
    setOpen(next);
  }

  return (
    <Modal open={open} onOpenChange={onOpenChange}>
      <ModalContent
        showCloseButton={false}
        className="sm:max-w-3xl"
        panelClassName="gap-0 p-0"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="flex min-w-0 flex-col gap-1">
            <ModalTitle className="text-sm font-bold tracking-normal uppercase">
              BNDC 2027
            </ModalTitle>
            <ModalDescription className="text-sm text-muted-foreground">
              Beyond the Numbers Discipleship Conference
            </ModalDescription>
          </div>
          <ModalClose
            render={
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 rounded-full"
              />
            }
          >
            <XIcon />
            <span className="sr-only">Close</span>
          </ModalClose>
        </div>
        <div className="flex flex-col gap-4 px-5 py-5">
          <video
            ref={videoRef}
            className="aspect-video w-full rounded-lg bg-black"
            controls
            poster="/bndc-main-img.png"
            playsInline
            preload="metadata"
          >
            <source src="/bndc-trailer.mp4" type="video/mp4" />
            Your browser does not support the video tag.
          </video>
          <Button
            size="xl"
            className="w-full"
            nativeButton={false}
            render={
              <a href={REGISTER_URL} target="_blank" rel="noopener noreferrer" />
            }
          >
            Register now
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
