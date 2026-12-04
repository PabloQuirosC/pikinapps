import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  FolderKanban,
  Inbox,
  Mail,
  MapPin,
  MessageSquare,
  Sparkles,
  Users,
} from "lucide-react";
import { useAuth, can } from "@/store/auth";
import { useSite } from "@/store/site";
import type { MessageStatus } from "@/types";
import {
  AdminPageHeader,
  AvatarBadge,
  MetricCard,
  formatShortDate,
  type Panel,
} from "./shared";

const statusLabel: Record<MessageStatus, string> = {
  new: "Nuevo",
  read: "Leído",
  replied: "Respondido",
  archived: "Archivado",
  spam: "Spam",
};

const statusBadge: Record<MessageStatus, string> = {
  new: "border-primary/30 bg-primary/15 text-primary",
  read: "border-border bg-muted/70 text-foreground",
  replied: "border-success/30 bg-success/15 text-success",
  archived: "border-border bg-muted/40 text-muted-foreground",
  spam: "border-destructive/30 bg-destructive/15 text-destructive",
};

export function ResumenPanel({ onGo }: { onGo: (p: Panel) => void }) {
  const session = useAuth((s) => s.session);
  const { company, messages, projects, experience, skills } = useSite();

  const newCount = messages.filter((m) => m.status === "new").length;
  const repliedCount = messages.filter((m) => m.status === "replied").length;
  const publishedProjects = projects.filter((p) => p.status === "published").length;
  const visibleSkills = skills.filter((s) => s.visible).length;
  const visibleExperience = experience.filter((e) => e.visible).length;

  const today = new Intl.DateTimeFormat("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  const firstName = session?.name?.split(" ")[0] ?? "Administrador";

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow={today}
        title={`Hola, ${firstName}`}
        description={`Vista general de ${company.companyName}. Revisa los mensajes entrantes, el estado de tu portafolio y accesos rápidos.`}
        actions={
          <>
            <button
              type="button"
              onClick={() => onGo("empresa")}
              className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-4 py-2.5 text-sm font-medium transition hover:border-primary/40 hover:bg-card"
            >
              <Building2 className="size-4 text-primary" />
              Editar empresa
            </button>
            <button
              type="button"
              onClick={() => onGo("mensajes")}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95"
            >
              <Inbox className="size-4" />
              Ver mensajes
            </button>
          </>
        }
      />

      {/* KPIs */}
      <section aria-label="Métricas principales" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Sin leer"
          value={newCount}
          hint={newCount > 0 ? "Requieren tu atención" : "Bandeja al día"}
          Icon={Inbox}
          accent={newCount > 0 ? "primary" : "default"}
          onClick={() => onGo("mensajes")}
        />
        <MetricCard
          label="Mensajes totales"
          value={messages.length}
          hint={`${repliedCount} respondidos hasta ahora`}
          Icon={MessageSquare}
          accent="magenta"
          onClick={() => onGo("mensajes")}
        />
        <MetricCard
          label="Portafolio activo"
          value={publishedProjects}
          hint={`${projects.length} proyectos registrados`}
          Icon={FolderKanban}
          accent="success"
          onClick={() => onGo("portafolio")}
        />
        <MetricCard
          label="Perfil profesional"
          value={`${visibleExperience + visibleSkills}`}
          hint={`${visibleExperience} experiencias · ${visibleSkills} habilidades`}
          Icon={Briefcase}
          accent="default"
          onClick={() => onGo("empresa")}
        />
      </section>

      {/* Actividad y perfil */}
      <section className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
        {/* Últimos mensajes */}
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/70 backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 border-b border-border/70 px-6 py-4">
            <div>
              <h2 className="font-display text-base font-semibold">Últimos mensajes</h2>
              <p className="text-xs text-muted-foreground">
                Consultas recientes recibidas desde el formulario de contacto.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onGo("mensajes")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border/80 px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-primary/40 hover:bg-muted"
            >
              Ver todos
              <ArrowRight className="size-3.5" />
            </button>
          </div>

          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
              <span className="grid size-12 place-items-center rounded-2xl border border-border/80 bg-muted/60 text-muted-foreground">
                <Mail className="size-5" />
              </span>
              <p className="mt-4 text-sm font-semibold">Tu bandeja está vacía</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
                Cuando alguien complete el formulario de contacto en tu portafolio público, el
                mensaje aparecerá automáticamente aquí.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              {messages.slice(0, 5).map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => onGo("mensajes")}
                    className="flex w-full items-center gap-4 px-6 py-4 text-left transition hover:bg-muted/40"
                  >
                    <AvatarBadge name={m.name} highlight={m.status === "new"} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {m.subject}
                        </p>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[0.68rem] font-semibold ${statusBadge[m.status]}`}
                        >
                          {statusLabel[m.status]}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {m.name} · {m.email}
                      </p>
                      <p className="mt-1 line-clamp-1 text-xs text-muted-foreground/80">
                        {m.message}
                      </p>
                    </div>
                    <span className="hidden shrink-0 text-[0.7rem] text-muted-foreground sm:block">
                      {formatShortDate(m.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Columna derecha: resumen de marca y accesos */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border/80 bg-card/70 p-6 backdrop-blur-md">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-gradient-brand text-primary-foreground shadow-glow">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <h2 className="font-display text-base font-semibold">{company.companyName}</h2>
                  <p className="text-xs text-muted-foreground">{company.role || "Estudio web"}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-[0.7rem] font-semibold text-success">
                <CheckCircle2 className="size-3.5" />
                Activo
              </span>
            </div>

            <dl className="mt-5 space-y-3 border-t border-border/70 pt-5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Titular</dt>
                <dd className="truncate font-medium text-foreground">{company.ownerName}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <Mail className="size-3.5" /> Correo público
                </dt>
                <dd className="truncate font-medium text-foreground">
                  {company.email || "Sin configurar"}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <MapPin className="size-3.5" /> Ubicación
                </dt>
                <dd className="truncate font-medium text-foreground">
                  {company.location || "Sin configurar"}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-border/80 bg-card/70 p-6 backdrop-blur-md">
            <h2 className="font-display text-base font-semibold">Accesos rápidos</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Atajos a las áreas que más utilizas.
            </p>
            <div className="mt-4 grid gap-2.5">
              <button
                type="button"
                onClick={() => onGo("mensajes")}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-background/40 px-4 py-3 text-left transition hover:border-primary/40 hover:bg-muted/50"
              >
                <span className="flex items-center gap-3">
                  <Inbox className="size-4 text-primary" />
                  <span>
                    <span className="block text-sm font-semibold">Bandeja de mensajes</span>
                    <span className="block text-xs text-muted-foreground">
                      Revisar y responder consultas
                    </span>
                  </span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground" />
              </button>

              <button
                type="button"
                onClick={() => onGo("empresa")}
                className="flex items-center justify-between rounded-xl border border-border/70 bg-background/40 px-4 py-3 text-left transition hover:border-primary/40 hover:bg-muted/50"
              >
                <span className="flex items-center gap-3">
                  <Building2 className="size-4 text-primary" />
                  <span>
                    <span className="block text-sm font-semibold">Contenido de la empresa</span>
                    <span className="block text-xs text-muted-foreground">
                      Identidad, experiencia y habilidades
                    </span>
                  </span>
                </span>
                <ArrowRight className="size-4 text-muted-foreground" />
              </button>

              {session && can(session.role, "ver_usuarios") && (
                <button
                  type="button"
                  onClick={() => onGo("usuarios")}
                  className="flex items-center justify-between rounded-xl border border-border/70 bg-background/40 px-4 py-3 text-left transition hover:border-primary/40 hover:bg-muted/50"
                >
                  <span className="flex items-center gap-3">
                    <Users className="size-4 text-primary" />
                    <span>
                      <span className="block text-sm font-semibold">Usuarios y permisos</span>
                      <span className="block text-xs text-muted-foreground">
                        Controlar accesos y roles del panel
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
