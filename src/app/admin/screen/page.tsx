import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import { ProjectorScreen } from "@/components/ProjectorScreen";

export const metadata: Metadata = { title: "Projector · Pongal Vizha" };

/** Only signed-in admins can open the projector screen. */
async function Gate() {
  if (!(await isAdmin())) redirect("/admin/login?next=/admin/screen");
  return <ProjectorScreen />;
}

export default function ScreenPage() {
  return (
    <Suspense fallback={<main className="grid min-h-screen flex-1 place-items-center text-rice/60">Lighting the lamps…</main>}>
      <Gate />
    </Suspense>
  );
}
