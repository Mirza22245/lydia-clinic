import React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";

const field = "h-11 rounded-xl border-border/70 bg-card";

function SectionLabel({ children }) {
  return (
    <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{children}</p>
  );
}

export default function CustomerFormDialog({ open, editing, form, set, onSubmit, saving, onClose }) {
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto rounded-2xl border-border/70 p-0 sm:max-w-lg">
        <div className="border-b border-border/60 px-6 pb-5 pr-14 pt-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">Kundprofil</p>
          <DialogHeader className="mt-2 space-y-1.5">
            <DialogTitle className="font-heading text-2xl font-semibold tracking-tight">
              {editing ? "Redigera kund" : "Ny kund"}
            </DialogTitle>
            <DialogDescription>
              {editing ? "Uppdatera kunduppgifter." : "Lägg till en ny kundprofil."}
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={onSubmit} className="px-6 py-5">
          <SectionLabel>Personuppgifter</SectionLabel>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="name" className="text-xs font-medium text-muted-foreground">Namn</Label>
              <Input id="name" value={form.name} onChange={set("name")} required autoFocus className={field} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="personnummer" className="text-xs font-medium text-muted-foreground">Personnummer</Label>
                <Input id="personnummer" value={form.personnummer} onChange={set("personnummer")} placeholder="ÅÅMMDD-XXXX" className={field} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="birth_date" className="text-xs font-medium text-muted-foreground">Födelsedatum</Label>
                <Input id="birth_date" type="date" value={form.birth_date} onChange={set("birth_date")} className={field} />
              </div>
            </div>
          </div>

          <div className="mt-6">
            <SectionLabel>Kontakt</SectionLabel>
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-medium text-muted-foreground">E-post</Label>
                  <Input id="email" type="email" value={form.email} onChange={set("email")} className={field} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-xs font-medium text-muted-foreground">Telefon</Label>
                  <Input id="phone" value={form.phone} onChange={set("phone")} className={field} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="address" className="text-xs font-medium text-muted-foreground">Adress</Label>
                <Input id="address" value={form.address} onChange={set("address")} className={field} />
              </div>
            </div>
          </div>

          <div className="mt-6">
            <SectionLabel>Klinik</SectionLabel>
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="status" className="text-xs font-medium text-muted-foreground">Status</Label>
                  <select
                    id="status"
                    value={form.status}
                    onChange={set("status")}
                    className="h-11 w-full rounded-xl border border-border/70 bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="active">Aktiv</option>
                    <option value="inactive">Inaktiv</option>
                    <option value="lead">Lead</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="tags" className="text-xs font-medium text-muted-foreground">Taggar</Label>
                  <Input id="tags" value={form.tags} onChange={set("tags")} placeholder="t.ex. VIP, botox" className={field} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="notes" className="text-xs font-medium text-muted-foreground">Anteckningar</Label>
                <Textarea id="notes" value={form.notes} onChange={set("notes")} rows={3} className="rounded-xl border-border/70 bg-card" />
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border/60 pt-5 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" className="rounded-full px-5" onClick={onClose}>Avbryt</Button>
            <Button type="submit" className="rounded-full px-6" disabled={saving || !form.name.trim()}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editing ? "Spara" : "Lägg till"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}