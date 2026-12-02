import React, { useState } from "react";
import { Link, useLocation, Outlet } from "react-router-dom";
import {
  LayoutDashboard, CalendarDays, Users, Sparkles, FileText, ShieldCheck, ClipboardList,
  HeartPulse, UserCog, Receipt, Settings, LogOut, Calculator, BarChart3, CalendarClock,
  ClipboardCheck, Package, Gift, Megaphone, Star, MessageSquare, SlidersHorizontal,
  ExternalLink, Menu, ArrowUpRight,
} from "lucide-react";
import { useFeatureFlags } from "@/hooks/useFeatureFlags";
import { base44 } from "@/api/base44Client";
import { cn } from "@/lib/utils";
import { useStaffPermissions } from "@/hooks/useStaffPermissions";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";

const WEBSITE_URL = "https://lydiaestetisk.se/";

const NAV = [
  {
    group: "Översikt",
    items: [
      { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true, perm: "dashboard" },
      { to: "/app/bookings", label: "Bokningar", icon: CalendarDays, perm: "bookings" },
      { to: "/app/customers", label: "Kunder", icon: Users, perm: "customers" },
      { to: "/app/treatments", label: "Behandlingar", icon: Sparkles, perm: "treatments" },
    ],
  },
  {
    group: "Klinik",
    items: [
      { to: "/app/journal", label: "Journal", icon: FileText, perm: "journal" },
      { to: "/app/forms", label: "Formulär", icon: ClipboardList, perm: "forms" },
      { to: "/app/health", label: "Hälsodeklarationer", icon: HeartPulse, perm: "health" },
      { to: "/app/schedule", label: "Schema & Resurser", icon: CalendarClock, perm: "schedule" },
    ],
  },
  {
    group: "Ekonomi",
    items: [
      { to: "/app/pos", label: "Kassa", icon: Receipt, perm: "payments" },
      { to: "/app/z-report", label: "Z-rapport", icon: Calculator, perm: "payments" },
      { to: "/app/reports", label: "Rapporter", icon: BarChart3, perm: "reports" },
      { to: "/app/products", label: "Produkter & Lager", icon: Package, perm: "products", feature: "inventory" },
      { to: "/app/gift-cards", label: "Presentkort", icon: Gift, perm: "gift_cards", feature: "gift_cards" },
    ],
  },
  {
    group: "Tillväxt",
    items: [
      { to: "/app/marketing", label: "Marknadsföring", icon: Megaphone, perm: "marketing", feature: "marketing" },
      { to: "/app/reviews", label: "Recensioner", icon: Star, perm: "reviews", feature: "reviews" },
      { to: "/app/messages", label: "Meddelanden", icon: MessageSquare, perm: "messages", feature: "messages" },
    ],
  },
  {
    group: "Organisation",
    items: [
      { to: "/app/staff", label: "Personal", icon: UserCog, perm: "staff" },
      { to: "/app/management", label: "Ledningssystem", icon: ClipboardCheck, perm: "management" },
      { to: "/app/compliance", label: "Säkerhet & Compliance", icon: ShieldCheck, perm: "compliance" },
      { to: "/app/operations", label: "Driftregler 1–12", icon: SlidersHorizontal, perm: "operations", feature: "clinic_operations" },
      { to: "/app/audit", label: "Audit-logg", icon: ShieldCheck, perm: "audit" },
    ],
  },
  {
    group: "System",
    items: [
      { to: "/app/settings", label: "Inställningar", icon: Settings, perm: "settings" },
    ],
  },
];

function NavItem({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      onClick={onClick}
      className={cn(
        "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200",
        active
          ? "bg-[hsl(38,35%,92%)] text-[hsl(28,12%,20%)] shadow-[inset_3px_0_0_hsl(35,34%,62%)]"
          : "text-muted-foreground hover:bg-[hsl(38,30%,96%)] hover:text-foreground"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function BrandMark({ size = "md" }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl bg-primary font-heading font-semibold text-primary-foreground",
        size === "md" ? "h-10 w-10 text-lg" : "h-9 w-9 text-base"
      )}
    >
      L
    </span>
  );
}

export default function AppShell() {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { permissions } = useStaffPermissions();
  const { isDisabled: isFlagDisabled } = useFeatureFlags();

  const handleLogout = async () => {
    await base44.auth.logout("/");
  };

  const groups = NAV.map((g) => ({
    ...g,
    items: g.items.filter((item) => {
      if (permissions && permissions[item.perm] === false) return false;
      if (item.feature && isFlagDisabled(item.feature)) return false;
      return true;
    }),
  })).filter((g) => g.items.length > 0);

  const visibleItems = groups.flatMap((g) => g.items);
  const isActive = (item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to);
  const current = visibleItems.find(isActive);

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-[hsl(36,20%,88%)] bg-[hsl(42,30%,98%)] md:flex">
        <div className="flex items-center gap-3 px-6 pb-5 pt-6">
          <BrandMark />
          <div className="min-w-0">
            <p className="font-heading text-[17px] font-semibold leading-tight tracking-tight">Lydia</p>
            <p className="truncate text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Kliniksystem</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {groups.map((g) => (
            <div key={g.group} className="mb-5">
              <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
                {g.group}
              </p>
              <div className="space-y-0.5">
                {g.items.map((item) => (
                  <NavItem key={item.to} item={item} active={isActive(item)} />
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-1 border-t border-border/70 px-3 py-4">
          <a
            href={WEBSITE_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            Webbplatsen
            <ArrowUpRight className="ml-auto h-3.5 w-3.5 opacity-60" />
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            Logga ut
          </button>
          <div className="pt-3">
            <LanguageSwitcher compact />
          </div>
        </div>
      </aside>

      <div className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border/70 bg-card/95 px-4 backdrop-blur md:hidden">
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <button
              type="button"
              aria-label="Meny"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border/70 text-foreground transition-colors hover:bg-muted"
            >
              <Menu className="h-5 w-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[280px] overflow-y-auto bg-card p-0">
            <SheetTitle className="sr-only">Meny</SheetTitle>
            <div className="flex items-center gap-3 border-b border-border/70 px-5 pb-4 pr-14 pt-5">
              <BrandMark size="sm" />
              <div className="min-w-0">
                <p className="font-heading text-base font-semibold leading-tight tracking-tight">Lydia</p>
                <p className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Kliniksystem</p>
              </div>
            </div>
            <nav className="px-3 py-4">
              {groups.map((g) => (
                <div key={g.group} className="mb-5">
                  <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
                    {g.group}
                  </p>
                  <div className="space-y-0.5">
                    {g.items.map((item) => (
                      <NavItem
                        key={item.to}
                        item={item}
                        active={isActive(item)}
                        onClick={() => setMobileOpen(false)}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </nav>
            <div className="space-y-1 border-t border-border/70 px-3 py-4">
              <a
                href={WEBSITE_URL}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <ExternalLink className="h-4 w-4 shrink-0" />
                Webbplatsen
              </a>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Logga ut
              </button>
              <div className="pt-3">
                <LanguageSwitcher compact />
              </div>
            </div>
          </SheetContent>
        </Sheet>

        <div className="min-w-0">
          <p className="truncate font-heading text-base font-semibold leading-tight">
            {current?.label || "Lydia"}
          </p>
          <p className="truncate text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Lydia Estetisk
          </p>
        </div>
        <div className="ml-auto">
          <LanguageSwitcher compact />
        </div>
      </div>

      <main className="min-h-screen md:pl-[264px]">
        <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}