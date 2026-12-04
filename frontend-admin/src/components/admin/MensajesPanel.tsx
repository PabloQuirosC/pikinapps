import {
  Archive,
  Briefcase,
  Calendar,
  Check,
  DollarSign,
  Inbox,
  Loader2,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useModal } from "@/components/modal/ModalProvider";
import { api } from "@/lib/api";
import { useSite } from "@/store/site";
import type { Message, MessageStatus } from "@/types";
import { AdminPageHeader, AvatarBadge, formatShortDate } from "./shared";

const statusLabel: Record<MessageStatus, string> = {
  new: "Nuevo",
  read: "Leído",
  replied: "Respondido",
  archived: "Archivado",
  spam: "Spam",
};

const statusCls: Record<MessageStatus, string> = {
  new: "border-primary/30 bg-primary/15 text-primary",
  read: "border-border bg-muted/80 text-foreground",
  replied: "border-success/30 bg-success/15 text-success",
  archived: "border-border bg-muted/40 text-muted-foreground",
  spam: "border-destructive/30 bg-destructive/15 text-destructive",
};

const filters = ["all", "new", "read", "replied", "archived", "spam"] as const;

export function MensajesPanel() {
  const { messages, loadMessages, setMessageStatus, deleteMessage } = useSite();
  const modal = useModal();
  const [filter, setFilter] = useState<"all" | MessageStatus>("all");
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);

  const refresh = useCallback(
    async (label = "Cargando mensajes...") => {
      setBusyMessage(label);
      try {
        await loadMessages();
      } catch (error) {
        setBusyMessage(null);
        await modal.error({
          title: "No pudimos cargar los mensajes",
          message: error instanceof Error ? error.message : "Inténtalo nuevamente.",
        });
      } finally {
        setBusyMessage(null);
      }
    },
    [loadMessages, modal],
  );

  useEffect(() => {
    void refresh("Cargando mensajes...");
  }, [refresh]);

  const counts = useMemo(() => {
    const map: Record<"all" | MessageStatus, number> = {
      all: messages.length,
      new: 0,
      read: 0,
      replied: 0,
      archived: 0,
      spam: 0,
    };
    for (const m of messages) map[m.status] += 1;
    return map;
  }, [messages]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter !== "all" && m.status !== filter) return false;
      if (!q) return true;
      return (
        m.subject.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, filter, query]);

  const open: Message | undefined = messages.find((m) => m.id === sel);

  const changeStatus = async (id: string, status: MessageStatus, silent = false) => {
    if (!silent) setBusyMessage("Actualizando estado...");
    try {
      await api.updateMessageStatus(id, status);
      setMessageStatus(id, status);
    } catch (error) {
      setBusyMessage(null);
      if (!silent) {
        await modal.error({
          title: "No se pudo actualizar el estado",
          message: error instanceof Error ? error.message : "Inténtalo nuevamente.",
        });
      }
    } finally {
      if (!silent) setBusyMessage(null);
    }
  };

  const remove = async (m: Message) => {
    if (
      await modal.confirm({
        title: "¿Eliminar mensaje?",
        message: `El mensaje de ${m.name} se borrará permanentemente de la base de datos.`,
        confirmText: "Eliminar",
        danger: true,
      })
    ) {
      setBusyMessage("Eliminando mensaje...");
      try {
        await api.deleteMessage(m.id);
        deleteMessage(m.id);
        if (sel === m.id) setSel(null);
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

  return (
    <div>
      <AdminPageHeader
        eyebrow="Comunicación"
        title="Mensajes"
        description="Bandeja de entrada de las solicitudes y contactos enviados desde tu portafolio."
        actions={
          <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
            <button
              type="button"
              disabled={Boolean(busyMessage)}
              onClick={() => void refresh("Actualizando mensajes...")}
              className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-3.5 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
              title="Actualizar bandeja"
            >
              <RefreshCw className={`size-4 ${busyMessage ? "animate-spin text-primary" : ""}`} />
              Actualizar
            </button>
            <div className="relative flex-1 sm:w-72 sm:flex-none">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre, asunto..."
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
        }
      />

      {/* Filtros con contador */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {filters.map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border/70 bg-card/50 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <span>{f === "all" ? "Todos" : statusLabel[f]}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[0.65rem] ${
                  active ? "bg-primary/20 text-primary" : "bg-muted text-muted-foreground"
                }`}
              >
                {counts[f]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bandeja split-pane */}
      {list.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
          <span className="grid size-12 place-items-center rounded-2xl border border-border/80 bg-muted/60 text-muted-foreground">
            <Inbox className="size-5" />
          </span>
          <p className="mt-4 text-sm font-semibold">No se encontraron mensajes</p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {query
              ? "Prueba con otro término de búsqueda o cambia el filtro de estado."
              : "No hay mensajes registrados en esta categoría todavía."}
          </p>
        </div>
      ) : (
        <div className="grid overflow-hidden rounded-2xl border border-border/80 bg-card/70 shadow-card backdrop-blur-md lg:grid-cols-[minmax(300px,0.95fr)_1.35fr]">
          {/* Lista izquierda */}
          <ul className="max-h-[38rem] divide-y divide-border/70 overflow-y-auto border-b border-border/70 lg:border-b-0 lg:border-r">
            {list.map((m) => {
              const isSelected = sel === m.id;
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSel(m.id);
                      if (m.status === "new") void changeStatus(m.id, "read", true);
                    }}
                    className={`relative flex w-full items-start gap-3.5 px-5 py-4 text-left transition ${
                      isSelected
                        ? "bg-primary/8"
                        : "hover:bg-muted/40"
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-gradient-brand" />
                    )}
                    <div className="relative">
                      <AvatarBadge name={m.name} size="sm" highlight={m.status === "new"} />
                      {m.status === "new" && (
                        <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-primary ring-2 ring-card" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {m.name}
                        </span>
                        <span className="shrink-0 text-[0.68rem] text-muted-foreground">
                          {formatShortDate(m.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-medium text-foreground/90">
                        {m.subject}
                      </p>
                      <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                        {m.message}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[0.62rem] font-semibold uppercase tracking-wider ${statusCls[m.status]}`}
                        >
                          {statusLabel[m.status]}
                        </span>
                        {m.projectType && (
                          <span className="truncate text-[0.68rem] text-muted-foreground">
                            {m.projectType}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Panel de lectura derecho */}
          {open ? (
            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-5">
                  <div className="flex items-center gap-3.5">
                    <AvatarBadge name={open.name} size="lg" highlight={open.status === "new"} />
                    <div>
                      <h2 className="font-display text-lg font-bold leading-snug">
                        {open.subject}
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">{open.name}</span> ·{" "}
                        {open.email}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusCls[open.status]}`}
                  >
                    {statusLabel[open.status]}
                  </span>
                </div>

                {/* Metadata chips */}
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/40 px-3.5 py-2.5 text-xs">
                    <Briefcase className="size-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <span className="block text-[0.68rem] text-muted-foreground">Proyecto</span>
                      <span className="block truncate font-medium">{open.projectType}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/40 px-3.5 py-2.5 text-xs">
                    <DollarSign className="size-4 shrink-0 text-success" />
                    <div className="min-w-0">
                      <span className="block text-[0.68rem] text-muted-foreground">
                        Presupuesto
                      </span>
                      <span className="block truncate font-medium">{open.budget}</span>
                    </div>
                  </div>
                  {open.phone && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/40 px-3.5 py-2.5 text-xs">
                      <Phone className="size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <span className="block text-[0.68rem] text-muted-foreground">Teléfono</span>
                        <span className="block truncate font-medium">{open.phone}</span>
                      </div>
                    </div>
                  )}
                  <div className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-background/40 px-3.5 py-2.5 text-xs">
                    <Calendar className="size-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <span className="block text-[0.68rem] text-muted-foreground">Recibido</span>
                      <span className="block truncate font-medium">
                        {new Date(open.createdAt).toLocaleString("es")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Cuerpo del mensaje */}
                <div className="mt-5 rounded-2xl border border-border/70 bg-background/50 p-5">
                  <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/95">
                    {open.message}
                  </p>
                </div>
              </div>

              {/* Barra de acciones */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-border/70 pt-5">
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`mailto:${open.email}?subject=Re: ${encodeURIComponent(open.subject)}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-4 py-2.5 text-xs font-semibold text-primary-foreground shadow-glow transition hover:opacity-95"
                  >
                    <Mail className="size-4" /> Responder por correo
                  </a>
                  <button
                    type="button"
                    onClick={() => void changeStatus(open.id, "replied")}
                    className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background/50 px-3.5 py-2.5 text-xs font-medium transition hover:bg-muted"
                  >
                    <Check className="size-4 text-success" /> Marcar respondido
                  </button>
                  <button
                    type="button"
                    onClick={() => void changeStatus(open.id, "archived")}
                    className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-background/50 px-3.5 py-2.5 text-xs font-medium transition hover:bg-muted"
                  >
                    <Archive className="size-4" /> Archivar
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void remove(open)}
                  className="inline-flex items-center gap-2 rounded-xl border border-destructive/35 px-3.5 py-2.5 text-xs font-medium text-destructive transition hover:bg-destructive/10"
                >
                  <Trash2 className="size-4" /> Eliminar
                </button>
              </div>
            </div>
          ) : (
            <div className="flex min-h-[24rem] flex-col items-center justify-center p-10 text-center">
              <span className="grid size-12 place-items-center rounded-2xl border border-border/80 bg-muted/60 text-muted-foreground">
                <Mail className="size-5" />
              </span>
              <p className="mt-4 text-sm font-semibold">Selecciona un mensaje</p>
              <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                Haz clic en cualquier conversación de la izquierda para ver los detalles y responder.
              </p>
            </div>
          )}
        </div>
      )}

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
