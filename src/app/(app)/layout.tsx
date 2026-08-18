import { BottomNav } from "@/components/BottomNav";
import { IdleLock } from "@/components/IdleLock";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <div className="md:pl-60">
      <BottomNav />
      <IdleLock minutes={user.idleLockMinutes} />
      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 md:pb-10">{children}</main>
    </div>
  );
}
