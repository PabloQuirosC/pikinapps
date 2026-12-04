import { createFileRoute, Navigate, useNavigate } from "@tanstack/react-router";
import {
  Building2,
  Clock,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  Loader2,
  LogOut,
  Moon,
  Sun,
  Users as UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import logoUrl from "@/assets/logo.png";
import { CuentasPanel } from "@/components/admin/CuentasPanel";
import { EmpresaPanel } from "@/components/admin/EmpresaPanel";
import { HorarioRedesPanel } from "@/components/admin/HorarioRedesPanel";
import { MensajesPanel } from "@/components/admin/MensajesPanel";
import { PortafolioPanel } from "@/components/admin/PortafolioPanel";
import { ResumenPanel } from "@/components/admin/ResumenPanel";
import { AvatarBadge, roleLabel, type Panel } from "@/components/admin/shared";
import { useModal } from "@/components/modal/ModalProvider";
import { useAuth, can } from "@/store/auth";
import { useSite } from "@/store/site";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Panel de control — PikinApps" },
      { name: "description", content: "Administración del sitio: mensajes, contenido y cuentas." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Admin,
});

const navItems: {
  id: Panel;
  label: string;
  group: "Principal" | "Gestión";
  Icon: LucideIcon;
  needs?: "ver_usuarios";
}[] = [
  { id: "resumen", label: "Resumen", group: "Principal", Icon: LayoutDashboard },
  { id: "mensajes", label: "Mensajes", group: "Principal", Icon: Inbox },
  { id: "empresa", label: "Mi empresa", group: "Gestión", Icon: Building2 },
  { id: "horario", label: "Horario y redes", group: "Gestión", Icon: Clock },
  { id: "portafolio", label: "Portafolio", group: "Gestión", Icon: FolderKanban },
  { id: "usuarios", label: "Cuentas", group: "Gestión", Icon: UsersIcon, needs: "ver_usuarios" },
];

const panelTitles: Record<Panel, string> = {
  resumen: "Resumen",
  mensajes: "Mensajes",
  empresa: "Mi empresa",
  horario: "Horario y redes",
  portafolio: "Portafolio",
  usuarios: "Cuentas y permisos",
};

