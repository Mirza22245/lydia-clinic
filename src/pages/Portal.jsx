import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { getPatientPortalData } from "@/functions/getPatientPortalData";
import { signPatientConsent } from "@/functions/signPatientConsent";
import { cancelPatientBooking } from "@/functions/cancelPatientBooking";
import { getBookingRequirements } from "@/functions/getBookingRequirements";
import { submitReview } from "@/functions/submitReview";
import HealthDeclarationConsentForm from "@/components/portal/HealthDeclarationConsentForm";
import PhoneVerificationCard from "@/components/portal/PhoneVerificationCard";
import PortalMessages from "@/components/portal/PortalMessages";
import TreatmentPlansList from "@/components/portal/TreatmentPlansList";
import PortalRescheduleDialog from "@/components/portal/PortalRescheduleDialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Loader2, CalendarDays, FileText, HeartPulse, ClipboardList, LogOut,
  Lock, PenLine, Stethoscope, ChevronDown, Mail, Phone, Cake, Receipt, Plus, XCircle, Check, Star,
} from "lucide-react";
import { cn } from "@/lib/utils";

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("sv-SE", { day: "numeric", month: "long", year: "numeric" }) : "");
const fmtDateTime = (d) => (d ? new Date(d).toLocaleString("sv-SE", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Stockholm" }) : "");

const bookingStatus = {
  pending: { label: "Väntar", cls: "bg-amber-100 text-amber-700" },
  confirmed: { label: "Bekräftad", cls: "bg-blue-100 text-blue-700" },
  checked_in: { label: "Incheckad", cls: "bg-indigo-100 text-indigo-700" },
  in_progress: { label: "Pågår", cls: "bg-violet-100 text-violet-700" },
  completed: { label: "Klar", cls: "bg-emerald-100 text-emerald-700" },
  cancelled: { label: "Inställd", cls: "bg-rose-100 text-rose-700" },
  no_show: { label: "Utebliven", cls: "bg-rose-100 text-rose-700" },
  draft: { label: "Utkast", cls: "bg-secondary text-muted-foreground" },
};

const consentTypes = {
  treatment: "Behandlingssamtycke",
  journal: "Journalsamtycke",
  photography: "Fotosamtycke",
  image_use: "Användning av bilder",
  communication: "Kommunikationssamtycke",
  marketing: "Marknadsföringssamtycke",
};

function StatusBadge({ status }) {
  const st = bookingStatus[status] || { label: status, cls: "bg-secondary text-muted-foreground" };
  return <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", st.cls)}>{st.label}</span>;
}

function JournalCard({ j }) {
  const [open, setOpen] = useState(false);
  const details = [
    { label: "Observationer", value: j.observations },
    { label: "Bedömning", value: j.assessment },
    { label: "Utförd behandling", value: j.treatment_performed },
    { label: "Eftervård", value: j.aftercare },
    { label: "Rekommendationer", value: j.recommendations },
  ].filter((d) => d.value);
  const hasDetails = details.length > 0 || j.notes;

  return (
    <div className="rounded-2xl border border-border/70 bg-card shadow-soft p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">{j.treatment_name || "Journalanteckning"}</p>
        {j.is_signed ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700"><Lock className="w-3 h-3" />Signerad</span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700"><PenLine className="w-3 h-3" />Utkast</span>
        )}
      </div>
      <p className="text-sm text-muted-foreground">{fmtDateTime(j.entry_date)}{j.provider ? ` · ${j.provider}` : ""}</p>
      {j.notes && !open && <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{j.notes}</p>}
      {hasDetails && (
        <>
          <button type="button" onClick={() => setOpen((v) => !v)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", open && "rotate-180")} />
            {open ? "Dölj detaljer" : "Visa detaljer"}
          </button>
          {open && (
            <div className="mt-3 space-y-2 border-t border-border pt-3">
              {j.notes && <div><p className="text-xs font-medium text-muted-foreground">Anteckningar</p><p className="text-sm whitespace-pre-wrap">{j.notes}</p></div>}
              {details.map((d) => (
                <div key={d.label}><p className="text-xs font-medium text-muted-foreground">{d.label}</p><p className="text-sm whitespace-pre-wrap">{d.value}</p></div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function EmptyState({ icon: Icon, text }) {
  return (
    <div className="rounded-2xl border border-border/70 bg-card shadow-soft py-12 text-center text-sm text-muted-foreground">
      <Icon className="mx-auto mb-2 w-6 h-6 opacity-50" />
      {text}
    </div>
  );
}

export default function Portal() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [signingId, setSigningId] = useState(null);
  const [signError, setSignError] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState(null);
  const [reqsByBooking, setReqsByBooking] = useState({});
  const [showHealthForm, setShowHealthForm] = useState(false);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [reviewRecommend, setReviewRecommend] = useState(true);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState(null);
  const [reviewSuccess, setReviewSuccess] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await getPatientPortalData({});
        setData(res.data);
      } catch (e) {
        setError(e.message || "Kunde inte hämta din data");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!data || !data.bookings) return;
    const upcoming = data.bookings.filter((b) => new Date(b.start_time) >= new Date() && !["cancelled", "no_show"].includes(b.status) && b.treatment_id);
    let active = true;
    (async () => {
      const entries = await Promise.all(upcoming.map(async (b) => {
        try {
          const res = await getBookingRequirements({ booking_id: b.id });
          return [b.id, res.data];
        } catch { return null; }
      }));
      if (!active) return;
      const map = {};
      for (const e of entries) if (e) map[e[0]] = e[1];
      setReqsByBooking(map);
    })();
    return () => { active = false; };
  }, [data]);

  const handleLogout = () => base44.auth.logout("/login");

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }
  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-sm text-muted-foreground">Något gick fel: {error}</p>
        <Button variant="outline" size="sm" onClick={handleLogout}>Logga ut</Button>
      </div>
    );
  }
  if (!data || !data.customer) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
        <FileText className="w-8 h-8 text-muted-foreground" />
        <h1 className="text-lg font-semibold">Ingen patientprofil hittades</h1>
        <p className="max-w-sm text-sm text-muted-foreground">Det finns ingen kundprofil kopplad till din e-postadress. Kontakta kliniken om du tror att detta är fel.</p>
        <Button variant="outline" size="sm" onClick={handleLogout}>Logga ut</Button>
      </div>
    );
  }

  const { customer, bookings, journals, healthDeclarations, formSubmissions, consents, payments } = data;

  const handleCancelBooking = async (bookingId) => {
    setCancelError(null);
    setCancellingId(bookingId);
    try {
      const res = await cancelPatientBooking({ booking_id: bookingId });
      const updated = res.data.booking;
      setData((prev) => (prev ? { ...prev, bookings: prev.bookings.map((b) => (b.id === updated.id ? updated : b)) } : prev));
    } catch (e) {
      setCancelError(e?.response?.data?.error || e.message || "Kunde inte avboka");
    } finally {
      setCancellingId(null);
    }
  };

  const handleSignConsent = async (consentId) => {
    setSignError(null);
    setSigningId(consentId);
    try {
      const res = await signPatientConsent({ consent_id: consentId });
      const updated = res.data.consent;
      setData((prev) => (prev ? { ...prev, consents: prev.consents.map((c) => (c.id === updated.id ? updated : c)) } : prev));
    } catch (e) {
      setSignError(e.message || "Kunde inte signera samtycket");
    } finally {
      setSigningId(null);
    }
  };
  const now = new Date();
  const upcoming = bookings.filter((b) => new Date(b.start_time) >= now && !["cancelled", "no_show"].includes(b.status));
  const past = bookings.filter((b) => new Date(b.start_time) < now || ["cancelled", "no_show"].includes(b.status));

  const handleSubmitReview = async () => {
    if (!reviewBooking) return;
    setReviewError(null);
    setReviewSuccess(null);
    setReviewSaving(true);
    try {
      await submitReview({
        booking_id: reviewBooking.id,
        rating: reviewRating,
        text: reviewText,
        would_recommend: reviewRecommend,
      });
      setReviewSuccess("Tack för ditt omdöme! Det är ett verifierat omdöme och väntar på publicering.");
      setReviewText("");
      setReviewBooking(null);
    } catch (e) {
      setReviewError(e?.response?.data?.error || e?.message || "Kunde inte spara omdömet");
    } finally {
      setReviewSaving(false);
    }
  };

  const refreshPortalData = async () => {
    try {
      const res = await getPatientPortalData({});
      setData(res.data);
    } catch { /* swallow */ }
  };

  const parseAnswers = (a) => {
    if (!a) return [];
    try { return Object.entries(JSON.parse(a)); } catch { return []; }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Patientportal</p>
            <h1 className="text-xl font-semibold font-heading">{customer.name}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild><Link to="/book"><Plus className="w-4 h-4 mr-1" />Boka ny tid</Link></Button>
            <Button variant="ghost" size="sm" onClick={handleLogout}><LogOut className="w-4 h-4 mr-1" />Logga ut</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        {/* Kontaktuppgifter */}
        <div className="rounded-2xl border border-border/70 bg-card shadow-soft p-5">
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {customer.email && <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5" />{customer.email}</span>}
            {customer.phone && <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" />{customer.phone}</span>}
            {customer.birth_date && <span className="flex items-center gap-1.5"><Cake className="w-3.5 h-3.5" />{fmtDate(customer.birth_date)}</span>}
          </div>
        </div>

        {data.features?.sms && <PhoneVerificationCard customer={customer} onVerified={refreshPortalData} />}

        <Tabs defaultValue="bookings">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="bookings">Bokningar</TabsTrigger>
            <TabsTrigger value="journals">Journal</TabsTrigger>
            <TabsTrigger value="health">Hälsodeklarationer</TabsTrigger>
            <TabsTrigger value="forms">Formulär</TabsTrigger>
            <TabsTrigger value="consents">Samtycken</TabsTrigger>
            <TabsTrigger value="archive">Arkiv & kvitton</TabsTrigger>
            {data.features?.treatment_plans && <TabsTrigger value="plans">Behandlingsplan</TabsTrigger>}
            {data.features?.messages && <TabsTrigger value="messages">Meddelanden</TabsTrigger>}
          </TabsList>

          {/* Bokningar */}
          <TabsContent value="bookings" className="space-y-6">
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Kommande bokningar</h2>
              {upcoming.length === 0 ? (
                <EmptyState icon={CalendarDays} text="Du har inga kommande bokningar." />
              ) : (
                <div className="space-y-3">
                  {upcoming.map((b) => (
                    <div key={b.id} className="flex gap-3 rounded-2xl border border-border/70 bg-card shadow-soft p-4">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700"><CalendarDays className="w-4 h-4" /></div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium">{b.treatment_name || "Bokning"}</p>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="text-sm text-muted-foreground">{fmtDateTime(b.start_time)}{b.staff_name ? ` · ${b.staff_name}` : ""}</p>
                        {b.notes && <p className="mt-1 text-sm text-muted-foreground">{b.notes}</p>}
                        {reqsByBooking[b.id] && reqsByBooking[b.id].enforceableCount > 0 && (
                          <div className="mt-3 rounded-lg border border-border bg-secondary/40 p-3">
                            {reqsByBooking[b.id].allCompleted ? (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><Check className="w-3.5 h-3.5" />Alla krav inför besöket är uppfyllda</span>
                            ) : (
                              <div>
                                <p className="text-xs font-medium text-amber-700">Saknas inför besöket:</p>
                                <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                                  {reqsByBooking[b.id].missing.map((m) => (
                                    <li key={m} className="flex items-center gap-1"><XCircle className="w-3 h-3 text-amber-600" />{m}</li>
                                  ))}
                                </ul>
                                <p className="mt-1.5 text-xs text-muted-foreground">Slutför under flikarna Hälsodeklarationer, Formulär och Samtycken.</p>
                              </div>
                            )}
                          </div>
                        )}
                        <div className="mt-3 flex items-center gap-3">
                          <Button size="sm" variant="outline" disabled={cancellingId === b.id} onClick={() => handleCancelBooking(b.id)}>
                            {cancellingId === b.id ? <><Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />Avbokar...</> : <><XCircle className="w-3.5 h-3.5 mr-1" />Avboka</>}
                          </Button>
                          <PortalRescheduleDialog booking={b} onDone={refreshPortalData} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {cancelError && <p className="mt-3 text-sm text-rose-600">{cancelError}</p>}
            </div>
            <div>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Tidigare bokningar</h2>
              {past.length === 0 ? (
                <EmptyState icon={CalendarDays} text="Inga tidigare bokningar." />
              ) : (
                <div className="space-y-3">
                  {past.map((b) => (
                    <div key={b.id} className="flex gap-3 rounded-2xl border border-border/70 bg-card shadow-soft p-4 opacity-90">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground"><Stethoscope className="w-4 h-4" /></div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium">{b.treatment_name || "Bokning"}</p>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="text-sm text-muted-foreground">{fmtDateTime(b.start_time)}{b.staff_name ? ` · ${b.staff_name}` : ""}{b.price ? ` · ${b.price.toLocaleString("sv-SE")} kr` : ""}</p>
                        {b.status === "completed" && (
                          <div className="mt-3">
                            <Button size="sm" variant="outline" onClick={() => { setReviewBooking(b); setReviewError(null); setReviewSuccess(null); }}>
                              <Star className="mr-1 h-3.5 w-3.5" /> Omdömen
                            </Button>
                            <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-700">
                              <Check className="h-3 w-3" /> Verifierat besök
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Journal */}
          <TabsContent value="journals" className="space-y-3">
            <p className="text-sm text-muted-foreground">Här kan du läsa din journalhistorik. Signerade journaler är låsta och kan inte ändras.</p>
            {journals.length === 0 ? (
              <EmptyState icon={FileText} text="Inga journalanteckningar än." />
            ) : (
              journals.map((j) => <JournalCard key={j.id} j={j} />)
            )}
          </TabsContent>

          {/* Hälsodeklarationer */}
          <TabsContent value="health" className="space-y-3">
            {showHealthForm ? (
              <HealthDeclarationConsentForm
                customer={customer}
                bookings={upcoming}
                onSubmitted={() => { setShowHealthForm(false); refreshPortalData(); }}
                onCancel={() => setShowHealthForm(false)}
              />
            ) : (
              <div className="flex justify-end">
                <Button size="sm" variant="outline" onClick={() => setShowHealthForm(true)}><Plus className="w-4 h-4 mr-1" />Fyll i ny hälsodeklaration</Button>
              </div>
            )}
            {healthDeclarations.length === 0 ? (
              <EmptyState icon={HeartPulse} text="Inga hälsodeklarationer inlämnade." />
            ) : (
              healthDeclarations.map((h) => {
                const flags = [
                  h.pregnant && "Gravid", h.breastfeeding && "Ammar", h.heart_condition && "Hjärtbesvär",
                  h.high_blood_pressure && "Hög blodtryck", h.diabetes && "Diabetes", h.asthma && "Astma",
                  h.skin_condition && "Hudbesvär", h.smoking && "Rökning",
                ].filter(Boolean);
                return (
                  <div key={h.id} className="rounded-2xl border border-border/70 bg-card shadow-soft p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">Hälsodeklaration</p>
                      <span className="text-xs text-muted-foreground">{fmtDateTime(h.submitted_at)}</span>
                    </div>
                    <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                      {h.allergies && <div><span className="text-muted-foreground">Allergier: </span>{h.allergies}</div>}
                      {h.medications && <div><span className="text-muted-foreground">Mediciner: </span>{h.medications}</div>}
                      {h.conditions && <div><span className="text-muted-foreground">Sjukdomar: </span>{h.conditions}</div>}
                      {h.surgeries && <div><span className="text-muted-foreground">Operationer: </span>{h.surgeries}</div>}
                    </div>
                    {flags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {flags.map((f) => <span key={f} className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-700">{f}</span>)}
                      </div>
                    )}
                    {h.other && <p className="mt-2 text-sm text-muted-foreground">{h.other}</p>}
                  </div>
                );
              })
            )}
          </TabsContent>

          {/* Formulär */}
          <TabsContent value="forms" className="space-y-3">
            {formSubmissions.length === 0 ? (
              <EmptyState icon={ClipboardList} text="Inga ifyllda formulär." />
            ) : (
              formSubmissions.map((f) => {
                const answers = parseAnswers(f.answers);
                return (
                  <div key={f.id} className="rounded-2xl border border-border/70 bg-card shadow-soft p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">{f.template_name || "Formulär"}</p>
                      <span className="text-xs text-muted-foreground">{fmtDateTime(f.submitted_at)}</span>
                    </div>
                    {answers.length > 0 && (
                      <dl className="mt-3 space-y-1.5 text-sm">
                        {answers.map(([q, a]) => (
                          <div key={q} className="flex gap-2">
                            <dt className="text-muted-foreground">{q}:</dt>
                            <dd>{String(a)}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                );
              })
            )}
          </TabsContent>

          {/* Arkiv & kvitton */}
          <TabsContent value="archive" className="space-y-3">
            <p className="text-sm text-muted-foreground">Här hittar du dina tidigare kvitton och betalningar.</p>
            {(!payments || payments.length === 0) ? (
              <EmptyState icon={Receipt} text="Inga kvitton eller betalningar än." />
            ) : (
              <div className="space-y-3">
                {payments.map((p) => (
                  <div key={p.id} className="rounded-2xl border border-border/70 bg-card shadow-soft p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Receipt className="w-4 h-4 text-muted-foreground" />
                        <p className="font-medium">{p.treatment_name || "Betalning"}</p>
                      </div>
                      <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", p.status === "refunded" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700")}>
                        {p.status === "refunded" ? "Återbetalad" : "Betald"}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                      <span>{fmtDateTime(p.paid_at)}</span>
                      <span className="font-medium text-foreground">{p.amount.toLocaleString("sv-SE")} kr{p.method ? ` · ${p.method}` : ""}</span>
                    </div>
                    {p.receipt_number && <p className="mt-1 text-xs text-muted-foreground">Kvittonummer: {p.receipt_number}</p>}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {data.features?.treatment_plans && (
            <TabsContent value="plans"><TreatmentPlansList plans={data.treatmentPlans || []} /></TabsContent>
          )}
          {data.features?.messages && (
            <TabsContent value="messages"><PortalMessages messages={data.messages || []} onSent={refreshPortalData} /></TabsContent>
          )}

          {/* Samtycken */}
          <TabsContent value="consents" className="space-y-6">
            <p className="text-sm text-muted-foreground">Här signerar du dina samtycken digitalt. Signerade samtycken sparas med datum och ditt namn.</p>
            {signError && <p className="text-sm text-rose-600">{signError}</p>}
            {(() => {
              const list = consents || [];
              const pending = list.filter((c) => !c.granted);
              const granted = list.filter((c) => c.granted);
              return (
                <>
                  <div>
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Att signera ({pending.length})</h2>
                    {pending.length === 0 ? (
                      <EmptyState icon={FileText} text="Inga samtycken att signera just nu." />
                    ) : (
                      <div className="space-y-3">
                        {pending.map((c) => (
                          <div key={c.id} className="rounded-2xl border border-border/70 bg-card shadow-soft p-4">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-medium">{consentTypes[c.type] || c.type}</p>
                              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">Ej signerat</span>
                            </div>
                            {c.text && <p className="mt-2 max-h-40 overflow-y-auto text-sm whitespace-pre-wrap text-muted-foreground">{c.text}</p>}
                            <Button size="sm" className="mt-3" disabled={signingId === c.id} onClick={() => handleSignConsent(c.id)}>
                              {signingId === c.id ? <><Loader2 className="w-4 h-4 mr-1 animate-spin" />Signerar...</> : <><PenLine className="w-4 h-4 mr-1" />Signera digitalt</>}
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <div>
                    <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Signerade samtycken ({granted.length})</h2>
                    {granted.length === 0 ? (
                      <EmptyState icon={Lock} text="Inga signerade samtycken." />
                    ) : (
                      <div className="space-y-3">
                        {granted.map((c) => (
                          <div key={c.id} className="rounded-2xl border border-border/70 bg-card shadow-soft p-4">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-medium">{consentTypes[c.type] || c.type}</p>
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700"><Lock className="w-3 h-3" />Signerat</span>
                            </div>
                            <p className="text-sm text-muted-foreground">{fmtDateTime(c.granted_at)}{c.granted_by ? ` · ${c.granted_by}` : ""}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}