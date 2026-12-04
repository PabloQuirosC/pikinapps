from fastapi import APIRouter
from .auth_router import router as auth_router
from .usuario_router import router as usuario_router
from .rol_router import router as rol_router
from .permiso_router import router as permiso_router
from .modulo_router import router as modulo_router
from .relaciones_router import router as relaciones_router
from .empresa_router import router as empresa_router
from .mensaje_router import router as mensaje_router
from .proyecto_router import router as proyecto_router
from .horario_router import router as horario_router
from .red_social_router import router as red_social_router

# Router principal que agrupa todos los routers
api_router = APIRouter()

# Incluir todos los routers
api_router.include_router(auth_router)
api_router.include_router(usuario_router)
api_router.include_router(rol_router)
api_router.include_router(permiso_router)
api_router.include_router(modulo_router)
api_router.include_router(relaciones_router)
api_router.include_router(empresa_router)
api_router.include_router(mensaje_router)
api_router.include_router(proyecto_router)
api_router.include_router(horario_router)
api_router.include_router(red_social_router)

__all__ = ["api_router"]
