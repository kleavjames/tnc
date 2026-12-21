"use client";

import { useEffect, useId, useState } from "react";

const links = [
  { href: "#trailer", label: "Trailer" },
  { href: "#details", label: "Details" },
  { href: "#speakers", label: "Speakers" },
] as const;

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    if (!open) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    const onResize = () => {
      if (window.matchMedia("(min-width: 768px)").matches) {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return (
    <>
      <div className="hidden items-center gap-7 text-sm font-semibold md:flex">
        {links.map((link) => (
          <a key={link.href} href={link.href} className="no-underline">
            {link.label}
          </a>
        ))}
        <a
          href="#pay"
          className="btn-primary inline-flex min-h-11 items-center rounded-full bg-[#E8402A] px-5 py-3 text-white no-underline"
        >
          Secure a slot
        </a>
      </div>

      <button
        type="button"
        className="inline-flex size-11 items-center justify-center rounded-full border-2 border-[#161A26] bg-transparent text-[#161A26] md:hidden"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((current) => !current)}
      >
        <span className="relative block h-3.5 w-5" aria-hidden="true">
          <span
            className={`absolute left-0 block h-0.5 w-5 bg-current transition ${open ? "top-1.5 rotate-45" : "top-0"}`}
          />
          <span
            className={`absolute top-1.5 left-0 block h-0.5 w-5 bg-current transition ${open ? "opacity-0" : "opacity-100"}`}
          />
          <span
            className={`absolute left-0 block h-0.5 w-5 bg-current transition ${open ? "top-1.5 -rotate-45" : "top-3"}`}
          />
        </span>
      </button>

      {open ? (
        <div
          id={menuId}
          className="absolute inset-x-0 top-full border-b border-[rgba(22,26,38,0.12)] bg-[#EAE7E2] px-8 py-5 md:hidden"
        >
          <div className="flex flex-col gap-4 text-base font-semibold">
            {links.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="no-underline"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <a
              href="#pay"
              className="btn-primary inline-flex min-h-11 items-center justify-center rounded-full bg-[#E8402A] px-5 py-3 text-white no-underline"
              onClick={() => setOpen(false)}
            >
              Secure a slot
            </a>
          </div>
        </div>
      ) : null}
    </>
  );
}
