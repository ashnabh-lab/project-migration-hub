import { Link } from "@tanstack/react-router";
import { Home, LineChart, Target, UserRound, Wallet } from "lucide-react";

import { useLang } from "@/lib/i18n";

const ITEMS = [
  { to: "/home", key: "navHome", icon: Home },
  { to: "/money", key: "navMoney", icon: Wallet },
  { to: "/goals", key: "navGoals", icon: Target },
  { to: "/investments", key: "navInvest", icon: LineChart },
  { to: "/profile", key: "navProfile", icon: UserRound },
] as const;

export function BottomNav() {
  const { t } = useLang();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-border bg-card pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {ITEMS.map(({ to, key, icon: Icon }) => (
          <li key={to}>
            <Link
              to={to}
              className="flex min-h-16 flex-col items-center justify-center gap-0.5 px-1 text-sm font-medium text-muted-foreground focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-inset"
              activeProps={{ className: "text-primary font-bold", "aria-current": "page" }}
            >
              {({ isActive }) => (
                <>
                  <span
                    className={
                      isActive
                        ? "flex h-8 w-14 items-center justify-center rounded-full bg-secondary"
                        : "flex h-8 w-14 items-center justify-center"
                    }
                  >
                    <Icon className="size-6" strokeWidth={isActive ? 2.5 : 2} aria-hidden />
                  </span>
                  <span className="max-w-full truncate">{t(key)}</span>
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
