# -*- coding: utf-8 -*-
"""
Package models - Export des modèles SQLAlchemy
IMPORTANT : Ordre d'import crucial pour la résolution des relations
"""
# 1. D'abord permission (définit role_permissions)
from .permission import Permission, role_permissions

# 2. Puis Role (utilise role_permissions)
from .role import Role

# 3. Puis Utilisateur (utilise Role)
from .utilisateur import Utilisateur

# 4. Puis JournalAudit (utilise Utilisateur)
from .journal_audit import JournalAudit

__all__ = [
    "Permission",
    "role_permissions",
    "Role",
    "Utilisateur", 
    "JournalAudit",
]