function Admin() {
  const { session, hydrated, initialize, logout } = useAuth();
  const {
    theme,
    toggleTheme,
    company,
    messages,
    loadMessages,
    loadProjects,
    loadSchedule,
    loadSocial,
  } = useSite();
  const modal = useModal();
  const navigate = useNavigate();
  const [panel, setPanel] = useState<Panel>("resumen");

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    if (session) {
      void loadMessages().catch(() => {});
      void loadProjects(true).catch(() => {});
      void loadSchedule().catch(() => {});
      void loadSocial(true).catch(() => {});
    }
  }, [session, loadMessages, loadProjects, loadSchedule, loadSocial]);

  const unreadCount = messages.filter((m) => m.status === "new").length;

  const exit = async () => {
    if (
      await modal.confirm({
        title: "¿Cerrar sesión?",
        message: "Volverás a la pantalla de inicio de sesión.",
        confirmText: "Salir",
      })
    ) {
      await logout();
      await navigate({ to: "/login" });
    }
  };

  if (!hydrated) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-6 animate-spin text-primary" />
          <p className="text-xs text-muted-foreground">Cargando panel...</p>
        </div>
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;

  const visibleNav = navItems.filter((n) => !n.needs || can(session.role, n.needs));

  return (
    <div className="admin-shell grain relative flex min-h-screen flex-col bg-background lg:h-screen lg:flex-row">
      {/* Resplandor ambiental sutil */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-40 -top-40 size-[34rem] rounded-full bg-primary/10 blur-[130px]" />
        <div className="absolute -bottom-48 left-1/4 size-[30rem] rounded-full bg-magenta/10 blur-[140px]" />
      </div>

      {/* Barra lateral */}
      <aside className="admin-sidebar flex w-full shrink-0 flex-col border-b border-border/80 bg-card/75 backdrop-blur-xl lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:border-b-0 lg:border-r">
        {/* Marca */}
        <div className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3 select-none">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl border border-border/80 bg-background/70 p-1.5">
              <img src={logoUrl} alt="" className="size-full object-contain" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display text-sm font-bold tracking-tight">
                {company.companyName}
                <span className="text-gradient">.</span>
              </span>
              <span className="block text-[0.68rem] text-muted-foreground">Admin Studio</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              className="grid size-9 place-items-center rounded-xl border border-border/80 hover:bg-muted"
              aria-label="Cambiar tema"
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </button>
            <button
              type="button"
              onClick={() => void exit()}
              className="grid size-9 place-items-center rounded-xl border border-border/80 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
              aria-label="Cerrar sesión"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>

        {/* Navegación */}
        <nav
          aria-label="Secciones del panel"
          className="flex gap-1.5 overflow-x-auto px-4 py-3 lg:flex-1 lg:flex-col lg:gap-6 lg:overflow-y-auto lg:px-4 lg:py-5"
        >
          {(["Principal", "Gestión"] as const).map((group) => {
            const items = visibleNav.filter((item) => item.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="flex gap-1.5 lg:flex-col lg:gap-1">
                <p className="hidden px-3 pb-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-muted-foreground/80 lg:block">
                  {group}
                </p>
                {items.map(({ id, label, Icon }) => {
                  const active = panel === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPanel(id)}
                      className={`group flex shrink-0 items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                        active
                          ? "bg-gradient-brand text-primary-foreground shadow-glow"
                          : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="size-4 shrink-0" />
                        <span>{label}</span>
                      </span>
                      {id === "mensajes" && unreadCount > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[0.68rem] font-bold ${
                            active
                              ? "bg-black/20 text-primary-foreground"
                              : "bg-primary/15 text-primary"
                          }`}
                        >
                          {unreadCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Pie de sidebar (desktop) */}
        <div className="hidden border-t border-border/70 p-4 lg:block">
          <div className="rounded-2xl border border-border/70 bg-background/50 p-3">
            <div className="flex items-center gap-3">
              <AvatarBadge name={session.name} highlight />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold leading-tight">{session.name}</p>
                <p className="mt-0.5 truncate text-[0.7rem] text-muted-foreground">
                  {roleLabel[session.role]}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="grid size-8 shrink-0 place-items-center rounded-lg border border-border/80 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label="Cambiar tema"
                title={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              >
                {theme === "dark" ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
              </button>
            </div>
            <div className="mt-3 border-t border-border/60 pt-3">
              <button
                type="button"
                onClick={() => void exit()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-border/80 px-2.5 py-2 text-xs font-medium text-muted-foreground transition hover:border-destructive/35 hover:bg-destructive/10 hover:text-destructive"
              >
                <LogOut className="size-3.5" /> Cerrar sesión
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Área principal */}
      <div className="admin-main flex min-w-0 flex-1 flex-col">
        {/* Barra superior contextual */}
        <div className="sticky top-0 z-20 hidden items-center justify-between border-b border-border/70 bg-background/70 px-8 py-3.5 backdrop-blur-xl lg:flex">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Panel</span>
            <span>/</span>
            <span className="font-semibold text-foreground">{panelTitles[panel]}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-1 text-[0.7rem] font-medium text-success">
              <span className="size-1.5 rounded-full bg-success" />
              Conectado
            </span>
          </div>
        </div>

        <main className="mx-auto w-full max-w-7xl flex-1 p-5 sm:p-7 lg:p-8">
          {panel === "resumen" && <ResumenPanel onGo={setPanel} />}
          {panel === "mensajes" && <MensajesPanel />}
          {panel === "empresa" && (
            <EmpresaPanel readOnly={!can(session.role, "editar_contenido")} />
          )}
          {panel === "horario" && (
            <HorarioRedesPanel readOnly={!can(session.role, "editar_contenido")} />
          )}
          {panel === "portafolio" && (
            <PortafolioPanel readOnly={!can(session.role, "editar_contenido")} />
          )}
          {panel === "usuarios" && (
            <CuentasPanel readOnly={!can(session.role, "editar_usuarios")} />
          )}
        </main>
      </div>
    </div>
  );
}
