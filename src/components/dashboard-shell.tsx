"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BellRing,
  Building2,
  Calculator,
  Compass,
  CreditCard,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShieldAlert,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AivantaWordmark } from "./aivanta-logo";
import { ThemeToggle } from "./theme-toggle";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

interface DashboardShellProps {
  user: {
    name: string;
    email: string;
    role: "user" | "admin";
    planName: string;
    planId: string;
  };
  children: React.ReactNode;
}

const SIDEBAR_LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/discovery", label: "AI Discovery", icon: Compass },
  { href: "/dashboard/imports", label: "CSV Imports", icon: FileSpreadsheet },
  { href: "/dashboard/workspaces", label: "Workspaces", icon: Building2 },
  { href: "/dashboard/alerts", label: "Budget Alerts", icon: BellRing },
  { href: "/dashboard/billing", label: "Billing", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function DashboardShell({ user, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/auth/login");
    router.refresh();
  }

  function renderNavItems(onNavigate?: () => void) {
    return (
      <nav aria-label="Dashboard navigation" className="space-y-1">
        {SIDEBAR_LINKS.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {user.role === "admin" && (
          <Link
            href="/admin"
            onClick={onNavigate}
            className="mt-2 flex items-center gap-2.5 rounded-md border-t border-border px-3 pt-3 pb-2 text-[13px] font-medium text-muted-foreground hover:text-foreground"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Admin Area</span>
          </Link>
        )}
      </nav>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-card lg:flex">
        <div className="flex h-14 items-center justify-between border-b border-border px-4">
          <Link href="/dashboard">
            <AivantaWordmark />
          </Link>
          <Badge variant={user.planId === "free" ? "outline" : "success"}>
            {user.planName}
          </Badge>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4">{renderNavItems()}</div>

        <div className="border-t border-border p-3 space-y-2">
          <Button asChild variant="outline" size="sm" className="w-full justify-start">
            <Link href="/calculator">
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              Free Calculator
            </Link>
          </Button>
          <div className="flex items-center justify-between rounded-md bg-muted/50 px-2.5 py-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-medium text-foreground">
                {user.name}
              </div>
              <div className="truncate text-[11px] text-muted-foreground">
                {user.email}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex w-64 max-w-[80vw] flex-col border-r border-border bg-card shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-border px-4">
              <AivantaWordmark />
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 py-4">
              {renderNavItems(() => setMobileOpen(false))}
            </div>
            <div className="border-t border-border p-3 space-y-2">
              <Button asChild variant="outline" size="sm" className="w-full justify-start">
                <Link href="/calculator" onClick={() => setMobileOpen(false)}>
                  <Calculator className="h-3.5 w-3.5" />
                  Free Calculator
                </Link>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-muted-foreground"
                onClick={handleLogout}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4" />
            </Button>
            <span className="font-mono text-xs uppercase tracking-[0.06em] text-muted-foreground">
              {SIDEBAR_LINKS.find((l) =>
                l.exact ? pathname === l.href : pathname.startsWith(l.href)
              )?.label || "Dashboard"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="accent" size="sm">
              <Link href="/pricing">Upgrade</Link>
            </Button>
          </div>
        </header>

        <main className="flex-1 px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
