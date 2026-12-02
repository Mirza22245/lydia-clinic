import React, { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save, Building2, Globe, Power, ImagePlus, Trash2, Upload } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { getClinicId } from "@/lib/currentUser";
import FeatureFlagsPanel from "@/components/FeatureFlagsPanel";
import IntegrationsPanel from "@/components/IntegrationsPanel";
import PublicSiteCard from "@/components/settings/PublicSiteCard";

const empty = { name: "", org_number: "", email: "", phone: "", address: "", industry: "", verksamhetschef: "", ivo_registration: "", patient_insurance: "", ssm_notification: "", compliance_contact: "" };

function PublicSiteToggle() {
  const [flag, setFlag] = useState(null);
  const [loadingFlag, setLoadingFlag] = useState(true);
  const [savingFlag, setSavingFlag] = useState(false);
  const [flagError, setFlagError] = useState("");

  useEffect(() => {
    let active = true;
    base44.entities.FeatureFlag.filter({}, { limit: 100 })
      .then((page) => {
        if (!active) return;
        const found = (page.items || []).find((item) => item.key === "public_booking");
        setFlag(found || null);
      })
      .catch((err) => {
        if (active) setFlagError(err?.message || "Kunde inte läsa webbplatsens status.");
      })
      .finally(() => { if (active) setLoadingFlag(false); });
    return () => { active = false; };
  }, []);

  const isOpen = flag?.status === "enabled";

  const toggle = async () => {
    if (!flag?.id || savingFlag) return;
    setSavingFlag(true);
    setFlagError("");
    const nextStatus = isOpen ? "disabled" : "enabled";
    try {
      await base44.functions.invoke("updateFeatureFlag", {
        flag_id: flag.id,
        status: nextStatus,
        config: flag.config || "{}",
      });
      setFlag((current) => ({ ...current, status: nextStatus }));
    } catch (err) {
      setFlagError(err?.response?.data?.error || err.message || "Kunde inte ändra webbplatsens status.");
    } finally {
      setSavingFlag(false);
    }
  };

  return (
    <section className="max-w-2xl space-y-4 rounded-2xl border border-border/70 bg-card shadow-soft p-6">
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <Globe className="h-4 w-4 text-muted-foreground" />
        <h2 className="font-medium">Startsida och onlinebokning</h2>
      </div>
      <p className="text-sm text-muted-foreground">
        Styr om besökare ska se den publika webbplatsen och kunna boka online. Ändringen börjar gälla direkt.
      </p>
      <div className="flex flex-col gap-4 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${isOpen ? "bg-emerald-500" : "bg-muted-foreground"}`} />
            <p className="font-medium">{loadingFlag ? "Läser status…" : !flag ? "Inställning saknas" : isOpen ? "Webbplatsen är öppen" : "Webbplatsen är stängd"}</p>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {isOpen ? "Besökare kan se startsidan och gå vidare till bokning." : "Besökare möts av sidan som visar att webbplatsen är tillfälligt stängd."}
          </p>
        </div>
        <Button type="button" onClick={toggle} disabled={loadingFlag || savingFlag || !flag}>
          {savingFlag ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Power className="mr-2 h-4 w-4" />}
          {savingFlag ? "Sparar…" : isOpen ? "Stäng webbplatsen" : "Öppna webbplatsen"}
        </Button>
      </div>
      {flagError && <p role="alert" className="text-sm text-destructive">{flagError}</p>}
      {!loadingFlag && !flag && !flagError && (
        <p className="text-sm text-amber-600">Feature flaggen public_booking hittades inte. Den behöver skapas innan knappen kan användas.</p>
      )}
    </section>
  );
}

