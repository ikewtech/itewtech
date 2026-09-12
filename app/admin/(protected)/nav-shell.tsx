"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  Tag,
  ImageIcon,
  Newspaper,
  Settings,
  LogOut,
  ExternalLink,
  Cpu,
  Loader2,
  Award,
} from "lucide-react";
import { adminLogoutAction } from "./actions";

const NAV = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Commandes", icon: ShoppingBag },
  { href: "/admin/products", label: "Produits", icon: Package },
  { href: "/admin/categories", label: "Catégories", icon: FolderTree },
  { href: "/admin/deals", label: "Offres spéciales", icon: Tag },
  { href: "/admin/banners", label: "Bannières & Hero", icon: ImageIcon },
  { href: "/admin/brands", label: "Marques", icon: Award },
  { href: "/admin/blog", label: "Articles Blog", icon: Newspaper },
  { href: "/admin/settings", label: "Paramètres", icon: Settings },
];

export default function AdminNavShell({
  children,
  userInfo,
}: {
  children: React.ReactNode;
  userInfo: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const handleLogout = () => {
    startTransition(() => {
      adminLogoutAction();
    });
  };

  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-border bg-navy text-navy-foreground">
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-4">
          <Cpu className="h-5 w-5 text-primary" />
          <span className="text-sm font-bold tracking-tight">
            IKEWTECH Admin
          </span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3 text-sm">
          {NAV.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/admin/dashboard" &&
                pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition-colors ${
                  active
                    ? "bg-primary text-white"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={handleLogout}
            disabled={isPending}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-60"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
            Déconnexion
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-white px-6">
          <p className="text-lg font-bold text-foreground">Administration</p>
          <div className="flex items-center gap-4">
            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
            >
              <ExternalLink className="h-4 w-4" />
              Voir le site
            </Link>
            {userInfo}
          </div>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
