import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users as UsersIcon,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useModal } from "@/components/modal/ModalProvider";
import { api, type PermissionResponse, type RoleResponse, type UserResponse } from "@/lib/api";
import { useAuth } from "@/store/auth";
import { useSite } from "@/store/site";
import {
  AdminPageHeader,
  AvatarBadge,
  MetricCard,
  adminInputClass,
  formatLastLogin,
} from "./shared";

type Section = "usuarios" | "roles" | "permisos";

type EditTarget =
  | { type: "usuario"; item: UserResponse }
  | { type: "rol"; item: RoleResponse }
  | { type: "permiso"; item: PermissionResponse };

type EditValues = {
  nombre: string;
  apellido: string;
  email: string;
  nombre_usuario: string;
  contrasena: string;
  pais: string;
  activo: boolean;
  rolId: string;
  nombre_rol: string;
  nombre_permiso: string;
  modulo: string;
  descripcion: string;
};

const createLabels: Record<Section, string> = {
  usuarios: "Nuevo usuario",
  roles: "Nuevo rol",
  permisos: "Nuevo permiso",
};

export function CuentasPanel({ readOnly }: { readOnly: boolean }) {
  const { company } = useSite();
  const session = useAuth((s) => s.session);
  const modal = useModal();

  const [section, setSection] = useState<Section>("usuarios");
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [permissions, setPermissions] = useState<PermissionResponse[]>([]);
  const [userRoles, setUserRoles] = useState<Record<number, RoleResponse | undefined>>({});
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<EditTarget | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const [userForm, setUserForm] = useState({
    nombre: "",
    apellido: "",
    email: "",
    nombre_usuario: "",
    contrasena: "",
    pais: "",
    activo: true,
    rolId: "",
  });
  const [roleForm, setRoleForm] = useState({ nombre_rol: "", descripcion: "" });
  const [permissionForm, setPermissionForm] = useState({
    nombre_permiso: "",
    modulo: "",
    descripcion: "",
  });

  const pageSize = 4;

  const loadData = useCallback(
    async (options?: { silent?: boolean }) => {
      if (options?.silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const [userData, roleData, permissionData] = await Promise.all([
          api.users(),
          api.roles(),
          api.permissions(),
        ]);
        const sessionRole = roleData.find((role) => role.nombre_rol === session?.role);
        const roleEntries = userData.map(
          (user) =>
            [user.id, user.id === Number(session?.userId) ? sessionRole : undefined] as const,
        );
        setUsers([...userData].sort((a, b) => b.id - a.id));
        setRoles([...roleData].sort((a, b) => b.id - a.id));
        setPermissions([...permissionData].sort((a, b) => b.id - a.id));
        setUserRoles((current) => {
          const next = { ...current };
          for (const [userId, role] of roleEntries) {
            if (role) next[userId] = role;
          }
          return next;
        });
      } catch (error) {
        setLoading(false);
        setRefreshing(false);
        await modal.error({
          title: "No pudimos cargar la administración",
          message: error instanceof Error ? error.message : "Revisa tus permisos.",
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [modal, session?.role, session?.userId],
  );

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setPage(1);
    setQuery("");
    setEditTarget(null);
    setShowCreate(false);
  }, [section]);

  useEffect(() => {
    setPage(1);
  }, [query]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        `${u.nombre} ${u.apellido}`.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.nombre_usuario.toLowerCase().includes(q) ||
        (u.rol ?? "").toLowerCase().includes(q),
    );
  }, [users, query]);

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return roles;
    return roles.filter(
      (r) =>
        r.nombre_rol.toLowerCase().includes(q) ||
        (r.descripcion ?? "").toLowerCase().includes(q),
    );
  }, [roles, query]);

  const filteredPermissions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return permissions;
    return permissions.filter(
      (p) =>
        p.nombre_permiso.toLowerCase().includes(q) ||
        (p.modulo ?? "").toLowerCase().includes(q) ||
        (p.descripcion ?? "").toLowerCase().includes(q),
    );
  }, [permissions, query]);

  const total =
    section === "usuarios"
      ? filteredUsers.length
      : section === "roles"
        ? filteredRoles.length
        : filteredPermissions.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const rangeStart = (page - 1) * pageSize;
  const pagedUsers = filteredUsers.slice(rangeStart, rangeStart + pageSize);
  const pagedRoles = filteredRoles.slice(rangeStart, rangeStart + pageSize);
  const pagedPermissions = filteredPermissions.slice(rangeStart, rangeStart + pageSize);

  const activeUsersCount = users.filter((u) => u.activo).length;

  const run = async (
    action: () => Promise<unknown>,
    options?: { message?: string; resetList?: boolean },
  ) => {
    setBusyMessage(options?.message ?? "Guardando cambios...");
    try {
      await action();
      setBusyMessage("Actualizando registros...");
      await loadData({ silent: true });
      if (options?.resetList) {
        setQuery("");
        setPage(1);
      }
      setShowCreate(false);
      setEditTarget(null);
    } catch (error) {
      setBusyMessage(null);
      await modal.error({
        title: "No se pudo guardar",
        message: error instanceof Error ? error.message : "Revisa los datos.",
      });
      return;
    } finally {
      setBusyMessage(null);
    }
  };

  const remove = async (label: string, action: () => Promise<unknown>) => {
    if (
      await modal.confirm({
        title: `¿Eliminar ${label}?`,
        message: "Esta acción no se puede deshacer.",
        confirmText: "Eliminar",
        cancelText: "Cancelar",
        danger: true,
      })
    ) {
      await run(action, { message: `Eliminando ${label}...` });
    }
  };

  const tabs = [
    { id: "usuarios" as const, label: "Usuarios", count: users.length, Icon: UsersIcon },
    { id: "roles" as const, label: "Roles", count: roles.length, Icon: ShieldCheck },
    { id: "permisos" as const, label: "Permisos", count: permissions.length, Icon: KeyRound },
  ];

  const renderActions = (onEdit: () => void, onDelete: () => void) =>
    readOnly ? (
      <span className="text-xs text-muted-foreground">—</span>
    ) : (
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          onClick={onEdit}
          className="grid size-8 place-items-center rounded-lg border border-transparent text-muted-foreground transition hover:border-border hover:bg-muted hover:text-foreground"
          aria-label="Editar"
          title="Editar"
        >
          <Edit3 className="size-4" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="grid size-8 place-items-center rounded-lg border border-transparent text-muted-foreground transition hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
          aria-label="Eliminar"
          title="Eliminar"
        >
          <Trash2 className="size-4" />
        </button>
      </span>
    );

  const header =
    section === "usuarios"
      ? ["Usuario", "Alias", "Rol", "Estado", "Último acceso", "Acciones"]
      : section === "roles"
        ? ["Rol", "Descripción", "Acciones"]
        : ["Permiso", "Módulo", "Descripción", "Acciones"];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Seguridad y accesos"
        title="Cuentas y permisos"
        description={`Controla los usuarios, roles y permisos del panel de ${company.companyName}.`}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={loading || refreshing || Boolean(busyMessage)}
              onClick={() => void loadData({ silent: true })}
              className="inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/70 px-3.5 py-2.5 text-sm font-medium transition hover:bg-muted disabled:opacity-50"
              title="Actualizar lista"
            >
              <RefreshCw className={`size-4 ${refreshing ? "animate-spin text-primary" : ""}`} />
              Actualizar
            </button>
            {!readOnly ? (
              <button
                type="button"
                disabled={Boolean(busyMessage)}
                onClick={() => {
                  setEditTarget(null);
                  setShowCreate(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-50"
              >
                <Plus className="size-4" />
                {createLabels[section]}
              </button>
            ) : (
              <span className="rounded-xl border border-border bg-muted/60 px-3.5 py-2 text-xs font-medium text-muted-foreground">
                Solo lectura
              </span>
            )}
          </div>
        }
      />

      {/* Resumen de seguridad */}
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard
          label="Usuarios activos"
          value={`${activeUsersCount} / ${users.length}`}
          hint="Cuentas habilitadas para acceder"
          Icon={UserCheck}
          accent="success"
          onClick={() => setSection("usuarios")}
        />
        <MetricCard
          label="Roles definidos"
          value={roles.length}
          hint="Perfiles de acceso disponibles"
          Icon={ShieldCheck}
          accent="primary"
          onClick={() => setSection("roles")}
        />
        <MetricCard
          label="Permisos"
          value={permissions.length}
          hint="Capacidades granulares por módulo"
          Icon={KeyRound}
          accent="magenta"
          onClick={() => setSection("permisos")}
        />
      </div>

      {/* Toolbar: tabs + búsqueda */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border/80 bg-card/60 p-1.5 backdrop-blur-md">
          {tabs.map(({ id, label, count, Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSection(id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-gradient-brand text-primary-foreground shadow-glow"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <Icon className="size-4" />
                <span>{label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[0.68rem] ${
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
            placeholder={`Buscar en ${section}...`}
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

      {/* Tabla principal */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border/80 bg-card/60 py-16">
          <Loader2 className="size-6 animate-spin text-primary" />
          <p className="mt-3 text-xs text-muted-foreground">Cargando registros...</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/70 shadow-card backdrop-blur-md">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-border/80 bg-muted/40 text-[0.7rem] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                <tr>
                  {header.map((item) => (
                    <th key={item} className="px-5 py-3.5">
                      {item}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {total === 0 && (
                  <tr>
                    <td
                      colSpan={header.length}
                      className="px-6 py-12 text-center text-sm text-muted-foreground"
                    >
                      {query
                        ? "No se encontraron resultados para tu búsqueda."
                        : "Todavía no hay registros en esta sección."}
                    </td>
                  </tr>
                )}

                {section === "usuarios" &&
                  pagedUsers.map((user) => {
                    const roleName = user.rol ?? userRoles[user.id]?.nombre_rol ?? "Sin rol";
                    const isSelf = String(user.id) === session?.userId;
                    return (
                      <tr key={user.id} className="transition hover:bg-muted/30">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <AvatarBadge
                              name={`${user.nombre} ${user.apellido}`}
                              highlight={isSelf}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate font-semibold text-foreground">
                                  {user.nombre} {user.apellido}
                                </span>
                                {isSelf && (
                                  <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[0.65rem] font-semibold text-primary">
                                    Tú
                                  </span>
                                )}
                              </div>
                              <p className="truncate text-xs text-muted-foreground">
                                {user.email}
                                {user.pais ? ` · ${user.pais}` : ""}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className="rounded-lg border border-border/70 bg-background/50 px-2.5 py-1 font-mono text-xs text-primary">
                            @{user.nombre_usuario}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/60 px-3 py-1 text-xs font-medium capitalize">
                            <ShieldCheck className="size-3.5 text-primary" />
                            {roleName}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                              user.activo
                                ? "border-success/30 bg-success/10 text-success"
                                : "border-destructive/30 bg-destructive/10 text-destructive"
                            }`}
                          >
                            <span
                              className={`size-1.5 rounded-full ${
                                user.activo ? "bg-success" : "bg-destructive"
                              }`}
                            />
                            {user.activo ? "Activa" : "Inactiva"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-xs text-muted-foreground">
                          {formatLastLogin(user.fecha_ultimo_login)}
                        </td>
                        <td className="px-5 py-4">
                          {renderActions(
                            () => setEditTarget({ type: "usuario", item: user }),
                            () => void remove("usuario", () => api.deleteUser(user.id)),
                          )}
                        </td>
                      </tr>
                    );
                  })}

                {section === "roles" &&
                  pagedRoles.map((role) => (
                    <tr key={role.id} className="transition hover:bg-muted/30">
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-2 font-semibold capitalize text-foreground">
                          <span className="grid size-8 place-items-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
                            <ShieldCheck className="size-4" />
                          </span>
                          {role.nombre_rol}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {role.descripcion || "Sin descripción"}
                      </td>
                      <td className="px-5 py-4">
                        {renderActions(
                          () => setEditTarget({ type: "rol", item: role }),
                          () => void remove("rol", () => api.deleteRole(role.id)),
                        )}
                      </td>
                    </tr>
                  ))}

                {section === "permisos" &&
                  pagedPermissions.map((permission) => (
                    <tr key={permission.id} className="transition hover:bg-muted/30">
                      <td className="px-5 py-4 font-semibold text-foreground">
                        {permission.nombre_permiso}
                      </td>
                      <td className="px-5 py-4">
                        <span className="rounded-lg border border-border/70 bg-muted/60 px-2.5 py-1 text-xs font-medium">
                          {permission.modulo || "General"}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-muted-foreground">
                        {permission.descripcion || "Sin descripción"}
                      </td>
                      <td className="px-5 py-4">
                        {renderActions(
                          () => setEditTarget({ type: "permiso", item: permission }),
                          () => void remove("permiso", () => api.deletePermission(permission.id)),
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-5 py-3.5 text-xs text-muted-foreground">
            <span>
              {total === 0
                ? "Sin registros"
                : `Mostrando ${rangeStart + 1}–${Math.min(rangeStart + pageSize, total)} de ${total}`}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="grid size-8 place-items-center rounded-lg border border-border/80 transition hover:bg-muted disabled:opacity-40"
                aria-label="Página anterior"
              >
                <ChevronLeft className="size-4" />
              </button>
              <span className="px-1 font-medium text-foreground">
                {page} / {pages}
              </span>
              <button
                type="button"
                disabled={page === pages}
                onClick={() => setPage((value) => Math.min(pages, value + 1))}
                className="grid size-8 place-items-center rounded-lg border border-border/80 transition hover:bg-muted disabled:opacity-40"
                aria-label="Página siguiente"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de creación */}
      {showCreate && !readOnly && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/75 p-4 backdrop-blur-md">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-account-title"
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-card"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border/70 px-6 py-5">
              <div>
                <p className="text-eyebrow">Seguridad y accesos</p>
                <h2 id="create-account-title" className="mt-1 font-display text-xl font-bold">
                  {createLabels[section]}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Completa los campos requeridos para registrar el nuevo elemento.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Cerrar"
                className="grid size-9 place-items-center rounded-xl border border-border/80 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="p-6">
              {section === "usuarios" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(
                      async () => {
                        const { rolId, ...userData } = userForm;
                        const created = await api.createUser(userData);
                        await api.assignUserRole(created.id, Number(rolId));
                        setUserForm({
                          nombre: "",
                          apellido: "",
                          email: "",
                          nombre_usuario: "",
                          contrasena: "",
                          pais: "",
                          activo: true,
                          rolId: "",
                        });
                      },
                      { message: "Creando usuario...", resetList: true },
                    );
                  }}
                  autoComplete="off"
                  className="grid gap-4 sm:grid-cols-2"
                >
                  {(
                    [
                      ["nombre", "Nombre", "text", "given-name", "Ej. Ana"],
                      ["apellido", "Apellido", "text", "family-name", "Ej. Morales"],
                      ["email", "Correo electrónico", "email", "email", "ana@empresa.com"],
                      ["nombre_usuario", "Nombre de usuario", "text", "username", "anamorales"],
                      ["contrasena", "Contraseña", "password", "new-password", "••••••••"],
                      ["pais", "País (código)", "text", "country", "Ej. CR"],
                    ] as const
                  ).map(([key, label, type, autoComplete, placeholder]) => (
                    <label key={key} className="block">
                      <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                        {label}
                      </span>
                      <input
                        required={key !== "pais"}
                        type={type}
                        autoComplete={autoComplete}
                        placeholder={placeholder}
                        value={userForm[key]}
                        onChange={(e) => setUserForm({ ...userForm, [key]: e.target.value })}
                        className={adminInputClass}
                      />
                    </label>
                  ))}

                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                      Rol asignado
                    </span>
                    <select
                      required
                      value={userForm.rolId}
                      onChange={(e) => setUserForm({ ...userForm, rolId: e.target.value })}
                      className={`${adminInputClass} admin-select`}
                    >
                      <option value="">Selecciona un rol</option>
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.nombre_rol}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="mt-2 flex justify-end gap-2.5 border-t border-border/70 pt-5 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => setShowCreate(false)}
                      className="rounded-xl border border-border/80 px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
                    >
                      Cancelar
                    </button>
                    <button className="rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95">
                      Crear usuario
                    </button>
                  </div>
                </form>
              )}

              {section === "roles" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(
                      async () => {
                        await api.createRole(roleForm);
                        setRoleForm({ nombre_rol: "", descripcion: "" });
                      },
                      { message: "Creando rol...", resetList: true },
                    );
                  }}
                  className="grid gap-4"
                >
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                      Nombre del rol
                    </span>
                    <input
                      required
                      placeholder="Ej. editor"
                      value={roleForm.nombre_rol}
                      onChange={(e) => setRoleForm({ ...roleForm, nombre_rol: e.target.value })}
                      className={adminInputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                      Descripción
                    </span>
                    <input
                      placeholder="Describe qué puede hacer este rol"
                      value={roleForm.descripcion}
                      onChange={(e) => setRoleForm({ ...roleForm, descripcion: e.target.value })}
                      className={adminInputClass}
                    />
                  </label>
                  <div className="mt-2 flex justify-end gap-2.5 border-t border-border/70 pt-5">
                    <button
                      type="button"
                      onClick={() => setShowCreate(false)}
                      className="rounded-xl border border-border/80 px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
                    >
                      Cancelar
                    </button>
                    <button className="rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95">
                      Crear rol
                    </button>
                  </div>
                </form>
              )}

              {section === "permisos" && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(
                      async () => {
                        await api.createPermission(permissionForm);
                        setPermissionForm({ nombre_permiso: "", modulo: "", descripcion: "" });
                      },
                      { message: "Creando permiso...", resetList: true },
                    );
                  }}
                  className="grid gap-4 sm:grid-cols-2"
                >
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                      Nombre del permiso
                    </span>
                    <input
                      required
                      placeholder="Ej. editar_contenido"
                      value={permissionForm.nombre_permiso}
                      onChange={(e) =>
                        setPermissionForm({ ...permissionForm, nombre_permiso: e.target.value })
                      }
                      className={adminInputClass}
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                      Módulo
                    </span>
                    <input
                      placeholder="Ej. empresa"
                      value={permissionForm.modulo}
                      onChange={(e) =>
                        setPermissionForm({ ...permissionForm, modulo: e.target.value })
                      }
                      className={adminInputClass}
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                      Descripción
                    </span>
                    <input
                      placeholder="¿Qué acción habilita este permiso?"
                      value={permissionForm.descripcion}
                      onChange={(e) =>
                        setPermissionForm({ ...permissionForm, descripcion: e.target.value })
                      }
                      className={adminInputClass}
                    />
                  </label>
                  <div className="mt-2 flex justify-end gap-2.5 border-t border-border/70 pt-5 sm:col-span-2">
                    <button
                      type="button"
                      onClick={() => setShowCreate(false)}
                      className="rounded-xl border border-border/80 px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
                    >
                      Cancelar
                    </button>
                    <button className="rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95">
                      Crear permiso
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal de edición */}
      {editTarget && (
        <EditAccountModal
          target={editTarget}
          roleId={
            editTarget.type === "usuario"
              ? (userRoles[editTarget.item.id]?.id ??
                roles.find((role) => role.nombre_rol === editTarget.item.rol)?.id ??
                null)
              : null
          }
          roles={roles}
          onClose={() => setEditTarget(null)}
          onSave={async (target, values) => {
            await run(
              async () => {
                if (target.type === "usuario") {
                  await api.updateUser(target.item.id, {
                    nombre: values.nombre,
                    apellido: values.apellido,
                    email: values.email,
                    nombre_usuario: values.nombre_usuario,
                    contrasena: values.contrasena || undefined,
                    pais: values.pais || undefined,
                    activo: values.activo,
                  });
                  const previousRoleId =
                    userRoles[target.item.id]?.id ??
                    roles.find((role) => role.nombre_rol === target.item.rol)?.id;
                  const nextRoleId = values.rolId ? Number(values.rolId) : null;
                  if (previousRoleId && previousRoleId !== nextRoleId) {
                    await api.removeUserRole(target.item.id, previousRoleId);
                  }
                  if (nextRoleId && previousRoleId !== nextRoleId) {
                    await api.assignUserRole(target.item.id, nextRoleId);
                  }
                  const selectedRole = roles.find((role) => role.id === nextRoleId);
                  if (selectedRole) {
                    setUserRoles((current) => ({ ...current, [target.item.id]: selectedRole }));
                  }
                } else if (target.type === "rol") {
                  await api.updateRole(target.item.id, {
                    nombre_rol: values.nombre_rol,
                    descripcion: values.descripcion,
                  });
                } else {
                  await api.updatePermission(target.item.id, {
                    nombre_permiso: values.nombre_permiso,
                    modulo: values.modulo,
                    descripcion: values.descripcion,
                  });
                }
              },
              {
                message:
                  target.type === "usuario"
                    ? "Actualizando usuario..."
                    : target.type === "rol"
                      ? "Actualizando rol..."
                      : "Actualizando permiso...",
              },
            );
          }}
        />
      )}

      {/* Overlay bloqueante durante carga, actualización y mutaciones */}
      {(busyMessage || loading || refreshing) && (
        <div
          className="fixed inset-0 z-[220] grid place-items-center bg-background/75 backdrop-blur-md"
          role="status"
          aria-live="assertive"
          aria-label={
            busyMessage ??
            (loading ? "Cargando cuentas y permisos..." : "Actualizando registros...")
          }
        >
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card/95 px-8 py-7 shadow-card">
            <Loader2 className="size-8 animate-spin text-primary" />
            <div className="text-center">
              <p className="text-sm font-semibold text-foreground">
                {busyMessage ??
                  (loading ? "Cargando cuentas y permisos..." : "Actualizando registros...")}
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

function EditAccountModal({
  target,
  roleId,
  roles,
  onClose,
  onSave,
}: {
  target: EditTarget;
  roleId: number | null;
  roles: RoleResponse[];
  onClose: () => void;
  onSave: (target: EditTarget, values: EditValues) => Promise<void>;
}) {
  const [values, setValues] = useState<EditValues>(() => ({
    nombre: target.type === "usuario" ? target.item.nombre : "",
    apellido: target.type === "usuario" ? target.item.apellido : "",
    email: target.type === "usuario" ? target.item.email : "",
    nombre_usuario: target.type === "usuario" ? target.item.nombre_usuario : "",
    contrasena: "",
    pais: target.type === "usuario" ? (target.item.pais ?? "") : "",
    activo: target.type === "usuario" ? target.item.activo : true,
    rolId: roleId ? String(roleId) : "",
    nombre_rol: target.type === "rol" ? target.item.nombre_rol : "",
    nombre_permiso: target.type === "permiso" ? target.item.nombre_permiso : "",
    modulo: target.type === "permiso" ? (target.item.modulo ?? "") : "",
    descripcion:
      target.type === "rol" || target.type === "permiso" ? (target.item.descripcion ?? "") : "",
  }));
  const [saving, setSaving] = useState(false);

  const title =
    target.type === "usuario"
      ? "Editar usuario"
      : target.type === "rol"
        ? "Editar rol"
        : "Editar permiso";

  const update = (key: keyof EditValues, value: string | boolean) =>
    setValues((current) => ({ ...current, [key]: value }));

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await onSave(target, values);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/75 p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-account-title"
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-card"
      >
        <div className="flex items-start justify-between gap-4 border-b border-border/70 px-6 py-5">
          <div>
            <p className="text-eyebrow">Seguridad y accesos</p>
            <h2 id="edit-account-title" className="mt-1 font-display text-xl font-bold">
              {title}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Actualiza la información y guarda los cambios.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="grid size-9 place-items-center rounded-xl border border-border/80 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <form onSubmit={save} autoComplete="off" className="grid gap-4 p-6 sm:grid-cols-2">
          {target.type === "usuario" && (
            <>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Nombre
                </span>
                <input
                  required
                  className={adminInputClass}
                  value={values.nombre}
                  onChange={(e) => update("nombre", e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Apellido
                </span>
                <input
                  required
                  className={adminInputClass}
                  value={values.apellido}
                  onChange={(e) => update("apellido", e.target.value)}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Correo electrónico
                </span>
                <input
                  required
                  type="email"
                  autoComplete="email"
                  className={adminInputClass}
                  value={values.email}
                  onChange={(e) => update("email", e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Nombre de usuario
                </span>
                <input
                  required
                  maxLength={100}
                  autoComplete="username"
                  className={adminInputClass}
                  value={values.nombre_usuario}
                  onChange={(e) => update("nombre_usuario", e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  País
                </span>
                <input
                  maxLength={10}
                  className={adminInputClass}
                  value={values.pais}
                  onChange={(e) => update("pais", e.target.value)}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Nueva contraseña <span className="font-normal">(dejar vacío para mantener)</span>
                </span>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="••••••••"
                  className={adminInputClass}
                  value={values.contrasena}
                  onChange={(e) => update("contrasena", e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Estado
                </span>
                <select
                  className={`${adminInputClass} admin-select`}
                  value={values.activo ? "activo" : "inactivo"}
                  onChange={(e) => update("activo", e.target.value === "activo")}
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Rol
                </span>
                <select
                  required
                  className={`${adminInputClass} admin-select`}
                  value={values.rolId}
                  onChange={(e) => update("rolId", e.target.value)}
                >
                  <option value="">Selecciona un rol</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.nombre_rol}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          {target.type === "rol" && (
            <>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Nombre del rol
                </span>
                <input
                  required
                  className={adminInputClass}
                  value={values.nombre_rol}
                  onChange={(e) => update("nombre_rol", e.target.value)}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Descripción
                </span>
                <input
                  className={adminInputClass}
                  value={values.descripcion}
                  onChange={(e) => update("descripcion", e.target.value)}
                />
              </label>
            </>
          )}

          {target.type === "permiso" && (
            <>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Nombre del permiso
                </span>
                <input
                  required
                  className={adminInputClass}
                  value={values.nombre_permiso}
                  onChange={(e) => update("nombre_permiso", e.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Módulo
                </span>
                <input
                  className={adminInputClass}
                  value={values.modulo}
                  onChange={(e) => update("modulo", e.target.value)}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                  Descripción
                </span>
                <input
                  className={adminInputClass}
                  value={values.descripcion}
                  onChange={(e) => update("descripcion", e.target.value)}
                />
              </label>
            </>
          )}

          <div className="mt-2 flex justify-end gap-2.5 border-t border-border/70 pt-5 sm:col-span-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-border/80 px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
            >
              Cancelar
            </button>
            <button
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow transition hover:opacity-95 disabled:opacity-50"
            >
              {saving && <Loader2 className="size-4 animate-spin" />}
              {saving ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
