import type { Metadata } from "next";
import Link from "next/link";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function AdminLoginPage() {
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-12">
      <div aria-hidden="true" className="accent-glow" />
      <div className="relative flex w-full max-w-md flex-col items-center gap-6">
        <AdminLoginForm />
        <Link href="/" className="inline-flex min-h-10 items-center text-sm text-muted underline-offset-4 transition-colors hover:text-ink hover:underline">
          Back to portfolio
        </Link>
      </div>
    </main>
  );
}
