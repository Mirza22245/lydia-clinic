import React, { useEffect, useState, useCallback } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Loader2, Users, Eye, Pencil, Trash2 } from "lucide-react";
import { getClinicId } from "@/lib/currentUser";
import { logAudit } from "@/lib/audit";
import CustomerCard from "@/components/customers/CustomerCard";
import CustomerFormDialog from "@/components/customers/CustomerFormDialog";

const empty = { name: "", email: "", phone: "", address: "", birth_date: "", personnummer: "", status: "active", tags: "", notes: "" };

export default function Customers() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = {};
      if (search.trim()) query.name = { $regex: search.trim(), $options: "i" };
      const page = await base44.entities.Customer.filter(query, { sort: "-created_date", limit: 50 });
      setItems(page.items || []);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setForm(empty); setOpen(true); };
  const openEdit = (c) => { setEditing(c); setForm({ ...empty, ...c }); setOpen(true); };
  const set = (f) => (e) => setForm((s) => ({ ...s, [f]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const clinic_id = await getClinicId();
      const data = {
        ...form,
        clinic_id,
        birth_date: form.birth_date || undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
        address: form.address || undefined,
        tags: form.tags || undefined,
        notes: form.notes || undefined,
      };
      if (editing) {
        await base44.entities.Customer.update(editing.id, data);
        await logAudit("customer_update", "Customer", editing.id, `Kund "${data.name}" uppdaterad`, {});
      } else {
        const created = await base44.entities.Customer.create(data);
        await logAudit("customer_create", "Customer", created.id, `Kund "${data.name}" skapad`, {});
      }
      setOpen(false);
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c) => {
    if (confirm(`Ta bort kunden "${c.name}"?`)) {
      await base44.entities.Customer.delete(c.id);
      await logAudit("customer_delete", "Customer", c.id, `Kund "${c.name}" borttagen`, {});
      await load();
    }
  };

  const closeForm = () => { setOpen(false); setEditing(null); };

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Klinik</p>
          <h1 className="mt-2 font-heading text-3xl font-semibold tracking-tight sm:text-[34px]">Kunder</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Hantera dina kundprofiler.</p>
        </div>
        <Button className="rounded-full px-5" onClick={openCreate}>
          <Plus className="mr-1.5 h-4 w-4" />Ny kund
        </Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-[18px] border border-[#e9e4dc] bg-white p-4 shadow-[0_3px_14px_rgba(39,43,42,0.035)]"><p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#929087]">Profiler i listan</p><p className="mt-2 font-heading text-2xl font-semibold text-[#272b2a]">{loading ? "–" : items.length}</p></div>
        <div className="rounded-[18px] border border-[#e9e4dc] bg-white p-4 shadow-[0_3px_14px_rgba(39,43,42,0.035)]"><p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#929087]">Aktiva profiler</p><p className="mt-2 font-heading text-2xl font-semibold text-[#272b2a]">{loading ? "–" : items.filter((c) => (c.status || "active") === "active").length}</p></div>
        <div className="rounded-[18px] border border-[#e9e4dc] bg-white p-4 shadow-[0_3px_14px_rgba(39,43,42,0.035)]"><p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#929087]">Leads</p><p className="mt-2 font-heading text-2xl font-semibold text-[#272b2a]">{loading ? "–" : items.filter((c) => c.status === "lead").length}</p></div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Sök kund…"
            className="h-12 rounded-full border-border/70 bg-card pl-11 pr-4 shadow-soft"
          />
        </div>
        {!loading && items.length > 0 && (
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {items.length} profiler
          </p>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-border/70 bg-card px-6 py-16 text-center shadow-soft">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-primary">
            <Users className="h-5 w-5" />
          </span>
          <p className="mt-4 font-heading text-xl font-semibold tracking-tight">
            {search.trim() ? "Inga kunder matchar sökningen" : "Inga kunder ännu"}
          </p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            {search.trim()
              ? "Prova ett annat namn eller rensa sökfältet."
              : "Lägg till din första kundprofil för att börja bygga historiken."}
          </p>
          {!search.trim() && (
            <Button className="mt-5 rounded-full px-5" onClick={openCreate}>
              <Plus className="mr-1.5 h-4 w-4" />Ny kund
            </Button>
          )}
        </div>
      ) : (
        <section className="overflow-hidden rounded-[18px] border border-[#e9e4dc] bg-white shadow-[0_3px_14px_rgba(39,43,42,0.035)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#efebe5] px-5 py-5"><div><h2 className="font-heading text-xl font-semibold text-[#272b2a]">Kundregister</h2><p className="mt-1 text-xs text-[#929087]">{items.length} profiler visas · öppna en patientprofil för full historik</p></div><span className="rounded-full bg-[#f3eee6] px-3 py-1.5 text-[10px] font-semibold text-[#8e7656]">LYDIA STUDIO</span></div>
          <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead className="bg-[#fcfbf9]"><tr className="border-b border-[#efebe5] text-[10px] font-semibold uppercase tracking-[0.14em] text-[#929087]"><th className="px-5 py-3">Kund</th><th className="px-4 py-3">Kontakt</th><th className="px-4 py-3">Registrerad</th><th className="px-4 py-3">Status</th><th className="px-5 py-3 text-right">Åtgärd</th></tr></thead><tbody className="divide-y divide-[#f0ede7]">{items.map((c) => { const status = c.status || "active"; const statusText = status === "active" ? "Aktiv" : status === "inactive" ? "Inaktiv" : status === "lead" ? "Lead" : status; const statusClass = status === "active" ? "bg-[#edf2ed] text-[#58715e]" : status === "lead" ? "bg-[#f5eee2] text-[#94764b]" : "bg-[#f1f0ed] text-[#77736c]"; const initials = String(c.name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join(""); return <tr key={c.id} className="group transition-colors hover:bg-[#fcfbf9]"><td className="px-5 py-3.5"><div className="flex items-center gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#f3eee6] font-heading text-xs font-semibold text-[#8e7656]">{initials}</span><div className="min-w-0"><p className="truncate text-sm font-semibold text-[#343733]">{c.name}</p><p className="text-[11px] text-[#99958d]">Kundprofil</p></div></div></td><td className="px-4 py-3.5"><p className="max-w-[230px] truncate text-xs text-[#62615b]">{c.email || "Ingen e-post"}</p><p className="mt-1 text-[11px] text-[#99958d]">{c.phone || "Inget telefonnummer"}</p></td><td className="px-4 py-3.5 text-xs text-[#77736b]">{c.created_date ? new Date(c.created_date).toLocaleDateString("sv-SE") : "—"}</td><td className="px-4 py-3.5"><span className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-semibold ${statusClass}`}>{statusText}</span></td><td className="px-5 py-3.5"><div className="flex items-center justify-end gap-1"><Button asChild size="icon" variant="ghost" className="h-8 w-8 rounded-full text-[#77736b] hover:bg-[#f3eee6] hover:text-[#272b2a]" title="Öppna kundprofil"><Link to={`/app/customers/${c.id}`}><Eye className="h-4 w-4" /></Link></Button><Button size="icon" variant="ghost" className="h-8 w-8 rounded-full text-[#77736b] hover:bg-[#f3eee6] hover:text-[#272b2a]" onClick={() => openEdit(c)} title="Redigera kund"><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" className="h-8 w-8 rounded-full text-[#a46b64] hover:bg-[#f7ecea]" onClick={() => remove(c)} title="Ta bort kund"><Trash2 className="h-4 w-4" /></Button></div></td></tr>; })}</tbody></table></div>
          <div className="border-t border-[#efebe5] bg-[#fcfbf9] px-5 py-3"><span className="text-[10px] text-[#99958d]">Patientdata visas endast för behörig personal.</span></div>
        </section>
      )}

      <CustomerFormDialog
        open={open}
        editing={editing}
        form={form}
        set={set}
        onSubmit={save}
        saving={saving}
        onClose={closeForm}
      />
    </div>
  );
}