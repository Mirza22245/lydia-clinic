import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { CalendarDays, Clock, CheckCircle2, User, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";

const TZ = "Europe/Stockholm";
const fmtTime = (d) => new Date(d).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const fmtDate = (d) => new Date(d).toLocaleDateString("sv-SE", { weekday: "short", day: "numeric", month: "short", timeZone: TZ });

export default function StaffDashboard() {
  const { user } = useAuth();
  const [staff, setStaff] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const email = String(user?.email || "").toLowerCase();
        const staffPage = await base44.entities.Staff.filter({ email }, { limit: 10 });
        const me = (staffPage.items || []).find(s => String(s.email || "").toLowerCase() === email && s.active !== false);
        if (!me) throw new Error("Din personalprofil är inte kopplad till kontot.");
        const page = await base44.entities.Booking.filter({ staff_name: me.name }, { sort: "start_time", limit: 200 });
        const now = Date.now();
        const items = (page.items || []).filter(b => b.start_time && !["cancelled", "no_show"].includes(b.status) && new Date(b.start_time).getTime() >= now - 24 * 3600000);
        if (active) { setStaff(me); setBookings(items); }
      } catch (e) { if (active) setError(e.message || "Kunde inte läsa din dashboard."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [user?.email]);

  const today = new Date().toLocaleDateString("sv-SE", { timeZone: TZ });
  const todayBookings = bookings.filter(b => new Date(b.start_time).toLocaleDateString("sv-SE", { timeZone: TZ }) === today);
  const upcoming = bookings.filter(b => new Date(b.start_time).getTime() >= Date.now()).slice(0, 10);
  const completedToday = todayBookings.filter(b => b.status === "completed").length;

  const stats = [
    [CalendarDays, "Idag", todayBookings.length],
    [CheckCircle2, "Klara idag", completedToday],
    [Clock, "Kommande", upcoming.length],
  ];

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{staff?.role || "Personal"}</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-[34px]">Min dashboard</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">Ditt schema, dina bokningar och dagens arbete.</p>
      </header>

      {error && (
        <div className="flex items-center gap-2 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />{error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(([Icon, label, value]) => (
          <div
            key={label}
            className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft transition-shadow duration-300 hover:shadow-lift"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-secondary text-primary">
              <Icon className="h-4 w-4" />
            </span>
            <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
            <p className="mt-1.5 font-heading text-[26px] font-semibold leading-none tracking-tight tabular-nums">
              {loading ? "–" : value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-border/70 bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Mina kommande tider</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{staff?.name || ""}</p>
          </div>
          <Button size="sm" variant="outline" className="rounded-full" asChild>
            <Link to="/app/bookings">Bokningskalender</Link>
          </Button>
        </div>
        <div className="mt-4 space-y-2">
          {upcoming.length ? (
            upcoming.map(b => (
              <Link
                key={b.id}
                to={"/app/bookings/" + b.id}
                className="flex items-center gap-3 rounded-xl border border-border/60 px-3 py-2.5 transition-colors hover:border-border hover:bg-muted/60"
              >
                <div className="w-24 shrink-0">
                  <p className="text-sm font-semibold capitalize">{fmtDate(b.start_time)}</p>
                  <p className="text-xs tabular-nums text-muted-foreground">{fmtTime(b.start_time)}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{b.customer_name || "Kund"}</p>
                  <p className="truncate text-xs text-muted-foreground">{b.treatment_name || "Behandling"}</p>
                </div>
                <User className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            ))
          ) : (
            <p className="py-10 text-center text-sm text-muted-foreground">Inga kommande bokningar.</p>
          )}
        </div>
      </section>
    </div>
  );
}