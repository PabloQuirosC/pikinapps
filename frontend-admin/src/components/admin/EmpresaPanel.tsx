import {
  Award,
  Briefcase,
  Building2,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  Layers,
  Loader2,
  PhoneCall,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useModal } from "@/components/modal/ModalProvider";
import { api } from "@/lib/api";
import { useSite } from "@/store/site";
import type { Experience, ExperienceKind, Skill } from "@/types";
import { AdminPageHeader, adminInputClass, adminTextareaClass } from "./shared";

type TabId = "Identidad" | "Portada" | "Dirección" | "Contacto" | "Experiencia" | "Habilidades";

const fieldMeta: Record<
  | "ownerName"
  | "companyName"
  | "role"
  | "heroTitle"
  | "heroSubtitle"
  | "mission"
  | "vision"
  | "email"
  | "whatsapp"
  | "location",
  { label: string; placeholder: string; long?: boolean }
> = {
  ownerName: { label: "Tu nombre", placeholder: "Ej. Pablo Quirós Cortes" },
  companyName: { label: "Nombre de la empresa", placeholder: "Ej. PikinApps" },
  role: { label: "Puesto o especialidad", placeholder: "Ej. Fundador & Full-Stack Developer" },
  heroTitle: { label: "Titular principal", placeholder: "Tu propuesta de valor principal" },
  heroSubtitle: {
    label: "Subtítulo",
    placeholder: "Breve descripción debajo del titular principal",
    long: true,
  },
  mission: { label: "Misión", placeholder: "¿Qué problema resuelves y para quién?", long: true },
  vision: { label: "Visión", placeholder: "¿Hacia dónde proyectas tu estudio?", long: true },
  email: { label: "Correo de contacto", placeholder: "hola@tudominio.com" },
  whatsapp: { label: "WhatsApp", placeholder: "+506 8888 8888" },
  location: { label: "Ubicación", placeholder: "San José, Costa Rica" },
};

const sections: {
  id: TabId;
  title: string;
  description: string;
  Icon: LucideIcon;
  keys: readonly (keyof typeof fieldMeta)[];
}[] = [
  {
    id: "Identidad",
    title: "La marca detrás del trabajo",
    description: "Define cómo se presenta tu negocio y quién lidera la experiencia.",
    Icon: Building2,
    keys: ["ownerName", "companyName", "role"],
  },
  {
    id: "Portada",
    title: "La primera impresión",
    description: "Textos principales que ven tus visitantes apenas abren tu portafolio.",
    Icon: Sparkles,
    keys: ["heroTitle", "heroSubtitle"],
  },
  {
    id: "Dirección",
    title: "Misión y visión",
    description: "Comparte los principios que orientan cada proyecto de tu estudio.",
    Icon: Compass,
    keys: ["mission", "vision"],
  },
  {
    id: "Contacto",
    title: "Canales de contacto",
    description: "Datos públicos mostrados en el pie de página y la sección de contacto.",
    Icon: PhoneCall,
    keys: ["email", "whatsapp", "location"],
  },
  {
    id: "Experiencia",
    title: "Recorrido profesional",
    description: "Administra empleos, formación académica y certificaciones visibles.",
    Icon: Briefcase,
    keys: [],
  },
  {
    id: "Habilidades",
    title: "Stack y habilidades",
    description: "Tecnologías, herramientas y nivel de dominio mostrados en tu perfil.",
    Icon: Layers,
    keys: [],
  },
];

const experienceTabs: { kind: ExperienceKind; label: string; Icon: LucideIcon }[] = [
  { kind: "work", label: "Laboral", Icon: Briefcase },
  { kind: "certification", label: "Certificaciones", Icon: Award },
  { kind: "education", label: "Educación", Icon: GraduationCap },
];

