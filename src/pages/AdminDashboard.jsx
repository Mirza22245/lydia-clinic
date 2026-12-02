import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { CalendarDays, Users, CheckCircle2, TrendingUp, UserCog, Settings, Plus, ArrowUpRight, ClipboardCheck, Clock3, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

const fmtSEK = (n) => new Intl.NumberFormat("sv-SE", { style: "currency", currency: "SEK", maximumFractionDigits: 0 }).format(Number(n) || 0);
const fmtTime = (d) => new Date(d).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" });
const statusMeta = {
  confirmed: { label: "Bekräftad", cls: "bg-[#edf2ed] text-[#58715e]" },
  pending: { label: "Väntar", cls: "bg-[#f5eee2] text-[#94764b]" },
  checked_in: { label: "Anlänt", cls: "bg-[#edf1f4] text-[#5b7182]" },
  in_progress: { label: "Pågår", cls: "bg-[#f1edf5] text-[#78658d]" },
  completed: { label: "Klar", cls: "bg-[#edf2ed] text-[#58715e]" },
  cancelled: { label: "Inställd", cls: "bg-[#f7ecea] text-[#a46b64]" },
  no_show: { label: "Utebliven", cls: "bg-[#f7ecea] text-[#a46b64]" },
  draft: { label: "Utkast", cls: "bg-[#f1f0ed] text-[#77736c]" },
};
const todayLabel = () => new Date().toLocaleDateString("sv-SE", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Stockholm" });
const greeting = () => {
  const hour = Number(new Intl.DateTimeFormat("sv-SE", { hour: "2-digit", hour12: false, timeZone: "Europe/Stockholm" }).format(new Date()));
  return hour < 10 ? "God morgon" : hour < 18 ? "God dag" : "God kväll";
};

function KpiCard({ label, value, note, icon: Icon }) {
  return (
    <section className="min-w-0 rounded-[18px] border border-[#e9e4dc] bg-white p-5 shadow-[0_3px_14px_rgba(39,43,42,0.035)]">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8b8982]">{label}</p>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f3eee6] text-[#9b805b]"><Icon className="h-4 w-4" /></span>
      </div>
      <p className="mt-4 font-heading text-[32px] font-semibold leading-none tracking-tight text-[#272b2a] tabular-nums">{value}</p>
      <p className="mt-3 text-xs text-[#8b8982]">{note}</p>
    </section>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ customers: 0, bookings: 0, completed: 0, revenue: 0, today: [], pending: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" });
        const safeCount = async (entity, query = {}) => {
          try { return Number(await entity.count(query)) || 0; }
          catch (e) { console.error("[dashboard-count]", e); return 0; }
        };
        const [customers, bookings, completed, revenue, todayPage, pending] = await Promise.all([
          safeCount(base44.entities.Customer),
          safeCount(base44.entities.Booking),
          safeCount(base44.entities.Booking, { status: "completed" }),
          base44.entities.Booking.aggregate({ query: { status: "completed" }, sum: "price" }).catch(() => ({ rows: [] })),
          base44.entities.Booking.filter({}, { sort: "start_time", limit: 100 }).catch(() => ({ items: [] })),
          safeCount(base44.entities.Booking, { status: "pending" }),
        ]);
        const todayItems = (todayPage.items || []).filter((b) =>
          b.start_time && new Date(b.start_time).toLocaleDateString("sv-SE", { timeZone: "Europe/Stockholm" }) === today &&
          !["cancelled", "no_show"].includes(b.status)
        ).sort((a, b) => new Date(a.start_time) - new Date(b.start_time)).slice(0, 8);
        if (active) setData({ customers, bookings, completed, revenue: revenue?.rows?.[0]?.sum_price || 0, today: todayItems, pending });
      } catch (e) {
        if (active) setError(e.message || "Kunde inte läsa dashboarddata.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const kpis = [
    { label: "Totala kunder", value: loading ? "–" : data.customers, note: "Registrerade kundprofiler", icon: Users },
    { label: "Bokningar totalt", value: loading ? "–" : data.bookings, note: "Alla registrerade bokningar", icon: CalendarDays },
    { label: "Genomförda", value: loading ? "–" : data.completed, note: "Besök markerade som klara", icon: CheckCircle2 },
    { label: "Omsättning", value: loading ? "–" : fmtSEK(data.revenue), note: "Summa genomförda bokningar", icon: TrendingUp },
  ];

  return (
    <div className="mx-auto max-w-[1124px] space-y-7 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e9e4dc] pb-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a18b6b]">LYDIA STUDIO · KLINIKÖVERSIKT</p>
          <h1 className="mt-2 font-heading text-[32px] font-semibold leading-tight tracking-tight text-[#272b2a]">{greeting()}{user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}</h1>
          <p className="mt-1.5 text-sm text-[#85837d]">Här är en överblick över kliniken idag · {todayLabel()}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild className="h-10 rounded-full bg-[#272b2a] px-5 text-white hover:bg-[#414644]">
            <Link to="/app/bookings"><Plus className="mr-2 h-4 w-4" />Ny bokning</Link>
          </Button>
          <Button asChild variant="outline" className="h-10 rounded-full border-[#ded7cc] bg-white px-4 text-[#4c4a45] hover:bg-[#f6f2ec]">
            <Link to="/app/customers"><Users className="mr-2 h-4 w-4" />Ny kund</Link>
          </Button>
        </div>
      </header>

      {error && <div role="alert" className="rounded-xl border border-[#e7c9c4] bg-[#fbf2f0] px-4 py-3 text-sm text-[#995f58]">{error}</div>}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => <KpiCard key={k.label} {...k} />)}
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-hidden rounded-[18px] border border-[#e9e4dc] bg-white shadow-[0_3px_14px_rgba(39,43,42,0.035)]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efebe5] px-5 py-5">
            <div>
              <h2 className="font-heading text-xl font-semibold text-[#272b2a]">Dagens bokningar</h2>
              <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#99958d]">{todayLabel()} · {data.today.length} visade</p>
            </div>
            <Link to="/app/bookings" className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a805d] hover:text-[#6f593b]">Visa kalender <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </div>
          {loading ? (
            <div className="space-y-4 p-5">{[1,2,3].map((n) => <div key={n} className="h-12 animate-pulse rounded-xl bg-[#f5f2ed]" />)}</div>
          ) : data.today.length ? (
            <div className="divide-y divide-[#f0ede7] px-5">
              {data.today.map((b) => {
                const status = statusMeta[b.status] || statusMeta.pending;
                return (
                  <Link key={b.id} to={"/app/bookings/" + b.id} className="group flex flex-wrap items-center gap-x-4 gap-y-2 py-4 transition-colors hover:bg-[#fcfbf9]">
                    <span className="w-12 shrink-0 font-heading text-[17px] font-semibold tabular-nums text-[#373a37]">{fmtTime(b.start_time)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#343733]">{b.customer_name || "Kund"}</p>
                      <p className="mt-0.5 truncate text-xs text-[#8a8881]">{b.treatment_name || "Behandling"} · {b.staff_name || "Behandlare"}</p>
                    </div>
                    <span className={cn("rounded-full px-3 py-1.5 text-[10px] font-semibold", status.cls)}>{status.label}</span>
                    <ArrowUpRight className="h-4 w-4 text-[#b1aaa0] opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="px-5 py-14 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#f3eee6] text-[#9b805b]"><CalendarDays className="h-5 w-5" /></span>
              <p className="mt-3 text-sm font-medium text-[#555650]">Inga bokningar idag</p>
              <p className="mt-1 text-xs text-[#929087]">När en bokning registreras visas den här.</p>
            </div>
          )}
          <div className="border-t border-[#efebe5] bg-[#fcfbf9] px-5 py-3">
            <Link to="/app/bookings" className="text-xs font-semibold text-[#8e7656] hover:underline">Öppna alla bokningar →</Link>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-[18px] border border-[#e9e4dc] bg-white p-5 shadow-[0_3px_14px_rgba(39,43,42,0.035)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-semibold text-[#272b2a]">Att följa upp</h2>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f5eee2] text-[#9b805b]"><ClipboardCheck className="h-4 w-4" /></span>
            </div>
            <div className="mt-5 space-y-4">
              <Link to="/app/bookings" className="flex items-center gap-3">
                <span className="flex h-8 min-w-8 items-center justify-center rounded-full bg-[#f5eee2] px-2 text-xs font-semibold text-[#94764b]">{loading ? "–" : data.pending}</span>
                <span className="text-xs text-[#62615b]">Bokningar som väntar på bekräftelse</span>
                <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-[#aaa49a]" />
              </Link>
              <Link to="/app/journal" className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#edf2ed] text-[#58715e]"><ClipboardCheck className="h-4 w-4" /></span>
                <span className="text-xs text-[#62615b]">Journaler och samtycken</span>
                <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-[#aaa49a]" />
              </Link>
              <Link to="/app/compliance" className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#edf1f4] text-[#5b7182]"><ShieldCheck className="h-4 w-4" /></span>
                <span className="text-xs text-[#62615b]">Patientsäkerhet & compliance</span>
                <ArrowUpRight className="ml-auto h-3.5 w-3.5 text-[#aaa49a]" />
              </Link>
            </div>
            <p className="mt-5 border-t border-[#efebe5] pt-4 text-[10px] leading-5 text-[#9a978f]">Kontroller och krav följer behandlingens juridiska kategori.</p>
          </section>

          <section className="rounded-[18px] border border-[#e9e4dc] bg-white p-5 shadow-[0_3px_14px_rgba(39,43,42,0.035)]">
            <h2 className="font-heading text-lg font-semibold text-[#272b2a]">Snabbåtgärder</h2>
            <p className="mt-1 text-xs text-[#929087]">Vanliga arbetsflöden</p>
            <div className="mt-4 grid gap-2">
              <Button asChild variant="outline" className="h-10 justify-start rounded-xl border-[#e9e4dc] bg-white text-xs text-[#4c4a45] hover:bg-[#f6f2ec]"><Link to="/app/bookings"><Plus className="mr-2 h-4 w-4" />Skapa ny bokning</Link></Button>
              <Button asChild variant="outline" className="h-10 justify-start rounded-xl border-[#e9e4dc] bg-white text-xs text-[#4c4a45] hover:bg-[#f6f2ec]"><Link to="/app/customers"><Users className="mr-2 h-4 w-4" />Registrera patient</Link></Button>
              <Button asChild variant="outline" className="h-10 justify-start rounded-xl border-[#e9e4dc] bg-white text-xs text-[#4c4a45] hover:bg-[#f6f2ec]"><Link to="/app/journal"><ClipboardCheck className="mr-2 h-4 w-4" />Öppna journaler</Link></Button>
            </div>
          </section>

          <section className="flex items-center gap-3 rounded-[18px] border border-[#e9e4dc] bg-[#f4f0e9] p-4">
            <Clock3 className="h-4 w-4 shrink-0 text-[#9b805b]" />
            <p className="text-[11px] leading-5 text-[#77736b]">Bokningsstatus och patientuppgifter uppdateras från klinikens system.</p>
          </section>
        </aside>
      </div>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-[18px] border border-[#e9e4dc] bg-white p-5 shadow-[0_3px_14px_rgba(39,43,42,0.035)]">
          <h2 className="font-heading text-lg font-semibold text-[#272b2a]">Klinikens aktivitet</h2>
          <p className="mt-2 text-sm leading-6 text-[#85837d]">Din kliniköversikt samlar bokningar, kundprofiler och genomförda besök på ett ställe.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#f3eee6] px-3 py-1.5 text-[10px] font-semibold text-[#8e7656]">{loading ? "–" : data.customers} kundprofiler</span>
            <span className="rounded-full bg-[#edf2ed] px-3 py-1.5 text-[10px] font-semibold text-[#58715e]">{loading ? "–" : data.completed} genomförda besök</span>
          </div>
        </div>
        <div className="rounded-[18px] border border-[#e9e4dc] bg-white p-5 shadow-[0_3px_14px_rgba(39,43,42,0.035)]">
          <div className="flex items-center justify-between gap-2">
            <div><h2 className="font-heading text-lg font-semibold text-[#272b2a]">Klinikinställningar</h2><p className="mt-1 text-xs text-[#929087]">Personal, behörigheter och system</p></div>
            <Settings className="h-5 w-5 text-[#9b805b]" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild variant="outline" className="rounded-full border-[#e9e4dc] bg-white text-xs"><Link to="/app/staff"><UserCog className="mr-2 h-4 w-4" />Personal</Link></Button>
            <Button asChild variant="outline" className="rounded-full border-[#e9e4dc] bg-white text-xs"><Link to="/app/settings"><Settings className="mr-2 h-4 w-4" />Inställningar</Link></Button>
          </div>
        </div>
      </section>
    </div>
  );
}
