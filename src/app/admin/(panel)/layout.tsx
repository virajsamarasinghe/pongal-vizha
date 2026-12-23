import { Suspense } from "react";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

/** Reads the session cookie at request time and sends visitors to the login page. */
async function AdminGate({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  return <>{children}</>;
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="kolam-dots flex min-h-screen flex-1 flex-col">
      <Suspense fallback={<div className="h-16 border-b border-white/10" />}>
        <AdminNav />
      </Suspense>
      <div className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">
        <Suspense fallback={<p className="animate-pulse text-rice/60">Checking your pass…</p>}>
          <AdminGate>{children}</AdminGate>
        </Suspense>
      </div>
    </div>
  );
}
