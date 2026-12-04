import {
  CalendarOff,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Share2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useModal } from "@/components/modal/ModalProvider";
import { api } from "@/lib/api";
import { useSite } from "@/store/site";
import type { DaySchedule, Schedule, ScheduleException, SocialLink, SocialNetwork } from "@/types";
import { AdminPageHeader, MetricCard, adminInputClass } from "./shared";

type TabId = "Horario" | "Redes";

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;
const DAY_LABELS: Record<number, { full: string; short: string }> = {
  0: { full: "Domingo", short: "DOM" },
  1: { full: "Lunes", short: "LUN" },
  2: { full: "Martes", short: "MAR" },
  3: { full: "Miércoles", short: "MIÉ" },
  4: { full: "Jueves", short: "JUE" },
  5: { full: "Viernes", short: "VIE" },
  6: { full: "Sábado", short: "SÁB" },
};

const TIMEZONE_PRESETS = [
  "America/Costa_Rica",
  "America/Mexico_City",
  "America/Bogota",
  "America/Lima",
  "America/Argentina/Buenos_Aires",
  "America/Santiago",
  "America/New_York",
  "Europe/Madrid",
];

const NETWORK_META: Record<
  SocialNetwork,
  { label: string; abbr: string; badgeClass: string; placeholder: string }
> = {
  linkedin: {
    label: "LinkedIn",
    abbr: "in",
    badgeClass: "border-sky-500/30 bg-sky-500/15 text-sky-400",
    placeholder: "https://linkedin.com/in/tu-perfil",
  },
  github: {
    label: "GitHub",
    abbr: "gh",
    badgeClass: "border-zinc-400/30 bg-zinc-500/15 text-zinc-300",
    placeholder: "https://github.com/tu-usuario",
  },
  instagram: {
    label: "Instagram",
    abbr: "ig",
    badgeClass: "border-pink-500/30 bg-pink-500/15 text-pink-400",
    placeholder: "https://instagram.com/tu-cuenta",
  },
  facebook: {
    label: "Facebook",
    abbr: "fb",
    badgeClass: "border-blue-500/30 bg-blue-500/15 text-blue-400",
    placeholder: "https://facebook.com/tu-pagina",
  },
  x: {
    label: "X (Twitter)",
    abbr: "X",
    badgeClass: "border-neutral-400/30 bg-neutral-500/15 text-neutral-200",
    placeholder: "https://x.com/tu-usuario",
  },
  whatsapp: {
    label: "WhatsApp",
    abbr: "wa",
    badgeClass: "border-emerald-500/30 bg-emerald-500/15 text-emerald-400",
    placeholder: "https://wa.me/50688888888",
  },
  youtube: {
    label: "YouTube",
    abbr: "yt",
    badgeClass: "border-red-500/30 bg-red-500/15 text-red-400",
    placeholder: "https://youtube.com/@tu-canal",
  },
};

const NETWORK_LIST = Object.keys(NETWORK_META) as SocialNetwork[];

function normalizeDays(days: DaySchedule[]): DaySchedule[] {
  const map = new Map(days.map((d) => [d.day, d]));
  return Array.from({ length: 7 }, (_, day) => {
    const existing = map.get(day);
    return existing
      ? { day, enabled: existing.enabled, slots: existing.slots.map((s) => ({ ...s })) }
      : { day, enabled: false, slots: [] };
  });
}

