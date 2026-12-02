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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <CustomerCard key={c.id} customer={c} onEdit={openEdit} onDelete={remove} />
          ))}
        </div>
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