import type { Metadata } from "next";
import Link from "next/link";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function AdminLoginPage() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/[0.06] blur-3xl"
      />
      <div className="relative flex w-full max-w-md flex-col items-center gap-6">
        <AdminLoginForm />
        <Link href="/" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
          Back to portfolio
        </Link>
      </div>
    </main>
  );
}