function ToggleSwitch({
  checked,
  disabled,
  onChange,
  label,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked
          ? "border-primary/50 bg-primary shadow-glow"
          : "border-border/80 bg-muted/80"
      }`}
    >
      <span
        className={`inline-block size-4 rounded-full bg-white shadow transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function HorarioRedesPanel({ readOnly }: { readOnly: boolean }) {
  const { schedule, social, setSchedule, loadSchedule, setSocial, loadSocial } = useSite();
  const modal = useModal();

  const [tab, setTab] = useState<TabId>("Horario");
  const [refreshing, setRefreshing] = useState(false);

  // Estado del horario
  const [draftSchedule, setDraftSchedule] = useState<Schedule>(() => ({
    timezone: schedule.timezone,
    days: normalizeDays(schedule.days),
    exceptions: schedule.exceptions.map((e) => ({ ...e })),
  }));
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [newException, setNewException] = useState<ScheduleException>({
    date: "",
    label: "",
    closed: true,
  });

  // Estado del modal de redes sociales
  const [socialModalOpen, setSocialModalOpen] = useState(false);
  const [editingSocial, setEditingSocial] = useState<SocialLink | null>(null);
  const [socialForm, setSocialForm] = useState<{
    network: SocialNetwork;
    url: string;
    visible: boolean;
    sortOrder: number;
  }>({
    network: "linkedin",
    url: "",
    visible: true,
    sortOrder: 0,
  });
  const [savingSocial, setSavingSocial] = useState(false);

  useEffect(() => {
    setDraftSchedule({
      timezone: schedule.timezone,
      days: normalizeDays(schedule.days),
      exceptions: schedule.exceptions.map((e) => ({ ...e })),
    });
  }, [schedule]);

  const hasScheduleChanges = useMemo(() => {
    const cleanCurrent = {
      timezone: schedule.timezone,
      days: normalizeDays(schedule.days),
      exceptions: schedule.exceptions,
    };
    return JSON.stringify(draftSchedule) !== JSON.stringify(cleanCurrent);
  }, [draftSchedule, schedule]);

  const activeDaysCount = draftSchedule.days.filter((d) => d.enabled && d.slots.length > 0).length;
  const visibleSocialCount = social.filter((s) => s.visible).length;

  const reloadAll = async () => {
    setRefreshing(true);
    setSaveBanner(null);
    try {
      await Promise.all([loadSchedule(), loadSocial(true)]);
    } catch (error) {
      await modal.error({
        title: "No se pudo sincronizar",
        message: error instanceof Error ? error.message : "Error al cargar horario y redes.",
      });
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void reloadAll();
  }, []);

  // --- Handlers de Horario ---

  const updateDay = (dayNumber: number, updater: (day: DaySchedule) => DaySchedule) => {
    setSaveBanner(null);
    setDraftSchedule((prev) => ({
      ...prev,
      days: prev.days.map((d) => (d.day === dayNumber ? updater(d) : d)),
    }));
  };

  const toggleDayEnabled = (dayNumber: number) => {
    updateDay(dayNumber, (d) => {
      const enabled = !d.enabled;
      const slots = enabled && d.slots.length === 0 ? [{ open: "08:00", close: "17:00" }] : d.slots;
      return { ...d, enabled, slots };
    });
  };

  const addSlot = (dayNumber: number) => {
    updateDay(dayNumber, (d) => ({
      ...d,
      enabled: true,
      slots: [...d.slots, { open: "13:00", close: "18:00" }],
    }));
  };

  const updateSlot = (dayNumber: number, idx: number, field: "open" | "close", value: string) => {
    updateDay(dayNumber, (d) => ({
      ...d,
      slots: d.slots.map((s, i) => (i === idx ? { ...s, [field]: value } : s)),
    }));
  };

  const removeSlot = (dayNumber: number, idx: number) => {
    updateDay(dayNumber, (d) => {
      const slots = d.slots.filter((_, i) => i !== idx);
      return { ...d, slots, enabled: slots.length > 0 ? d.enabled : false };
    });
  };

  const copyMondayToWeekdays = () => {
    const monday = draftSchedule.days.find((d) => d.day === 1);
    if (!monday) return;
    setSaveBanner(null);
    setDraftSchedule((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.day >= 1 && d.day <= 5
          ? {
              day: d.day,
              enabled: monday.enabled,
              slots: monday.slots.map((s) => ({ ...s })),
            }
          : d,
      ),
    }));
  };

  const addException = () => {
    if (!newException.date || !newException.label.trim()) return;
    setSaveBanner(null);
    setDraftSchedule((prev) => ({
      ...prev,
      exceptions: [
        ...prev.exceptions,
        { date: newException.date, label: newException.label.trim(), closed: newException.closed },
      ],
    }));
    setNewException({ date: "", label: "", closed: true });
  };

  const removeException = (idx: number) => {
    setSaveBanner(null);
    setDraftSchedule((prev) => ({
      ...prev,
      exceptions: prev.exceptions.filter((_, i) => i !== idx),
    }));
  };

  const discardSchedule = () => {
    setSaveBanner(null);
    setDraftSchedule({
      timezone: schedule.timezone,
      days: normalizeDays(schedule.days),
      exceptions: schedule.exceptions.map((e) => ({ ...e })),
    });
  };

  const saveSchedule = async () => {
    if (readOnly) return;
    setSavingSchedule(true);
    try {
      const saved = await api.updateSchedule({
        timezone: draftSchedule.timezone.trim() || "America/Costa_Rica",
        days: draftSchedule.days,
        exceptions: draftSchedule.exceptions,
      });
      setSchedule({
        timezone: saved.timezone,
        days: saved.days,
        exceptions: saved.exceptions,
      });
      setSaveBanner("Horario guardado y sincronizado correctamente.");
      await modal.success({
        title: "Horario guardado",
        message: "El horario de atención ya está actualizado en el sitio público.",
      });
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : "Verifica los bloques de horario e intenta nuevamente.";
      setSaveBanner(`No se pudo guardar: ${msg}`);
      await modal.error({
        title: "No se pudo guardar el horario",
        message: msg,
      });
    } finally {
      setSavingSchedule(false);
    }
  };

  // --- Handlers de Redes Sociales ---

  const openCreateSocial = () => {
    setEditingSocial(null);
    setSocialForm({
      network: "linkedin",
      url: "",
      visible: true,
      sortOrder: social.length,
    });
    setSocialModalOpen(true);
  };

  const openEditSocial = (item: SocialLink) => {
    setEditingSocial(item);
    setSocialForm({
      network: item.network,
      url: item.url,
      visible: item.visible,
      sortOrder: item.sortOrder ?? 0,
    });
    setSocialModalOpen(true);
  };

  const closeSocialModal = () => {
    if (savingSocial) return;
    setSocialModalOpen(false);
    setEditingSocial(null);
  };

  const submitSocial = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (readOnly) return;
    const cleanedUrl = socialForm.url.trim();
    if (!cleanedUrl) return;

    setSavingSocial(true);
    try {
      if (editingSocial) {
        const updated = await api.updateSocialLink(editingSocial.id, {
          network: socialForm.network,
          url: cleanedUrl,
          visible: socialForm.visible,
          sort_order: socialForm.sortOrder,
        });
        setSocial(
          social
            .map((item) =>
              item.id === editingSocial.id
                ? {
                    id: String(updated.id),
                    network: updated.network,
                    url: updated.url,
                    visible: updated.visible,
                    sortOrder: updated.sort_order,
                  }
                : item,
            )
            .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
        );
      } else {
        const created = await api.createSocialLink({
          network: socialForm.network,
          url: cleanedUrl,
          visible: socialForm.visible,
          sort_order: socialForm.sortOrder,
        });
        setSocial(
          [
            ...social,
            {
              id: String(created.id),
              network: created.network,
              url: created.url,
              visible: created.visible,
              sortOrder: created.sort_order,
            },
          ].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
        );
      }
      setSocialModalOpen(false);
      setEditingSocial(null);
    } catch (error) {
      await modal.error({
        title: "No se pudo guardar la red social",
        message:
          error instanceof Error
            ? error.message
            : "Verifica que la URL comience con http:// o https://.",
      });
    } finally {
      setSavingSocial(false);
    }
  };

  const toggleSocialVisible = async (item: SocialLink) => {
    if (readOnly) return;
    try {
      const updated = await api.updateSocialLink(item.id, { visible: !item.visible });
      setSocial(social.map((s) => (s.id === item.id ? { ...s, visible: updated.visible } : s)));
    } catch (error) {
      await modal.error({
        title: "No se pudo actualizar la visibilidad",
        message: error instanceof Error ? error.message : "Intenta nuevamente.",
      });
    }
  };

  const removeSocial = async (item: SocialLink) => {
    if (readOnly) return;
    const confirmed = await modal.confirm({
      title: `¿Eliminar ${NETWORK_META[item.network].label}?`,
      message: `Se eliminará el enlace ${item.url} permanentemente de la base de datos.`,
      confirmText: "Eliminar",
      cancelText: "Cancelar",
      danger: true,
    });
    if (!confirmed) return;

    try {
      await api.deleteSocialLink(item.id);
      setSocial(social.filter((s) => s.id !== item.id));
    } catch (error) {
      await modal.error({
        title: "No se pudo eliminar",
        message: error instanceof Error ? error.message : "Intenta nuevamente.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Presencia y disponibilidad"
        title="Horario y redes sociales"
        description="Configura tus horarios de atención, feriados y los canales sociales visibles en tu sitio público."
        actions={
          !readOnly ? (
            <>
              <button
                type="button"
                onClick={() => void reloadAll()}
                disabled={refreshing || savingSchedule}
                className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-3.5 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-45"
                title="Recargar desde el servidor"
              >
                <RefreshCw className={`size-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
                Actualizar
              </button>
              {tab === "Horario" ? (
                <>
                  <button
                    type="button"
                    onClick={discardSchedule}
                    disabled={savingSchedule || !hasScheduleChanges}
                    className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-4 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-45"
                  >
                    <RotateCcw className="size-4" />
                    Descartar
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveSchedule()}
                    disabled={savingSchedule || !hasScheduleChanges}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-45"
                  >
                    {savingSchedule ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Save className="size-4" />
                    )}
                    {savingSchedule ? "Guardando..." : "Guardar cambios"}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={openCreateSocial}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95"
                >
                  <Plus className="size-4" />
                  Nueva red social
                </button>
              )}
            </>
          ) : (
            <span className="rounded-xl border border-border bg-muted/60 px-3.5 py-2 text-xs font-medium text-muted-foreground">
              Modo solo lectura
            </span>
          )
        }
      />

      {/* Métricas resumen */}
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Días activos"
          value={`${activeDaysCount} / 7`}
          hint={draftSchedule.timezone.replace("_", " ")}
          Icon={Clock}
          accent="primary"
          onClick={() => setTab("Horario")}
        />
        <MetricCard
          label="Feriados y excepciones"
          value={draftSchedule.exceptions.length}
          hint="Fechas especiales configuradas"
          Icon={CalendarOff}
          accent="magenta"
          onClick={() => setTab("Horario")}
        />
        <MetricCard
          label="Redes visibles"
          value={`${visibleSocialCount} / ${social.length}`}
          hint="Enlaces activos en el sitio"
          Icon={Share2}
          accent="success"
          onClick={() => setTab("Redes")}
        />
      </div>

      {/* Banner de cambios sin guardar (Horario) */}
      {tab === "Horario" && (hasScheduleChanges || saveBanner) && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium ${
            saveBanner?.startsWith("No se pudo")
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : hasScheduleChanges
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-success/30 bg-success/10 text-success"
          }`}
        >
          <span>
            {hasScheduleChanges
              ? "Tienes cambios sin guardar en el horario. Pulsa «Guardar cambios» para publicarlos."
              : saveBanner}
          </span>
          {hasScheduleChanges && !readOnly && (
            <button
              type="button"
              onClick={() => void saveSchedule()}
              disabled={savingSchedule}
              className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
            >
              Guardar ahora
            </button>
          )}
        </div>
      )}

      {/* Navegación por pestañas (mismo estilo que Mi Empresa) */}
      <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-border/80 bg-card/60 p-1.5 backdrop-blur-md">
        {(
          [
            { id: "Horario" as const, label: "Horario de atención", Icon: Clock, badge: activeDaysCount },
            { id: "Redes" as const, label: "Redes sociales", Icon: Share2, badge: social.length },
          ]
        ).map(({ id, label, Icon, badge }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-gradient-brand text-primary-foreground shadow-glow"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              }`}
            >
              <Icon className="size-4" />
              <span>{label}</span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[0.68rem] font-semibold ${
                  active ? "bg-black/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Contenido: Horario */}
      {tab === "Horario" && (
        <div className="grid gap-6 xl:grid-cols-[1.45fr_1fr]">
          {/* Tarjeta principal de días */}
          <section className="overflow-hidden rounded-2xl border border-border/80 bg-card/70 shadow-card backdrop-blur-md">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 px-6 py-5">
              <div className="flex items-start gap-3.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                  <Clock className="size-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold">Jornada semanal</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Activa los días laborables y define uno o varios bloques de atención.
                  </p>
                </div>
              </div>

              {!readOnly && (
                <button
                  type="button"
                  onClick={copyMondayToWeekdays}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20"
                  title="Aplicar el horario del lunes de lunes a viernes"
                >
                  <Copy className="size-3.5" />
                  Copiar lunes a L–V
                </button>
              )}
            </div>

            <div className="space-y-3 p-5 sm:p-6">
              {DAY_ORDER.map((dayNumber) => {
                const day = draftSchedule.days.find((d) => d.day === dayNumber) ?? {
                  day: dayNumber,
                  enabled: false,
                  slots: [],
                };
                const meta = DAY_LABELS[dayNumber]!;
                return (
                  <div
                    key={dayNumber}
                    className={`rounded-2xl border p-4 transition ${
                      day.enabled
                        ? "border-border/80 bg-background/45"
                        : "border-border/50 bg-muted/20 opacity-80"
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-center gap-3 sm:w-44">
                        <ToggleSwitch
                          checked={day.enabled}
                          disabled={readOnly}
                          onChange={() => toggleDayEnabled(dayNumber)}
                          label={`Activar ${meta.full}`}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold leading-tight text-foreground">
                            {meta.full}
                          </p>
                          <p className="mt-0.5 text-[0.68rem] uppercase tracking-[0.14em] text-muted-foreground">
                            {day.enabled
                              ? `${day.slots.length} ${day.slots.length === 1 ? "bloque" : "bloques"}`
                              : "Cerrado"}
                          </p>
                        </div>
                      </div>

                      <div className="flex-1 space-y-2">
                        {!day.enabled ? (
                          <div className="flex items-center justify-end sm:pt-1">
                            <span className="rounded-full border border-border/70 bg-background/60 px-3 py-1 text-xs text-muted-foreground">
                              Sin atención
                            </span>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center gap-2">
                              {day.slots.map((slot, idx) => (
                                <div
                                  key={idx}
                                  className="inline-flex items-center gap-1.5 rounded-xl border border-border/80 bg-card/85 px-2.5 py-1.5"
                                >
                                  <input
                                    type="time"
                                    value={slot.open}
                                    disabled={readOnly}
                                    onChange={(e) =>
                                      updateSlot(dayNumber, idx, "open", e.target.value)
                                    }
                                    className="bg-transparent text-xs font-semibold text-foreground outline-none"
                                  />
                                  <span className="text-xs text-muted-foreground">–</span>
                                  <input
                                    type="time"
                                    value={slot.close}
                                    disabled={readOnly}
                                    onChange={(e) =>
                                      updateSlot(dayNumber, idx, "close", e.target.value)
                                    }
                                    className="bg-transparent text-xs font-semibold text-foreground outline-none"
                                  />
                                  {!readOnly && (
                                    <button
                                      type="button"
                                      onClick={() => removeSlot(dayNumber, idx)}
                                      className="ml-0.5 grid size-6 place-items-center rounded-lg text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
                                      title="Quitar bloque"
                                    >
                                      <X className="size-3.5" />
                                    </button>
                                  )}
                                </div>
                              ))}
                              {!readOnly && (
                                <button
                                  type="button"
                                  onClick={() => addSlot(dayNumber)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-dashed border-border/90 px-3 py-2 text-xs font-medium text-muted-foreground transition hover:border-primary/50 hover:bg-primary/5 hover:text-primary"
                                >
                                  <Plus className="size-3.5" /> Bloque
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Columna lateral: Zona horaria + Excepciones */}
          <div className="space-y-6">
            <section className="overflow-hidden rounded-2xl border border-border/80 bg-card/70 shadow-card backdrop-blur-md">
              <div className="flex items-start gap-3.5 border-b border-border/70 px-6 py-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                  <Globe className="size-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold">Zona horaria</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Se usa para calcular el indicador «Abierto ahora» en tu web.
                  </p>
                </div>
              </div>
              <div className="space-y-3 p-6">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                    Identificador IANA
                  </span>
                  <input
                    type="text"
                    list="timezone-presets"
                    value={draftSchedule.timezone}
                    disabled={readOnly}
                    onChange={(e) => {
                      setSaveBanner(null);
                      setDraftSchedule((prev) => ({ ...prev, timezone: e.target.value }));
                    }}
                    placeholder="America/Costa_Rica"
                    className={adminInputClass}
                  />
                  <datalist id="timezone-presets">
                    {TIMEZONE_PRESETS.map((tz) => (
                      <option key={tz} value={tz} />
                    ))}
                  </datalist>
                </label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {TIMEZONE_PRESETS.slice(0, 4).map((tz) => (
                    <button
                      key={tz}
                      type="button"
                      disabled={readOnly}
                      onClick={() => {
                        setSaveBanner(null);
                        setDraftSchedule((prev) => ({ ...prev, timezone: tz }));
                      }}
                      className={`rounded-lg border px-2.5 py-1 text-[0.7rem] font-medium transition ${
                        draftSchedule.timezone === tz
                          ? "border-primary/40 bg-primary/15 text-primary"
                          : "border-border/70 bg-background/50 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tz.split("/")[1]?.replace("_", " ")}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-border/80 bg-card/70 shadow-card backdrop-blur-md">
              <div className="flex items-start gap-3.5 border-b border-border/70 px-6 py-5">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-magenta/25 bg-magenta/10 text-magenta">
                  <CalendarOff className="size-5" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold">Feriados y excepciones</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Fechas específicas en las que el estudio permanecerá cerrado.
                  </p>
                </div>
              </div>

              <div className="space-y-4 p-6">
                {!readOnly && (
                  <div className="space-y-2.5 rounded-2xl border border-border/70 bg-background/45 p-3.5">
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        type="date"
                        value={newException.date}
                        onChange={(e) =>
                          setNewException((prev) => ({ ...prev, date: e.target.value }))
                        }
                        className={adminInputClass}
                      />
                      <input
                        type="text"
                        value={newException.label}
                        onChange={(e) =>
                          setNewException((prev) => ({ ...prev, label: e.target.value }))
                        }
                        placeholder="Ej. Navidad"
                        className={adminInputClass}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={addException}
                      disabled={!newException.date || !newException.label.trim()}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-4 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20 disabled:opacity-45"
                    >
                      <Plus className="size-3.5" /> Agregar fecha especial
                    </button>
                  </div>
                )}

                {draftSchedule.exceptions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                    No hay feriados registrados todavía.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {draftSchedule.exceptions.map((item, idx) => (
                      <li
                        key={`${item.date}-${idx}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/45 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {item.label}
                          </p>
                          <p className="mt-0.5 font-mono text-[0.72rem] text-muted-foreground">
                            {item.date} · {item.closed ? "Cerrado" : "Especial"}
                          </p>
                        </div>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() => removeException(idx)}
                            className="grid size-8 shrink-0 place-items-center rounded-lg border border-border/70 text-muted-foreground transition hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                            title="Eliminar excepción"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Contenido: Redes Sociales */}
      {tab === "Redes" && (
        <section className="overflow-hidden rounded-2xl border border-border/80 bg-card/70 shadow-card backdrop-blur-md">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 px-6 py-5">
            <div className="flex items-start gap-3.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                <Share2 className="size-5" />
              </span>
              <div>
                <h2 className="font-display text-lg font-bold">Canales y perfiles sociales</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Controla qué redes aparecen en el pie de página y la sección de horario.
                </p>
              </div>
            </div>

            {!readOnly && (
              <button
                type="button"
                onClick={openCreateSocial}
                className="inline-flex items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20"
              >
                <Plus className="size-4" /> Agregar enlace
              </button>
            )}
          </div>

          <div className="p-6">
            {social.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border p-12 text-center">
                <Sparkles className="mx-auto mb-3 size-6 text-muted-foreground/60" />
                <p className="text-sm font-medium text-foreground">
                  Aún no hay redes sociales configuradas
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Agrega tus perfiles para que tus visitantes puedan conectar contigo.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {social.map((item) => {
                  const meta = NETWORK_META[item.network];
                  return (
                    <article
                      key={item.id}
                      className={`group flex flex-col justify-between gap-4 rounded-2xl border p-4 transition duration-200 hover:border-primary/35 hover:bg-background/60 ${
                        item.visible
                          ? "border-border/80 bg-background/45"
                          : "border-border/50 bg-muted/20 opacity-75"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`grid size-11 shrink-0 place-items-center rounded-2xl border font-display text-sm font-bold uppercase ${meta.badgeClass}`}
                          >
                            {meta.abbr}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <h3 className="truncate font-display text-sm font-bold text-foreground">
                                {meta.label}
                              </h3>
                              <span className="rounded-md border border-border/70 bg-card/80 px-1.5 py-0.5 font-mono text-[0.65rem] text-muted-foreground">
                                #{item.sortOrder ?? 0}
                              </span>
                            </div>
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-flex max-w-full items-center gap-1 truncate text-xs text-muted-foreground transition hover:text-primary"
                            >
                              <Link2 className="size-3 shrink-0" />
                              <span className="truncate">{item.url}</span>
                            </a>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[0.68rem] font-semibold ${
                            item.visible
                              ? "border-success/25 bg-success/10 text-success"
                              : "border-border bg-muted text-muted-foreground"
                          }`}
                        >
                          {item.visible ? "Visible" : "Oculta"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-border/60 pt-3">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-primary"
                        >
                          <ExternalLink className="size-3.5" /> Abrir enlace
                        </a>

                        {!readOnly && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void toggleSocialVisible(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-border/70 bg-card/70 px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                              title={item.visible ? "Ocultar en el sitio" : "Mostrar en el sitio"}
                            >
                              {item.visible ? (
                                <>
                                  <EyeOff className="size-3.5" /> Ocultar
                                </>
                              ) : (
                                <>
                                  <Eye className="size-3.5" /> Mostrar
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditSocial(item)}
                              className="grid size-8 place-items-center rounded-lg border border-border/70 bg-card/70 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                              title="Editar enlace"
                            >
                              <Edit3 className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void removeSocial(item)}
                              className="grid size-8 place-items-center rounded-lg border border-border/70 bg-card/70 text-muted-foreground transition hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
                              title="Eliminar enlace"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Modal crear / editar red social */}
      {socialModalOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-background/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="social-modal-title"
        >
          <div className="w-full max-w-md overflow-hidden rounded-3xl border border-border/80 bg-card shadow-card">
            <div className="flex items-center justify-between border-b border-border/70 px-6 py-4">
              <div className="flex items-center gap-3">
                <span
                  className={`grid size-9 place-items-center rounded-xl border font-display text-xs font-bold uppercase ${
                    NETWORK_META[socialForm.network].badgeClass
                  }`}
                >
                  {NETWORK_META[socialForm.network].abbr}
                </span>
                <div>
                  <h2 id="social-modal-title" className="font-display text-base font-bold">
                    {editingSocial ? "Editar red social" : "Nueva red social"}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Configura el enlace y su orden de aparición.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeSocialModal}
                className="grid size-8 place-items-center rounded-xl border border-border/70 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                aria-label="Cerrar"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={(e) => void submitSocial(e)} className="space-y-4 p-6">
              <div>
                <span className="mb-2 block text-xs font-semibold text-muted-foreground">
                  Plataforma
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {NETWORK_LIST.map((net) => {
                    const meta = NETWORK_META[net];
                    const selected = socialForm.network === net;
                    return (
                      <button
                        key={net}
                        type="button"
                        onClick={() => setSocialForm((prev) => ({ ...prev, network: net }))}
                        className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                          selected
                            ? "border-primary bg-primary/15 text-foreground shadow-sm"
                            : "border-border/70 bg-background/50 text-muted-foreground hover:border-border hover:text-foreground"
                        }`}
                      >
                        <span
                          className={`grid size-6 shrink-0 place-items-center rounded-lg border text-[0.65rem] uppercase ${meta.badgeClass}`}
                        >
                          {meta.abbr}
                        </span>
                        <span className="truncate">{meta.label.split(" ")[0]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  URL del perfil
                </span>
                <input
                  type="url"
                  required
                  value={socialForm.url}
                  onChange={(e) => setSocialForm((prev) => ({ ...prev, url: e.target.value }))}
                  placeholder={NETWORK_META[socialForm.network].placeholder}
                  className={adminInputClass}
                />
              </label>

              <div className="flex items-center justify-between gap-4 rounded-2xl border border-border/70 bg-background/45 px-4 py-3">
                <label className="flex items-center gap-3">
                  <span className="text-xs font-semibold text-muted-foreground">Orden</span>
                  <input
                    type="number"
                    min={0}
                    value={socialForm.sortOrder}
                    onChange={(e) =>
                      setSocialForm((prev) => ({
                        ...prev,
                        sortOrder: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="w-20 rounded-xl border border-border/80 bg-card px-3 py-1.5 text-sm font-semibold text-foreground outline-none focus:border-primary"
                  />
                </label>

                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold text-muted-foreground">Visible</span>
                  <ToggleSwitch
                    checked={socialForm.visible}
                    onChange={() =>
                      setSocialForm((prev) => ({ ...prev, visible: !prev.visible }))
                    }
                    label="Mostrar en el sitio"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeSocialModal}
                  disabled={savingSocial}
                  className="rounded-xl border border-border/80 px-4 py-2.5 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingSocial}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-50"
                >
                  {savingSocial ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : editingSocial ? (
                    <Save className="size-4" />
                  ) : (
                    <Plus className="size-4" />
                  )}
                  {editingSocial ? "Guardar cambios" : "Agregar red"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