export default function Settings() {
  const [clinic, setClinic] = useState(null);
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      try {
        const id = await getClinicId();
        if (!id) { setLoading(false); return; }
        const c = await base44.entities.Clinic.get(id);
        setClinic(c);
        setForm({ ...empty, ...c });
        const existingGallery = c.gallery_images || c.photo_urls || [];
        setGallery(Array.isArray(existingGallery) ? existingGallery.map((item) => typeof item === "string" ? { url: item, alt: c.name || "Klinikbild" } : item).filter((item) => item?.url || item?.image_url).map((item) => ({ url: item.url || item.image_url, alt: item.alt || item.caption || "Bild från kliniken" })) : []);
      } catch {
        // Kliniken kunde inte hämtas
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const set = (f) => (e) => setForm((s) => ({ ...s, [f]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (!clinic?.id) return;
    setSaving(true);
    try {
      const data = {
        name: form.name || undefined,
        org_number: form.org_number || undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
        address: form.address || undefined,
        industry: form.industry || undefined,
        verksamhetschef: form.verksamhetschef || undefined,
        ivo_registration: form.ivo_registration || undefined,
        patient_insurance: form.patient_insurance || undefined,
        ssm_notification: form.ssm_notification || undefined,
        compliance_contact: form.compliance_contact || undefined,
        gallery_images: gallery,
      };
      const updated = await base44.entities.Clinic.update(clinic.id, data);
      setClinic(updated);
      setForm({ ...empty, ...updated });
      toast({ title: "Sparat", description: "Klinikens uppgifter har uppdaterats." });
    } catch (err) {
      toast({ variant: "destructive", title: "Kunde inte spara", description: err?.message || "Försök igen." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  }

  if (!clinic) {
    return (
      <div className="rounded-2xl border border-border/70 bg-card shadow-soft py-16 text-center">
        <Building2 className="mx-auto w-8 h-8 text-muted-foreground" />
        <p className="mt-2 font-medium">Ingen klinik kopplad</p>
        <p className="mt-1 text-sm text-muted-foreground">Ditt konto är inte kopplat till en klinik än.</p>
      </div>
    );
  }

  const field = (id, label, opts = {}) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} value={form[id]} onChange={set(id)} type={opts.type || "text"} placeholder={opts.placeholder} />
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">System</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight font-heading">Inställningar</h1>
        <p className="text-sm text-muted-foreground">Klinikens uppgifter visas på kvitton och dokument.</p>
      </div>

      <section className="max-w-2xl space-y-4 rounded-2xl border border-border/70 bg-card shadow-soft p-6">
        <div className="flex items-center gap-2 border-b border-border pb-3"><ImagePlus className="h-4 w-4 text-muted-foreground" /><h2 className="font-medium">Bilder på hemsidan och bokningen</h2></div>
        <p className="text-sm text-muted-foreground">Ladda upp klinikens egna bilder. De visas i bildgalleriet på startsidan och på bokningssidan. JPG, PNG eller WebP, max 8 MB per bild.</p>
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-4 py-6 text-sm font-medium hover:bg-muted/60">
          {uploadingImages ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploadingImages ? "Laddar upp bilder…" : "Välj bilder från datorn"}
          <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={uploadingImages} onChange={async (event) => {
            const files = Array.from(event.target.files || []); event.target.value = ""; if (!files.length) return;
            const invalid = files.find((file) => !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024);
            if (invalid) { toast({ variant: "destructive", title: "Bilden kan inte laddas upp", description: "Välj JPG, PNG eller WebP under 8 MB per bild." }); return; }
            setUploadingImages(true);
            try {
              const uploaded = [];
              for (const file of files) {
                const result = await base44.integrations.Core.UploadPrivateFile({ file });
                const uri = result.file_uri || result.url || result.file_url;
                if (!uri) throw new Error("Uppladdningen gav ingen bildadress.");
                let url = uri;
                try { const signed = await base44.integrations.Core.CreateFileSignedUrl({ file_uri: uri }); url = signed.signed_url || signed.url || signed.file_url || uri; } catch { /* keep returned URL */ }
                uploaded.push({ url, alt: file.name.replace(/\\.[^.]+$/, "") });
              }
              setGallery((current) => [...current, ...uploaded].slice(0, 12));
              toast({ title: "Bilder uppladdade", description: "Tryck på Spara ändringar längst ned för att publicera galleriet." });
            } catch (err) { toast({ variant: "destructive", title: "Uppladdningen misslyckades", description: err?.message || "Försök igen." }); }
            finally { setUploadingImages(false); }
          }} />
        </label>
        {gallery.length > 0 ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{gallery.map((photo, index) => <div key={photo.url + index} className="overflow-hidden rounded-xl border border-border bg-background"><img src={photo.url} alt={photo.alt || "Klinikbild"} className="h-32 w-full object-cover" /><div className="flex items-center justify-between gap-2 p-2"><input aria-label="Bildtext" className="min-w-0 w-full bg-transparent text-xs outline-none" value={photo.alt || ""} onChange={(e) => setGallery((items) => items.map((item, i) => i === index ? { ...item, alt: e.target.value } : item))} /><Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Ta bort bild" onClick={() => setGallery((items) => items.filter((_, i) => i !== index))}><Trash2 className="h-4 w-4 text-destructive" /></Button></div></div>)}</div> : <p className="text-sm text-muted-foreground">Inga egna bilder tillagda ännu. Galleriet visar exempelbilder tills ni laddar upp era egna.</p>}
        {gallery.length > 12 && <p className="text-xs text-muted-foreground">Max 12 bilder visas.</p>}
      </section>

      <form onSubmit={save} className="max-w-2xl space-y-6">
        <div className="rounded-2xl border border-border/70 bg-card shadow-soft p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Building2 className="w-4 h-4 text-muted-foreground" />
            <h2 className="font-medium">Klinikuppgifter</h2>
          </div>
          {field("name", "Klinikens namn", { placeholder: "t.ex. Lydiakliniken Stockholm" })}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field("org_number", "Organisationsnummer", { placeholder: "556xxx-xxxx" })}
            {field("industry", "Bransch", { placeholder: "t.ex. Estetisk klinik" })}
          </div>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card shadow-soft p-6 space-y-4">
          <div className="border-b border-border pb-3">
            <h2 className="font-medium">Vårdgivare & tillsyn</h2>
            <p className="mt-1 text-xs text-muted-foreground">Registrera klinikens egna uppgifter för IVO, patientförsäkring och Strålsäkerhetsmyndigheten.</p>
          </div>
          {field("verksamhetschef", "Verksamhetschef")}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field("ivo_registration", "IVO vårdgivarregister / registreringsuppgift")}
            {field("patient_insurance", "Patientförsäkring")}
            {field("ssm_notification", "SSM anmälan / referens")}
            {field("compliance_contact", "Compliance-ansvarig")}
          </div>
        </div>

        <div className="rounded-2xl border border-border/70 bg-card shadow-soft p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <h2 className="font-medium">Kontaktuppgifter</h2>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {field("email", "E-post", { type: "email", placeholder: "info@klinik.se" })}
            {field("phone", "Telefon", { placeholder: "08-xxx xxx xx" })}
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Adress</Label>
            <Textarea id="address" value={form.address} onChange={set("address")} rows={2} placeholder="Gatuadress, postnummer och ort" />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving || !form.name?.trim()}>
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Spara uppgifter
          </Button>
        </div>
      </form>

      <PublicSiteCard key={clinic.id} clinic={clinic} onSaved={setClinic} />
      <PublicSiteToggle />

      <div className="max-w-2xl space-y-6">
        <IntegrationsPanel />
        <FeatureFlagsPanel />
      </div>
    </div>
  );
}