export function EmpresaPanel({ readOnly }: { readOnly: boolean }) {
  const {
    company,
    experience,
    skills,
    loadCompany,
    updateCompany,
    updateExperience,
    updateSkills,
  } = useSite();
  const modal = useModal();
  const [draft, setDraft] = useState(company);
  const [activeTab, setActiveTab] = useState<TabId>("Identidad");
  const [experienceDraft, setExperienceDraft] = useState<Experience[]>(experience);
  const [skillsDraft, setSkillsDraft] = useState<Skill[]>(skills);
  const [activeExperienceKind, setActiveExperienceKind] = useState<ExperienceKind>("work");
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(company);
  const experienceDirty = JSON.stringify(experienceDraft) !== JSON.stringify(experience);
  const skillsDirty = JSON.stringify(skillsDraft) !== JSON.stringify(skills);
  const hasChanges = dirty || experienceDirty || skillsDirty;

  const refreshFromServer = async () => {
    setRefreshing(true);
    try {
      await loadCompany();
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void refreshFromServer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setDraft(company);
  }, [company]);

  useEffect(() => {
    setExperienceDraft(experience);
  }, [experience]);

  useEffect(() => {
    setSkillsDraft(skills);
  }, [skills]);

  const discardAll = () => {
    setDraft(company);
    setExperienceDraft(experience);
    setSkillsDraft(skills);
    setSaveMessage(null);
  };

  const save = async () => {
    if (saving) return;
    setSaveMessage(null);

    if (!draft.companyName.trim() || !draft.ownerName.trim()) {
      setActiveTab("Identidad");
      await modal.error({
        title: "Faltan datos obligatorios",
        message: "Tu nombre y el nombre de la empresa no pueden quedar vacíos.",
      });
      return;
    }

    if (!draft.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      setActiveTab("Contacto");
      await modal.error({
        title: "Correo inválido",
        message: "Ingresa un correo de contacto válido en la pestaña Contacto.",
      });
      return;
    }

    const emptyExp = experienceDraft.find((item) => !item.title.trim());
    if (emptyExp) {
      setActiveTab("Experiencia");
      setActiveExperienceKind(emptyExp.kind);
      await modal.error({
        title: "Experiencia incompleta",
        message: "Todos los registros de experiencia deben tener un título o cargo.",
      });
      return;
    }

    const emptySkill = skillsDraft.find((item) => !item.name.trim());
    if (emptySkill) {
      setActiveTab("Habilidades");
      await modal.error({
        title: "Habilidad incompleta",
        message: "Todas las habilidades deben tener un nombre.",
      });
      return;
    }

    const cleanRotating = draft.heroRotating.map((s) => s.trim()).filter(Boolean);

    setSaving(true);
    try {
      const saved = await api.updateCompany({
        owner_name: draft.ownerName.trim(),
        company_name: draft.companyName.trim(),
        role: draft.role.trim(),
        hero_title: draft.heroTitle.trim(),
        hero_rotating: cleanRotating,
        hero_subtitle: draft.heroSubtitle.trim(),
        mission: draft.mission.trim(),
        vision: draft.vision.trim(),
        email: draft.email.trim(),
        whatsapp: draft.whatsapp.trim(),
        location: draft.location.trim(),
        experience: experienceDraft.map(({ id: _id, ...item }) => ({
          kind: item.kind,
          title: item.title.trim(),
          org: item.org.trim(),
          start: item.start.trim(),
          end: item.end.trim(),
          description: item.description.trim(),
          visible: item.visible,
        })),
        skills: skillsDraft.map(({ id: _id, ...item }) => ({
          name: item.name.trim(),
          level: Math.min(100, Math.max(0, Number(item.level) || 0)),
          visible: item.visible,
        })),
      });

      const nextCompany = {
        ownerName: saved.owner_name,
        companyName: saved.company_name,
        role: saved.role,
        heroTitle: saved.hero_title,
        heroRotating: saved.hero_rotating,
        heroSubtitle: saved.hero_subtitle,
        mission: saved.mission,
        vision: saved.vision,
        email: saved.email,
        whatsapp: saved.whatsapp,
        location: saved.location,
      };
      const nextExperience = (saved.experience ?? []).map((item) => ({
        id: String(item.id),
        kind: item.kind,
        title: item.title,
        org: item.org,
        start: item.start,
        end: item.end,
        description: item.description,
        visible: item.visible,
      }));
      const nextSkills = (saved.skills ?? []).map((item) => ({
        id: String(item.id),
        name: item.name,
        level: item.level,
        visible: item.visible,
      }));

      updateCompany(nextCompany);
      updateExperience(nextExperience);
      updateSkills(nextSkills);
      setDraft(nextCompany);
      setExperienceDraft(nextExperience);
      setSkillsDraft(nextSkills);
      setSaveMessage("Cambios guardados y sincronizados correctamente.");
      setSaving(false);
      await modal.success({
        title: "Cambios guardados",
        message: "La información se actualizó en la base de datos y ya está sincronizada.",
      });
    } catch (error) {
      setSaving(false);
      const message =
        error instanceof Error ? error.message : "La API no pudo guardar los cambios.";
      setSaveMessage(`No se pudo guardar: ${message}`);
      await modal.error({
        title: "No se pudo guardar",
        message,
      });
    } finally {
      setSaving(false);
    }
  };

  const currentSection = sections.find((s) => s.id === activeTab) ?? sections[0]!;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Contenido del portafolio"
        title="Mi empresa"
        description="Edita tu identidad, portada, canales de contacto, experiencia y habilidades en un solo lugar."
        actions={
          !readOnly ? (
            <>
              <button
                type="button"
                onClick={() => void refreshFromServer()}
                disabled={saving || refreshing}
                className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-3.5 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-45"
                title="Recargar desde el servidor"
              >
                <RefreshCw className={`size-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
                Actualizar
              </button>
              <button
                type="button"
                onClick={discardAll}
                disabled={saving || !hasChanges}
                className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-4 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-45"
              >
                <RotateCcw className="size-4" />
                Descartar
              </button>
              <button
                type="button"
                onClick={() => void save()}
                disabled={saving || !hasChanges}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-45"
              >
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                {saving ? "Guardando..." : "Guardar cambios"}
              </button>
            </>
          ) : (
            <span className="rounded-xl border border-border bg-muted/60 px-3.5 py-2 text-xs font-medium text-muted-foreground">
              Modo solo lectura
            </span>
          )
        }
      />

      {/* Aviso de cambios pendientes o estado */}
      {(hasChanges || saveMessage) && (
        <div
          role="status"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium ${
            saveMessage?.startsWith("No se pudo")
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : hasChanges
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-success/30 bg-success/10 text-success"
          }`}
        >
          <span>
            {hasChanges
              ? "Tienes cambios sin guardar. Recuerda pulsar «Guardar cambios» para publicarlos."
              : saveMessage}
          </span>
          {hasChanges && !readOnly && (
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving}
              className="rounded-lg bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
            >
              Guardar ahora
            </button>
          )}
        </div>
      )}

      {/* Navegación por pestañas */}
      <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-border/80 bg-card/60 p-1.5 backdrop-blur-md">
        {sections.map(({ id, Icon }) => {
          const active = activeTab === id;
          const badge =
            id === "Experiencia"
              ? experienceDraft.length
              : id === "Habilidades"
                ? skillsDraft.length
                : null;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-gradient-brand text-primary-foreground shadow-glow"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              }`}
            >
              <Icon className="size-4" />
              <span>{id}</span>
              {badge !== null && (
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[0.68rem] font-semibold ${
                    active ? "bg-black/20 text-primary-foreground" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Contenido de la pestaña activa */}
      <section className="overflow-hidden rounded-2xl border border-border/80 bg-card/70 shadow-card backdrop-blur-md">
        <div className="flex items-start justify-between gap-4 border-b border-border/70 px-6 py-5">
          <div className="flex items-start gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
              <currentSection.Icon className="size-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold">{currentSection.title}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{currentSection.description}</p>
            </div>
          </div>

          {activeTab === "Habilidades" && !readOnly && (
            <button
              type="button"
              onClick={() =>
                setSkillsDraft([
                  ...skillsDraft,
                  { id: `new-${Date.now()}`, name: "", level: 70, visible: true },
                ])
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20"
            >
              <Plus className="size-4" /> Agregar habilidad
            </button>
          )}

          {activeTab === "Experiencia" && !readOnly && (
            <button
              type="button"
              onClick={() =>
                setExperienceDraft([
                  ...experienceDraft,
                  {
                    id: `new-${Date.now()}`,
                    kind: activeExperienceKind,
                    title: "",
                    org: "",
                    start: "",
                    end: "",
                    description: "",
                    visible: true,
                  },
                ])
              }
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-primary/35 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary transition hover:bg-primary/20"
            >
              <Plus className="size-4" /> Agregar registro
            </button>
          )}
        </div>

        <div className="p-6">
          {activeTab === "Habilidades" ? (
            <div className="space-y-4">
              {skillsDraft.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                  No hay habilidades registradas todavía. Usa el botón «Agregar habilidad».
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {skillsDraft.map((skill, index) => (
                    <div
                      key={skill.id}
                      className="rounded-2xl border border-border/80 bg-background/40 p-5 transition hover:border-border"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <label className="min-w-0 flex-1">
                          <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                            Tecnología o competencia
                          </span>
                          <input
                            disabled={readOnly}
                            value={skill.name}
                            onChange={(e) =>
                              setSkillsDraft(
                                skillsDraft.map((current, currentIndex) =>
                                  currentIndex === index
                                    ? { ...current, name: e.target.value }
                                    : current,
                                ),
                              )
                            }
                            className={adminInputClass}
                            placeholder="Ej. React / TypeScript"
                          />
                        </label>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setSkillsDraft(
                                skillsDraft.filter((_, currentIndex) => currentIndex !== index),
                              )
                            }
                            aria-label="Eliminar habilidad"
                            className="mt-6 grid size-9 shrink-0 place-items-center rounded-xl border border-destructive/30 text-destructive transition hover:bg-destructive/10"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        )}
                      </div>

                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-muted-foreground">Nivel de dominio</span>
                          <span className="rounded-md bg-primary/15 px-2 py-0.5 font-display font-bold text-primary">
                            {skill.level}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          disabled={readOnly}
                          value={skill.level}
                          onChange={(e) =>
                            setSkillsDraft(
                              skillsDraft.map((current, currentIndex) =>
                                currentIndex === index
                                  ? { ...current, level: Number(e.target.value) }
                                  : current,
                              ),
                            )
                          }
                          className="mt-2 w-full accent-[var(--color-primary)]"
                        />
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-gradient-brand transition-all"
                            style={{ width: `${skill.level}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3.5">
                        <span className="text-xs text-muted-foreground">
                          {skill.visible ? "Visible en el portafolio" : "Oculta en el portafolio"}
                        </span>
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() =>
                            setSkillsDraft(
                              skillsDraft.map((current, currentIndex) =>
                                currentIndex === index
                                  ? { ...current, visible: !current.visible }
                                  : current,
                              ),
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                            skill.visible
                              ? "border-success/30 bg-success/10 text-success"
                              : "border-border bg-muted/60 text-muted-foreground"
                          }`}
                        >
                          {skill.visible ? (
                            <>
                              <Eye className="size-3.5" /> Visible
                            </>
                          ) : (
                            <>
                              <EyeOff className="size-3.5" /> Oculta
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : activeTab === "Experiencia" ? (
            <div className="space-y-5">
              {/* Sub-tabs de categoría */}
              <div
                role="tablist"
                aria-label="Categorías del recorrido profesional"
                className="inline-flex flex-wrap gap-1.5 rounded-xl border border-border/70 bg-background/40 p-1"
              >
                {experienceTabs.map(({ kind, label, Icon }) => {
                  const active = activeExperienceKind === kind;
                  const count = experienceDraft.filter((item) => item.kind === kind).length;
                  return (
                    <button
                      key={kind}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveExperienceKind(kind)}
                      className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                        active
                          ? "bg-primary/15 text-primary ring-1 ring-primary/30"
                          : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                      }`}
                    >
                      <Icon className="size-3.5" />
                      <span>{label}</span>
                      <span className="rounded bg-muted/80 px-1.5 py-0.5 text-[0.65rem]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {experienceDraft
                .map((item, index) => ({ item, index }))
                .filter(({ item }) => item.kind === activeExperienceKind)
                .map(({ item, index }, displayIdx) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-border/80 bg-background/40 p-5"
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Registro #{displayIdx + 1} · {item.title || "Sin título"}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() =>
                            setExperienceDraft(
                              experienceDraft.map((current, currentIndex) =>
                                currentIndex === index
                                  ? { ...current, visible: !current.visible }
                                  : current,
                              ),
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
                            item.visible
                              ? "border-success/30 bg-success/10 text-success"
                              : "border-border bg-muted/60 text-muted-foreground"
                          }`}
                        >
                          {item.visible ? (
                            <>
                              <Eye className="size-3.5" /> Visible
                            </>
                          ) : (
                            <>
                              <EyeOff className="size-3.5" /> Oculto
                            </>
                          )}
                        </button>
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setExperienceDraft(
                                experienceDraft.filter((_, currentIndex) => currentIndex !== index),
                              )
                            }
                            aria-label="Eliminar experiencia"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/30 px-2.5 py-1 text-xs font-medium text-destructive transition hover:bg-destructive/10"
                          >
                            <Trash2 className="size-3.5" /> Eliminar
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                          Categoría
                        </span>
                        <select
                          disabled={readOnly}
                          value={item.kind}
                          onChange={(e) =>
                            setExperienceDraft(
                              experienceDraft.map((current, currentIndex) =>
                                currentIndex === index
                                  ? { ...current, kind: e.target.value as Experience["kind"] }
                                  : current,
                              ),
                            )
                          }
                          className={`${adminInputClass} admin-select`}
                        >
                          <option value="work">Laboral</option>
                          <option value="education">Educación</option>
                          <option value="certification">Certificación</option>
                        </select>
                      </label>

                      {(
                        [
                          ["title", "Título o cargo", "Ej. Senior Frontend Engineer"],
                          ["org", "Empresa o institución", "Ej. PikinApps Studio"],
                          ["start", "Fecha de inicio", "Ej. 2023"],
                          ["end", "Fecha de fin", "Ej. Actualidad"],
                        ] as const
                      ).map(([key, label, placeholder]) => (
                        <label key={key} className="block">
                          <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                            {label}
                          </span>
                          <input
                            disabled={readOnly}
                            placeholder={placeholder}
                            value={item[key]}
                            onChange={(e) =>
                              setExperienceDraft(
                                experienceDraft.map((current, currentIndex) =>
                                  currentIndex === index
                                    ? { ...current, [key]: e.target.value }
                                    : current,
                                ),
                              )
                            }
                            className={adminInputClass}
                          />
                        </label>
                      ))}

                      <label className="block sm:col-span-2">
                        <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                          Descripción
                        </span>
                        <textarea
                          rows={3}
                          disabled={readOnly}
                          placeholder="Resumen de logros, responsabilidades o conocimientos clave..."
                          value={item.description}
                          onChange={(e) =>
                            setExperienceDraft(
                              experienceDraft.map((current, currentIndex) =>
                                currentIndex === index
                                  ? { ...current, description: e.target.value }
                                  : current,
                              ),
                            )
                          }
                          className={adminTextareaClass}
                        />
                      </label>
                    </div>
                  </div>
                ))}

              {experienceDraft.filter((item) => item.kind === activeExperienceKind).length === 0 && (
                <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                  No hay registros en esta categoría. Pulsa «Agregar registro» para crear el primero.
                </div>
              )}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2">
              {currentSection.keys.map((key) => {
                const meta = fieldMeta[key];
                return (
                  <label key={key} className={meta.long ? "block sm:col-span-2" : "block"}>
                    <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                      {meta.label}
                    </span>
                    {meta.long ? (
                      <textarea
                        rows={4}
                        disabled={readOnly}
                        placeholder={meta.placeholder}
                        value={draft[key] as string}
                        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                        className={adminTextareaClass}
                      />
                    ) : (
                      <input
                        disabled={readOnly}
                        placeholder={meta.placeholder}
                        value={draft[key] as string}
                        onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                        className={adminInputClass}
                      />
                    )}
                  </label>
                );
              })}

              {activeTab === "Portada" && (
                <div className="sm:col-span-2">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="block text-xs font-semibold text-muted-foreground">
                      Frases rotativas del titular
                    </span>
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, heroRotating: [...draft.heroRotating, ""] })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-primary/35 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary transition hover:bg-primary/20"
                      >
                        <Plus className="size-3.5" /> Agregar frase
                      </button>
                    )}
                  </div>
                  <div className="space-y-2.5">
                    {draft.heroRotating.map((phrase, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          disabled={readOnly}
                          value={phrase}
                          placeholder="Ej. venden más."
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              heroRotating: draft.heroRotating.map((current, i) =>
                                i === idx ? e.target.value : current,
                              ),
                            })
                          }
                          className={adminInputClass}
                        />
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                heroRotating: draft.heroRotating.filter((_, i) => i !== idx),
                              })
                            }
                            aria-label="Eliminar frase"
                            className="grid size-10 shrink-0 place-items-center rounded-xl border border-destructive/30 text-destructive transition hover:bg-destructive/10"
                          >
                            <X className="size-4" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Overlay bloqueante mientras carga o guarda */}
      {(saving || refreshing) && (
        <div
          className="fixed inset-0 z-[220] grid place-items-center bg-background/75 backdrop-blur-md"
          role="status"
          aria-live="assertive"
          aria-label={saving ? "Guardando cambios en Mi empresa" : "Cargando datos de Mi empresa"}
        >
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card/95 px-8 py-7 shadow-card">
            <Loader2 className="size-8 animate-spin text-primary" />
            <div className="text-center">
              <p className="text-sm font-semibold text-foreground">
                {saving ? "Guardando cambios..." : "Cargando datos de la empresa..."}
              </p>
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
