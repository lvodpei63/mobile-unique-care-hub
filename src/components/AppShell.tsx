import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Search, ShoppingBag, Store, Wrench } from "lucide-react";
import type { ReactNode } from "react";
import { useCart } from "@/lib/cart";

const tabs = [
  { to: "/", label: "خانه", icon: Home },
  { to: "/shop", label: "فروشگاه", icon: Store },
  { to: "/repair", label: "تعمیرات", icon: Wrench },
  { to: "/track", label: "پیگیری", icon: Search },
  { to: "/cart", label: "سبد", icon: ShoppingBag },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { count } = useCart();
  const isAdmin = path.startsWith("/admin");
  return (
    <div className="mx-auto min-h-screen max-w-5xl pb-24">
      {children}
      {!isAdmin && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 backdrop-blur">
          <div className="mx-auto grid max-w-5xl grid-cols-5">
            {tabs.map((t) => {
              const active = t.to === "/" ? path === "/" : path.startsWith(t.to);
              return (
                <Link
                  key={t.to}
                  to={t.to}
                  className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] ${active ? "font-bold text-primary" : "text-muted-foreground"}`}
                >
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full ${active ? "bg-accent" : ""}`}
                  >
                    <t.icon className="size-5" />
                  </span>
                  {t.label}
                  {t.to === "/cart" && count > 0 && (
                    <span className="absolute top-1 left-1/2 -translate-x-4 rounded-full bg-destructive px-1.5 text-[10px] text-destructive-foreground">
                      {count.toLocaleString("fa-IR")}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="bg-hero px-5 pt-6 pb-7 text-primary-foreground">
      <h1 className="text-xl font-extrabold">{title}</h1>
      {subtitle && <p className="mt-1 text-sm opacity-80">{subtitle}</p>}
    </header>
  );
}
