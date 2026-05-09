from typing import Optional, Dict
from fastapi import APIRouter
from .biens import router as biens_router
from .vehicules import router as vehicules_router
from .machines import router as machines_router
from .ordinateurs import router as ordinateurs_router
from .qr_code import router as qr_code_router
from .composants import router as composants_router
from .pannes import router as pannes_router
from .pieces import router as pieces_router
from .besoins import router as besoins_router
from .maintenances import router as maintenances_router  # ✅ Ajouté

# =============================================================================
# CONSTANTS - Noms des routers disponibles pour le chargement dynamique
# =============================================================================
AVAILABLE_ROUTERS: list[str] = [
    "biens",
    "vehicules",
    "machines",
    "ordinateurs",
    "qr_code",
    "composants",
    "pannes",
    "pieces",
    "besoins",
    "maintenances",  
]

# =============================================================================
# FONCTIONS UTILITAIRES - Chargement différé pour éviter circular imports
# =============================================================================
def get_router(name: str) -> Optional[APIRouter]:
    if name not in AVAILABLE_ROUTERS:
        return None

    try:
        module = __import__(
            f"app.api.endpoints.{name}",
            fromlist=["router"]
        )
        return getattr(module, "router", None)
    except (ImportError, AttributeError):
        return None

def get_all_active_routers() -> Dict[str, APIRouter]:
    """
    Récupère tous les routers actuellement disponibles et fonctionnels.
    """
    routers = {}
    for name in AVAILABLE_ROUTERS:
        router = get_router(name)
        if router is not None:
            routers[name] = router
    return routers

def register_routers(app, prefix: str = "/api/v1"):
    from fastapi import FastAPI

    if not isinstance(app, FastAPI):
        raise TypeError("L'argument 'app' doit être une instance de FastAPI")

    active_routers = get_all_active_routers()

    for name, router in active_routers.items():
        app.include_router(router, prefix=prefix)

# =============================================================================
# EXPORTS PUBLICS
# =============================================================================
__all__ = [  # ✅ Corrigé en __all__
    "AVAILABLE_ROUTERS",
    "get_router",
    "get_all_active_routers",
    "register_routers",
    # Routers directs
    "biens_router",
    "pannes_router",
    "pieces_router",
    "besoins_router",
    "composants_router",
    "vehicules_router",
    "machines_router",
    "ordinateurs_router",
    "qr_code_router",
    "maintenances_router"  
]