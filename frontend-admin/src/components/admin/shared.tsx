import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export type Panel = "resumen" | "mensajes" | "empresa" | "horario" | "portafolio" | "usuarios";

export const roleLabel = {
  admin: "Administrador",
  editor: "Editor/a",
  lector: "Lector",
} as const;

export const adminInputClass =
  "autofill-field w-full rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/60 hover:border-border focus:border-primary focus:bg-background/90 focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-55";

export const adminTextareaClass =
  "autofill-field w-full rounded-xl border border-border/80 bg-background/60 px-3.5 py-3 text-sm leading-relaxed text-foreground outline-none transition placeholder:text-muted-foreground/60 hover:border-border focus:border-primary focus:bg-background/90 focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-55";

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export function formatLastLogin(value: string | null): string {
  if (!value) return "Nunca";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Fecha no disponible";
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function formatShortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("es-ES", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function AdminPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-7 flex flex-col gap-4 border-b border-border/70 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}

export function AvatarBadge({
  name,
  size = "md",
  highlight = false,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  highlight?: boolean;
}) {
  const sizeCls =
    size === "sm"
      ? "size-8 text-xs"
      : size === "lg"
        ? "size-11 text-sm"
        : "size-9 text-xs";
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full font-display font-bold tracking-tight ${sizeCls} ${
        highlight
          ? "bg-gradient-brand text-primary-foreground shadow-glow"
          : "border border-border/80 bg-muted/80 text-foreground"
      }`}
    >
      {getInitials(name)}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  hint,
  Icon,
  accent = "default",
  onClick,
}: {
  label: string;
  value: string | number;
  hint: string;
  Icon: LucideIcon;
  accent?: "primary" | "success" | "magenta" | "default";
  onClick?: () => void;
}) {
  const iconTone =
    accent === "primary"
      ? "bg-primary/15 text-primary border-primary/25"
      : accent === "success"
        ? "bg-success/15 text-success border-success/25"
        : accent === "magenta"
          ? "bg-magenta/15 text-magenta border-magenta/25"
          : "bg-muted text-foreground border-border";

  const content = (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </p>
        <p className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground">
          {value}
        </p>
        <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
      </div>
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl border ${iconTone}`}>
        <Icon className="size-5" />
      </span>
    </div>
  );

  const baseCls =
    "group relative overflow-hidden rounded-2xl border border-border/80 bg-card/75 p-5 text-left backdrop-blur-md transition duration-200";

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${baseCls} hover:-translate-y-0.5 hover:border-primary/40 hover:bg-card hover:shadow-card`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseCls}>{content}</div>;
}
