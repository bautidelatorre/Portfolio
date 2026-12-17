import Link from "next/link";
import { signOut } from "@/lib/auth";
import { getNotifications } from "@/lib/actions/studios";
import { NotificationBell } from "@/components/admin/crm/NotificationBell";
import { dayKey } from "@/lib/crm/time";
import { MobileNav } from "@/components/admin/MobileNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const notifications = await getNotifications();
  const today = dayKey(new Date());
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-background/95 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur sm:static sm:bg-transparent sm:px-6 sm:py-4 sm:backdrop-blur-none">
        <Link href="/admin" className="font-medium">
          <span className="sm:hidden">Bata Admin</span>
          <span className="hidden sm:inline">Panel de administración</span>
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <NotificationBell items={notifications} today={today} />
          <Link href="/admin/studios" className="hidden text-muted hover:text-foreground sm:inline">
            CRM
          </Link>
          <Link href="/admin/niches" className="hidden text-muted hover:text-foreground sm:inline">
            Nichos
          </Link>
          <Link href="/admin/settings" className="hidden text-muted hover:text-foreground sm:inline">
            Personalización
          </Link>
          <Link href="/" target="_blank" className="text-muted hover:text-foreground">
            <span className="sm:hidden">Sitio ↗</span>
            <span className="hidden sm:inline">Ver sitio</span>
          </Link>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/admin/login" });
            }}
          >
            <button type="submit" className="text-muted hover:text-foreground">
              <span className="sm:hidden">Salir</span>
              <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
          </form>
        </div>
      </header>
      <main className="p-4 pb-28 sm:p-6">{children}</main>
      <MobileNav />
    </div>
  );
}
