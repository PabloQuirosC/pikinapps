import {
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useModal } from "@/components/modal/ModalProvider";
import { api } from "@/lib/api";
import { useSite } from "@/store/site";
import type { Project } from "@/types";
import { AdminPageHeader, MetricCard, adminInputClass, adminTextareaClass } from "./shared";

type ProjectFormState = {
  title: string;
  description: string;
  url: string;
  status: "published" | "draft";
};

const emptyForm = (): ProjectFormState => ({
  title: "",
  description: "",
  url: "",
  status: "published",
});

function toForm(project: Project): ProjectFormState {
  return {
    title: project.title,
    description: project.description,
    url: project.url ?? "",
    status: project.status,
  };
}

export function PortafolioPanel({ readOnly }: { readOnly: boolean }) {
  const { projects, loadProjects } = useSite();
  const modal = useModal();
  const [filter, setFilter] = useState<"all" | "published" | "draft">("all");
  const [query, setQuery] = useState("");
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectFormState>(emptyForm);

  const refresh = useCallback(
    async (label = "Cargando proyectos...") => {
      setBusyMessage(label);
      try {
        await loadProjects(true);
      } catch (error) {
        setBusyMessage(null);
        await modal.error({
          title: "No pudimos cargar el portafolio",
          message: error instanceof Error ? error.message : "Inténtalo nuevamente.",
        });
      } finally {
        setBusyMessage(null);
      }
    },
    [loadProjects, modal],
  );

  useEffect(() => {
    void refresh("Cargando proyectos...");
  }, [refresh]);

  const publishedCount = projects.filter((p) => p.status === "published").length;
  const draftCount = projects.filter((p) => p.status === "draft").length;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (filter !== "all" && p.status !== filter) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.url ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.order - b.order);
  }, [projects, filter, query]);

  const openCreate = () => {
    setEditingProject(null);
    setForm(emptyForm());
    setModalMode("create");
  };

  const openEdit = (project: Project) => {
    setEditingProject(project);
    setForm(toForm(project));
    setModalMode("edit");
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.title.trim()) {
      await modal.error({
        title: "Falta el nombre",
        message: "Escribe el nombre de la app o proyecto.",
      });
      return;
    }

    const cleanDescription = form.description.trim();
    const payload = {
      title: form.title.trim(),
      client: editingProject?.client ?? "",
      category: editingProject?.category || "Proyecto",
      url: form.url.trim() || null,
      repo_url: editingProject?.repoUrl ?? null,
      technologies: editingProject?.technologies ?? [],
      metrics: editingProject?.metrics ?? [],
      images: editingProject?.images ?? [],
      description: cleanDescription,
      case_study: cleanDescription,
      featured: editingProject?.featured ?? false,
      status: form.status,
      sort_order: editingProject?.order ?? projects.length + 1,
    };

    setBusyMessage(modalMode === "edit" ? "Actualizando proyecto..." : "Creando proyecto...");
    try {
      if (modalMode === "edit" && editingProject) {
        await api.updateProject(editingProject.id, payload);
      } else {
        await api.createProject(payload);
      }
      setBusyMessage("Actualizando portafolio...");
      await loadProjects(true);
      setModalMode(null);
      setEditingProject(null);
      setBusyMessage(null);
    } catch (error) {
      setBusyMessage(null);
      await modal.error({
        title: "No se pudo guardar el proyecto",
        message: error instanceof Error ? error.message : "Revisa los datos e inténtalo de nuevo.",
      });
    } finally {
      setBusyMessage(null);
    }
  };

  const handleDelete = async (project: Project) => {
    if (
      await modal.confirm({
        title: `¿Eliminar "${project.title}"?`,
        message: "El proyecto se eliminará permanentemente de la base de datos.",
        confirmText: "Eliminar",
        cancelText: "Cancelar",
        danger: true,
      })
    ) {
      setBusyMessage("Eliminando proyecto...");
      try {
        await api.deleteProject(project.id);
        setBusyMessage("Actualizando portafolio...");
        await loadProjects(true);
      } catch (error) {
        setBusyMessage(null);
        await modal.error({
          title: "No se pudo eliminar",
          message: error instanceof Error ? error.message : "Inténtalo nuevamente.",
        });
      } finally {
        setBusyMessage(null);
      }
    }
  };

  const toggleStatus = async (project: Project) => {
    const nextStatus = project.status === "published" ? "draft" : "published";
    setBusyMessage("Actualizando estado...");
    try {
      await api.updateProject(project.id, { status: nextStatus });
      await loadProjects(true);
    } catch (error) {
      setBusyMessage(null);
      await modal.error({
        title: "No se pudo cambiar el estado",
        message: error instanceof Error ? error.message : "Inténtalo nuevamente.",
      });
    } finally {
      setBusyMessage(null);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Vitrina pública"
        title="Portafolio"
        description="Agrega el nombre de cada app, de qué se trata y su enlace para mostrarla en tu web."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={Boolean(busyMessage)}
              onClick={() => void refresh("Actualizando proyectos...")}
              className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-3.5 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
            >
              <RefreshCw className={`size-4 ${busyMessage ? "animate-spin text-primary" : ""}`} />
              Actualizar
            </button>
            {!readOnly ? (
              <button
                type="button"
                disabled={Boolean(busyMessage)}
                onClick={openCreate}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-50"
              >
                <Plus className="size-4" />
                Nuevo proyecto
              </button>
            ) : (
              <span className="rounded-xl border border-border bg-muted/60 px-3.5 py-2 text-xs font-medium text-muted-foreground">
                Solo lectura
              </span>
            )}
          </div>
        }
      />

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Total proyectos"
          value={projects.length}
          hint="Registrados en tu portafolio"
          Icon={FolderKanban}
          accent="primary"
          onClick={() => setFilter("all")}
        />
        <MetricCard
          label="Publicados"
          value={publishedCount}
          hint="Visibles en tu sitio público"
          Icon={Eye}
          accent="success"
          onClick={() => setFilter("published")}
        />
        <MetricCard
          label="Borradores"
          value={draftCount}
          hint="Ocultos temporalmente"
          Icon={EyeOff}
          accent="default"
          onClick={() => setFilter("draft")}
        />
      </div>

      {/* Filtros + búsqueda */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border/80 bg-card/60 p-1.5 backdrop-blur-md">
          {(
            [
              ["all", "Todos", projects.length],
              ["published", "Publicados", publishedCount],
              ["draft", "Borradores", draftCount],
            ] as const
          ).map(([id, label, count]) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-gradient-brand text-primary-foreground shadow-glow"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[0.65rem] ${
                    active ? "bg-black/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar proyecto..."
            className="w-full rounded-xl border border-border/80 bg-card/70 py-2.5 pl-10 pr-9 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Lista de proyectos */}
      {list.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
          <span className="grid size-12 place-items-center rounded-2xl border border-border/80 bg-muted/60 text-muted-foreground">
            <FolderKanban className="size-5" />
          </span>
          <p className="mt-4 text-sm font-semibold">No hay proyectos todavía</p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {query
              ? "Prueba con otro término de búsqueda."
              : "Pulsa «Nuevo proyecto» y agrega el nombre de la app, de qué se trata y su link."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {list.map((project) => (
            <article
              key={project.id}
              className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card/70 p-5 shadow-card backdrop-blur-md transition hover:border-border"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-lg font-bold leading-snug">{project.title}</h3>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[0.68rem] font-semibold ${
                      project.status === "published"
                        ? "border-success/35 bg-success/10 text-success"
                        : "border-border bg-muted/60 text-muted-foreground"
                    }`}
                  >
                    {project.status === "published" ? "Publicado" : "Borrador"}
                  </span>
                </div>

                {project.description && (
                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
                {project.url ? (
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex max-w-[70%] items-center gap-1.5 truncate rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/20"
                  >
                    <ExternalLink className="size-3.5 shrink-0" />
                    <span className="truncate">{project.url}</span>
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Link2 className="size-3.5" /> Sin enlace
                  </span>
                )}

                {!readOnly && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void toggleStatus(project)}
                      className="grid size-8 place-items-center rounded-lg border border-border/70 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      title={
                        project.status === "published" ? "Pasar a borrador" : "Publicar proyecto"
                      }
                    >
                      {project.status === "published" ? (
                        <EyeOff className="size-3.5" />
                      ) : (
                        <Eye className="size-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(project)}
                      className="grid size-8 place-items-center rounded-lg border border-border/70 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      title="Editar proyecto"
                    >
                      <Edit3 className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(project)}
                      className="grid size-8 place-items-center rounded-lg border border-destructive/30 text-destructive transition hover:bg-destructive/10"
                      title="Eliminar proyecto"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal simplificado */}
      {modalMode && !readOnly && (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-background/75 p-4 backdrop-blur-md">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-modal-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-card"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border/70 px-6 py-5">
              <div>
                <p className="text-eyebrow">Portafolio</p>
                <h2 id="project-modal-title" className="mt-1 font-display text-xl font-bold">
                  {modalMode === "edit" ? "Editar proyecto" : "Nuevo proyecto"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Cerrar"
                className="grid size-9 place-items-center rounded-xl border border-border/80 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="grid gap-4 p-6">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Nombre de la app *
                </span>
                <input
                  required
                  placeholder="Ej. PikinApps Studio"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={adminInputClass}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  ¿De qué se trata? *
                </span>
                <textarea
                  required
                  rows={4}
                  placeholder="Describe brevemente qué hace la app y qué problema resuelve..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className={adminTextareaClass}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Link
                </span>
                <input
                  type="url"
                  placeholder="https://tu-app.com"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  className={adminInputClass}
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Estado
                </span>
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({ ...form, status: e.target.value as "published" | "draft" })
                  }
                  className={`${adminInputClass} admin-select`}
                >
                  <option value="published">Publicado</option>
                  <option value="draft">Borrador</option>
                </select>
              </label>

              <div className="mt-2 flex justify-end gap-2.5 border-t border-border/70 pt-5">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="rounded-xl border border-border/80 px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
                >
                  Cancelar
                </button>
                <button className="rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95">
                  {modalMode === "edit" ? "Guardar cambios" : "Crear proyecto"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Overlay bloqueante */}
      {busyMessage && (
        <div
          className="fixed inset-0 z-[220] grid place-items-center bg-background/75 backdrop-blur-md"
          role="status"
          aria-live="assertive"
          aria-label={busyMessage}
        >
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card/95 px-8 py-7 shadow-card">
            <Loader2 className="size-8 animate-spin text-primary" />
            <div className="text-center">
              <p className="text-sm font-semibold text-foreground">{busyMessage}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Espera un momento hasta recibir la respuesta del servidor...
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
