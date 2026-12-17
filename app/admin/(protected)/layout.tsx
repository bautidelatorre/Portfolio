import Link from "next/link";
import { signOut } from "@/lib/auth";
import { getNotifications } from "@/lib/actions/studios";
import { NotificationBell } from "@/components/admin/crm/NotificationBell";
import { dayKey } from "@/lib/crm/time";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const notifications = await getNotifications();
  const today = dayKey(new Date());
  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <Link href="/admin" className="font-medium">
          Panel de administración
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <NotificationBell items={notifications} today={today} />
          <Link href="/admin/studios" className="text-muted hover:text-foreground">
            CRM
          </Link>
          <Link href="/admin/niches" className="text-muted hover:text-foreground">
            Nichos
          </Link>
          <Link href="/admin/settings" className="text-muted hover:text-foreground">
            Personalización
          </Link>
          <Link href="/" target="_blank" className="text-muted hover:text-foreground">
            Ver sitio
          </Link>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/admin/login" });
            }}
          >
            <button type="submit" className="text-muted hover:text-foreground">
              Cerrar sesión
            </button>
          </form>
        </div>
      </header>
      <main className="p-6">{children}</main>
    </div>
  );
}
