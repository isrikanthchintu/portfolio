import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/Toaster";
import { BackToTop } from "./BackToTop";
import { CustomCursor } from "./CustomCursor";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { SmoothScroll } from "./SmoothScroll";

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SmoothScroll />
      <CustomCursor />
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      <BackToTop />
      <Toaster />
    </>
  );
}
