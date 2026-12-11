"use client";

import { Download, Menu, X } from "lucide-react";
import { useRef } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { navItems, personal } from "@/data/portfolio";
import { trackAttributes } from "@/lib/tracking/events";
import { cn } from "@/lib/utils";

export function MobileNavigation({ active }: { active: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  return (
    <>
      <Button
        variant="subtle"
        size="icon"
        onClick={open}
        aria-haspopup="dialog"
        aria-controls="mobile-nav"
        className="md:hidden"
      >
        <Menu aria-hidden="true" className="size-6" />
        <span className="sr-only">Open menu</span>
      </Button>

      <dialog
        id="mobile-nav"
        ref={dialogRef}
        aria-label="Site navigation"
        data-lenis-prevent
        onClick={(e) => {
          // A click on the backdrop lands on the dialog element itself.
          if (e.target === e.currentTarget) close();
        }}
        className="drawer max-w-drawer"
      >
        <div className="flex h-full flex-col px-6 pb-8 pt-4">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate font-display text-lg font-semibold">{personal.name}</span>
            <Button variant="subtle" size="icon" onClick={close}>
              <X aria-hidden="true" className="size-6" />
              <span className="sr-only">Close menu</span>
            </Button>
          </div>
          <nav aria-label="Mobile" className="mt-8">
            <ul className="space-y-1">
              {navItems.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    onClick={close}
                    aria-current={active === item.id ? "true" : undefined}
                    className={cn(
                      "flex min-h-12 items-center rounded-inset px-4 font-display text-xl transition-colors",
                      active === item.id ? "bg-accent text-accent-ink" : "text-ink hover:bg-ink/5",
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ButtonLink
            href={personal.resumePath}
            download={personal.resumeFileName}
            {...trackAttributes("resume_download", { location: "mobile_nav" })}
            className="mt-auto w-full"
          >
            <Download aria-hidden="true" className="size-5" />
            Download resume
          </ButtonLink>
        </div>
      </dialog>
    </>
  );
}
