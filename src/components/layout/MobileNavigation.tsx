"use client";

import { Download, Menu, X } from "lucide-react";
import { useRef } from "react";
import { navItems, personal } from "@/data/portfolio";
import { cn } from "@/lib/utils";

export function MobileNavigation({ active }: { active: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        aria-controls="mobile-nav"
        className="inline-flex size-11 items-center justify-center rounded-full text-ink hover:bg-ink/10 md:hidden"
      >
        <Menu aria-hidden="true" className="size-6" />
        <span className="sr-only">Open menu</span>
      </button>

      <dialog
        id="mobile-nav"
        ref={dialogRef}
        aria-label="Site navigation"
        data-lenis-prevent
        onClick={(e) => {
          // A click on the backdrop lands on the dialog element itself.
          if (e.target === e.currentTarget) close();
        }}
        className="m-0 ml-auto h-dvh max-h-none w-[min(22rem,100%)] max-w-none border-l border-rule bg-paper p-0 text-ink"
      >
        <div className="flex h-full flex-col px-6 pb-8 pt-4">
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-semibold">{personal.name}</span>
            <button
              type="button"
              onClick={close}
              className="inline-flex size-11 items-center justify-center rounded-md hover:bg-ink/10"
            >
              <X aria-hidden="true" className="size-6" />
              <span className="sr-only">Close menu</span>
            </button>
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
                      "flex min-h-12 items-center rounded-md px-3 font-display text-xl",
                      active === item.id ? "bg-accent text-accent-ink" : "text-ink hover:bg-ink/5",
                    )}
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <a
            href={personal.resumePath}
            download={personal.resumeFileName}
            className="mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-accent px-4 font-medium text-accent-ink"
          >
            <Download aria-hidden="true" className="size-5" />
            Download resume
          </a>
        </div>
      </dialog>
    </>
  );
}
