from datetime import date as Date, datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class SchemaBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class LoginRequest(BaseModel):
    usuario: str = Field(min_length=1, max_length=100)
    contrasena: str = Field(min_length=1, max_length=255)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UsuarioCreate(BaseModel):
    nombre: str = Field(min_length=1, max_length=100)
    apellido: str = Field(min_length=1, max_length=100)
    email: EmailStr
    nombre_usuario: str = Field(min_length=1, max_length=100)
    contrasena: str = Field(min_length=8, max_length=255)
    pais: str | None = Field(default=None, max_length=10)
    activo: bool = True


class UsuarioUpdate(BaseModel):
    nombre: str | None = Field(default=None, min_length=1, max_length=100)
    apellido: str | None = Field(default=None, min_length=1, max_length=100)
    email: EmailStr | None = None
    nombre_usuario: str | None = Field(default=None, min_length=1, max_length=100)
    contrasena: str | None = Field(default=None, min_length=8, max_length=255)
    pais: str | None = Field(default=None, max_length=10)
    activo: bool | None = None


class UsuarioResponse(SchemaBase):
    id: int
    nombre: str
    apellido: str
    email: EmailStr
    nombre_usuario: str
    rol: str | None
    pais: str | None
    activo: bool
    fecha_ultimo_login: datetime | None


class RolCreate(BaseModel):
    nombre_rol: str = Field(min_length=1, max_length=100)
    descripcion: str | None = None


class RolUpdate(BaseModel):
    nombre_rol: str | None = Field(default=None, min_length=1, max_length=100)
    descripcion: str | None = None


class RolResponse(SchemaBase):
    id: int
    nombre_rol: str
    descripcion: str | None


class PermisoCreate(BaseModel):
    nombre_permiso: str = Field(min_length=1, max_length=100)
    descripcion: str | None = None
    modulo: str | None = Field(default=None, max_length=100)


class PermisoUpdate(BaseModel):
    nombre_permiso: str | None = Field(default=None, min_length=1, max_length=100)
    descripcion: str | None = None
    modulo: str | None = Field(default=None, max_length=100)


class PermisoResponse(SchemaBase):
    id: int
    nombre_permiso: str
    descripcion: str | None
    modulo: str | None


class ModuloCreate(BaseModel):
    nombre: str = Field(min_length=1, max_length=100)
    descripcion: str | None = None
    activo: bool = True


class ModuloUpdate(BaseModel):
    nombre: str | None = Field(default=None, min_length=1, max_length=100)
    descripcion: str | None = None
    activo: bool | None = None


class ModuloResponse(SchemaBase):
    id: int
    nombre: str
    descripcion: str | None
    activo: bool


class AsignarRolRequest(BaseModel):
    usuario_id: int
    rol_id: int


class AsignarPermisoRequest(BaseModel):
    rol_id: int
    permiso_id: int


class RelationResponse(BaseModel):
    usuario_id: int | None = None
    rol_id: int
    permiso_id: int | None = None


class EmpresaBase(BaseModel):
    owner_name: str = Field(min_length=1, max_length=150)
    company_name: str = Field(min_length=1, max_length=150)
    role: str = Field(default="", max_length=150)
    hero_title: str = Field(default="", max_length=255)
    hero_rotating: list[str] = Field(default_factory=list)
    hero_subtitle: str = Field(default="")
    mission: str = Field(default="")
    vision: str = Field(default="")
    email: EmailStr
    whatsapp: str = Field(default="", max_length=50)
    location: str = Field(default="", max_length=255)


class ExperienciaBase(BaseModel):
    kind: str = Field(pattern="^(work|education|certification)$")
    title: str = Field(min_length=1, max_length=150)
    org: str = Field(default="", max_length=150)
    start: str = Field(default="", max_length=30)
    end: str = Field(default="", max_length=30)
    description: str = Field(default="")
    visible: bool = True


class ExperienciaResponse(ExperienciaBase, SchemaBase):
    id: int


class HabilidadBase(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    level: int = Field(ge=0, le=100)
    visible: bool = True


class HabilidadResponse(HabilidadBase, SchemaBase):
    id: int


class EmpresaUpdate(EmpresaBase):
    experience: list[ExperienciaBase] | None = None
    skills: list[HabilidadBase] | None = None
    pass


class EmpresaResponse(EmpresaBase, SchemaBase):
    id: int
    experience: list[ExperienciaResponse] = Field(default_factory=list)
    skills: list[HabilidadResponse] = Field(default_factory=list)


class MensajeBase(BaseModel):
    name: str = Field(min_length=1, max_length=150)
    email: EmailStr
    phone: str | None = Field(default=None, max_length=50)
    subject: str = Field(min_length=1, max_length=255)
    message: str = Field(min_length=1)
    project_type: str = Field(default="", max_length=120)
    budget: str = Field(default="", max_length=120)


class MensajeCreate(MensajeBase):
    pass


class MensajeUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=150)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=50)
    subject: str | None = Field(default=None, min_length=1, max_length=255)
    message: str | None = Field(default=None, min_length=1)
    project_type: str | None = Field(default=None, max_length=120)
    budget: str | None = Field(default=None, max_length=120)
    status: str | None = Field(default=None, pattern="^(new|read|replied|archived|spam)$")


