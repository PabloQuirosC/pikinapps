import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  seedCompany,
  seedExperience,
  seedProjects,
  seedSchedule,
  seedSkills,
  seedSocial,
  seedTestimonials,
} from "@/data/seed";
import { api } from "@/lib/api";
import type {
  CompanyInfo,
  Experience,
  Message,
  MessageStatus,
  Project,
  Schedule,
  Skill,
  SocialLink,
  Testimonial,
  Theme,
} from "@/types";

interface SiteState {
  theme: Theme;
  company: CompanyInfo;
  social: SocialLink[];
  schedule: Schedule;
  experience: Experience[];
  skills: Skill[];
  projects: Project[];
  testimonials: Testimonial[];
  messages: Message[];
  toggleTheme: () => void;
  addMessage: (m: Omit<Message, "id" | "status" | "createdAt">) => void;
  setMessages: (messages: Message[]) => void;
  loadMessages: () => Promise<void>;
  setMessageStatus: (id: string, status: MessageStatus) => void;
  deleteMessage: (id: string) => void;
  updateCompany: (company: CompanyInfo) => void;
  loadCompany: () => Promise<void>;
  updateExperience: (experience: Experience[]) => void;
  updateSkills: (skills: Skill[]) => void;
  setProjects: (projects: Project[]) => void;
  loadProjects: (includeDrafts?: boolean) => Promise<void>;
  setSchedule: (schedule: Schedule) => void;
  loadSchedule: () => Promise<void>;
  setSocial: (social: SocialLink[]) => void;
  loadSocial: (includeHidden?: boolean) => Promise<void>;
}

/** Store global persistido en localStorage. skipHydration evita desajustes SSR; se rehidrata en el cliente. */
export const useSite = create<SiteState>()(
  persist(
    (set) => ({
      theme: "dark",
      company: seedCompany,
      social: seedSocial,
      schedule: seedSchedule,
      experience: seedExperience,
      skills: seedSkills,
      projects: seedProjects,
      testimonials: seedTestimonials,
      messages: [],
      toggleTheme: () => set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),
      updateCompany: (company) => set({ company }),
      updateExperience: (experience) => set({ experience }),
      updateSkills: (skills) => set({ skills }),
      setProjects: (projects) => set({ projects }),
      loadProjects: async (includeDrafts = true) => {
        const remote = await api.projects(includeDrafts);
        set({
          projects: remote.map((item) => ({
            id: String(item.id),
            title: item.title,
            client: item.client,
            url: item.url ?? undefined,
            repoUrl: item.repo_url ?? undefined,
            category: item.category,
            technologies: item.technologies ?? [],
            metrics: item.metrics ?? [],
            description: item.description,
            caseStudy: item.case_study,
            images: item.images ?? [],
            featured: item.featured,
            status: item.status,
            order: item.sort_order,
          })),
        });
      },
      setSchedule: (schedule) => set({ schedule }),
      loadSchedule: async () => {
        const remote = await api.schedule();
        set({
          schedule: {
            timezone: remote.timezone,
            days: remote.days,
            exceptions: remote.exceptions,
          },
        });
      },
      setSocial: (social) => set({ social }),
      loadSocial: async (includeHidden = true) => {
        const remote = await api.socialLinks(includeHidden);
        set({
          social: remote.map((item) => ({
            id: String(item.id),
            network: item.network,
            url: item.url,
            visible: item.visible,
            sortOrder: item.sort_order,
          })),
        });
      },
      loadCompany: async () => {
        try {
          const remote = await api.company();
          const currentExperience = useSite.getState().experience;
          const currentSkills = useSite.getState().skills;
          set({
            company: {
              ownerName: remote.owner_name,
              companyName: remote.company_name,
              role: remote.role,
              heroTitle: remote.hero_title,
              heroRotating: remote.hero_rotating,
              heroSubtitle: remote.hero_subtitle,
              mission: remote.mission,
              vision: remote.vision,
              email: remote.email,
              whatsapp: remote.whatsapp,
              location: remote.location,
            },
            experience: (remote.experience ?? currentExperience).map((item) => ({
              id: String(item.id),
              kind: item.kind,
              title: item.title,
              org: item.org,
              start: item.start,
              end: item.end,
              description: item.description,
              visible: item.visible,
            })),
            skills: (remote.skills ?? currentSkills).map((item) => ({
              id: String(item.id),
              name: item.name,
              level: item.level,
              visible: item.visible,
            })),
          });
        } catch (error) {
          console.error("No se pudo cargar la configuración de empresa.", error);
        }
      },
      addMessage: (m) =>
        set((s) => ({
          messages: [
            {
              ...m,
              id:
                typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
                  ? crypto.randomUUID()
                  : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
              status: "new",
              createdAt: new Date().toISOString(),
            },
            ...s.messages,
          ],
        })),
      setMessages: (messages) => set({ messages }),
      loadMessages: async () => {
        const remote = await api.messages();
        set({
          messages: remote.map((item) => ({
            id: String(item.id),
            name: item.name,
            email: item.email,
            phone: item.phone ?? undefined,
            subject: item.subject,
            message: item.message,
            projectType: item.project_type,
            budget: item.budget,
            status: item.status,
            createdAt: item.created_at,
          })),
        });
      },
      setMessageStatus: (id, status) =>
        set((s) => ({
          messages: s.messages.map((m) => (m.id === id ? { ...m, status } : m)),
        })),
      deleteMessage: (id) =>
        set((s) => ({
          messages: s.messages.filter((m) => m.id !== id),
        })),
    }),
    {
      name: "site-store-v1",
      skipHydration: true,
      partialize: (s) => ({
        theme: s.theme,
        company: s.company,
        experience: s.experience,
        skills: s.skills,
        messages: s.messages,
      }),
    },
  ),
);
