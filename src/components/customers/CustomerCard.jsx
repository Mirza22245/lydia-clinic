import React from "react";
import { Link } from "react-router-dom";
import { Phone, Mail, Eye, Pencil, Trash2, MapPin, CalendarDays, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const statusLabels = { active: "Aktiv", inactive: "Inaktiv", lead: "Lead" };

const statusStyles = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  lead: "bg-amber-50 text-amber-700 ring-amber-600/15",
  inactive: "bg-muted text-muted-foreground ring-border",
};

const initials = (name) =>
  String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

const formatBirth = (value) => {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d.toLocaleDateString("sv-SE");
};

export default function CustomerCard({ customer, onEdit, onDelete }) {
  const c = customer;
  const status = c.status || "active";
  const tags = String(c.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const birth = formatBirth(c.birth_date);

  return (
    <article className="flex flex-col rounded-2xl border border-border/70 bg-card p-5 shadow-soft transition-shadow duration-300 hover:shadow-lift">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary font-heading text-sm font-semibold text-primary">
          {initials(c.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-lg font-semibold leading-tight tracking-tight">{c.name}</p>
          {birth && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />
              {birth}
            </p>
          )}
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset",
            statusStyles[status] || statusStyles.inactive
          )}
        >
          {statusLabels[status] || status}
        </span>
      </div>

      <div className="mt-4 space-y-2 text-sm">
        {c.phone && (
          <p className="flex items-center gap-2">
            <Phone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{c.phone}</span>
            {c.phone_verified && <span className="shrink-0 text-[11px] font-medium text-emerald-600">Verifierad</span>}
          </p>
        )}
        {c.email && (
          <p className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate">{c.email}</span>
            {c.email_verified && <span className="shrink-0 text-[11px] font-medium text-emerald-600">Verifierad</span>}
          </p>
        )}
        {c.address && (
          <p className="flex items-start gap-2 text-muted-foreground">
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span className="line-clamp-2">{c.address}</span>
          </p>
        )}
        {c.personnummer && (
          <p className="flex items-center gap-2 text-muted-foreground">
            <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
            <span className="tabular-nums">{c.personnummer}</span>
          </p>
        )}
      </div>

      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span key={tag} className="rounded-full bg-secondary px-2.5 py-1 text-[11px] font-medium text-primary">
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center gap-1 border-t border-border/60 pt-3">
        <Button asChild variant="ghost" size="sm" className="rounded-full px-3">
          <Link to={`/app/customers/${c.id}`}>
            <Eye className="mr-1.5 h-3.5 w-3.5" />Öppna
          </Link>
        </Button>
        <Button variant="ghost" size="sm" className="rounded-full px-3" onClick={() => onEdit(c)}>
          <Pencil className="mr-1.5 h-3.5 w-3.5" />Redigera
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto h-9 w-9 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          onClick={() => onDelete(c)}
          title="Ta bort kund"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}