class MensajeStatusUpdate(BaseModel):
    status: str = Field(pattern="^(new|read|replied|archived|spam)$")


class MensajeResponse(MensajeBase, SchemaBase):
    id: int
    status: str
    created_at: datetime


class ProyectoBase(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    client: str = Field(default="", max_length=150)
    url: str | None = Field(default=None, max_length=255)
    repo_url: str | None = Field(default=None, max_length=255)
    category: str = Field(default="Full Stack", min_length=1, max_length=80)
    technologies: list[str] = Field(default_factory=list)
    metrics: list[str] = Field(default_factory=list)
    description: str = Field(default="")
    case_study: str = Field(default="")
    images: list[str] = Field(default_factory=list)
    featured: bool = False
    status: str = Field(default="published", pattern="^(draft|published)$")
    sort_order: int = Field(default=0, ge=0)


class ProyectoCreate(ProyectoBase):
    pass


class ProyectoUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=150)
    client: str | None = Field(default=None, max_length=150)
    url: str | None = Field(default=None, max_length=255)
    repo_url: str | None = Field(default=None, max_length=255)
    category: str | None = Field(default=None, min_length=1, max_length=80)
    technologies: list[str] | None = None
    metrics: list[str] | None = None
    description: str | None = None
    case_study: str | None = None
    images: list[str] | None = None
    featured: bool | None = None
    status: str | None = Field(default=None, pattern="^(draft|published)$")
    sort_order: int | None = Field(default=None, ge=0)


class ProyectoResponse(ProyectoBase, SchemaBase):
    id: int


# ---------------------------------------------------------------------------
# Horario
# ---------------------------------------------------------------------------

_TIME_PATTERN = r"^([01]\d|2[0-3]):[0-5]\d$"


class HorarioSlot(BaseModel):
    open: str = Field(pattern=_TIME_PATTERN)
    close: str = Field(pattern=_TIME_PATTERN)

    @model_validator(mode="after")
    def check_range(self) -> "HorarioSlot":
        if self.open >= self.close:
            raise ValueError("La hora de apertura debe ser menor que la de cierre.")
        return self


class HorarioDia(BaseModel):
    day: int = Field(ge=0, le=6)
    enabled: bool = False
    slots: list[HorarioSlot] = Field(default_factory=list)

    @model_validator(mode="after")
    def check_slots(self) -> "HorarioDia":
        ordered = sorted(self.slots, key=lambda s: s.open)
        for prev, nxt in zip(ordered, ordered[1:]):
            if nxt.open < prev.close:
                raise ValueError(f"Los bloques del día {self.day} se traslapan.")
        self.slots = ordered
        return self


class HorarioExcepcion(BaseModel):
    date: Date
    label: str = Field(min_length=1, max_length=120)
    closed: bool = True


class HorarioBase(BaseModel):
    timezone: str = Field(default="America/Costa_Rica", min_length=1, max_length=64)
    days: list[HorarioDia] = Field(default_factory=list)
    exceptions: list[HorarioExcepcion] = Field(default_factory=list)

    @field_validator("days")
    @classmethod
    def check_days(cls, value: list[HorarioDia]) -> list[HorarioDia]:
        numbers = [d.day for d in value]
        if len(numbers) != len(set(numbers)):
            raise ValueError("No se pueden repetir días en el horario.")
        existing = {d.day: d for d in value}
        return [existing.get(n, HorarioDia(day=n)) for n in range(7)]


class HorarioUpdate(HorarioBase):
    pass


class HorarioResponse(HorarioBase, SchemaBase):
    id: int


# ---------------------------------------------------------------------------
# Redes sociales
# ---------------------------------------------------------------------------

_NETWORK_PATTERN = "^(linkedin|github|instagram|facebook|x|whatsapp|youtube)$"


class RedSocialBase(BaseModel):
    network: str = Field(pattern=_NETWORK_PATTERN)
    url: str = Field(min_length=1, max_length=255)
    visible: bool = True
    sort_order: int = Field(default=0, ge=0)

    @field_validator("url")
    @classmethod
    def check_url(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned.lower().startswith(("http://", "https://")):
            raise ValueError("La URL debe comenzar con http:// o https://")
        return cleaned


class RedSocialCreate(RedSocialBase):
    pass


class RedSocialUpdate(BaseModel):
    network: str | None = Field(default=None, pattern=_NETWORK_PATTERN)
    url: str | None = Field(default=None, min_length=1, max_length=255)
    visible: bool | None = None
    sort_order: int | None = Field(default=None, ge=0)

    @field_validator("url")
    @classmethod
    def check_url(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned.lower().startswith(("http://", "https://")):
            raise ValueError("La URL debe comenzar con http:// o https://")
        return cleaned


class RedSocialResponse(RedSocialBase, SchemaBase):
    id: int
