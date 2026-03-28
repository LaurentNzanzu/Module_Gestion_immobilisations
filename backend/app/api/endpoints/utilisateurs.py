# -*- coding: utf-8 -*-
"""
Endpoints pour la gestion des utilisateurs
Gestion complète des utilisateurs : CRUD, activation/désactivation, etc.
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from typing import List, Optional, Any
from datetime import datetime

from ...core.database import get_db
from ...schemas.utilisateur import (
    UtilisateurBase,
    UtilisateurCreate, 
    UtilisateurUpdate,
    UtilisateurResponse
)
from ...services.auth_service import AuthService
from ...services.audit_service import AuditService
from ...api.dependencies import get_current_user
from ...models.utilisateur import Utilisateur as UtilisateurModel
import logging

logger = logging.getLogger(__name__)

# Création du routeur avec préfixe et tags
router = APIRouter(prefix="/utilisateurs", tags=["Utilisateurs"])


def is_admin(user: UtilisateurModel) -> bool:
    """Vérifie si l'utilisateur est admin"""
    # Adaptez selon votre modèle de rôles
    return any(role.nom == "ADMIN" for role in user.roles) if user.roles else False


def is_dg(user: UtilisateurModel) -> bool:
    """Vérifie si l'utilisateur est DG"""
    return any(role.nom == "DG" for role in user.roles) if user.roles else False


@router.get("/", response_model=List[UtilisateurResponse])
def get_utilisateurs(
    skip: int = Query(0, ge=0, description="Nombre d'enregistrements à sauter"),
    limit: int = Query(100, ge=1, le=1000, description="Nombre maximum d'enregistrements"),
    actif: Optional[bool] = Query(None, description="Filtrer par statut actif/inactif"),
    recherche: Optional[str] = Query(None, description="Recherche par nom, email ou téléphone"),
    db: Session = Depends(get_db),
    current_user: UtilisateurModel = Depends(get_current_user)
) -> Any:
    """
    Récupère la liste des utilisateurs avec pagination et filtres.
    
    - **skip**: Nombre d'enregistrements à sauter (pagination)
    - **limit**: Nombre maximum d'enregistrements à retourner
    - **actif**: Filtrer par statut actif/inactif
    - **recherche**: Recherche textuelle sur nom, email et téléphone
    
    Seuls les administrateurs et DG peuvent lister tous les utilisateurs.
    """
    # Vérifier les permissions
    if not is_admin(current_user) and not is_dg(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès non autorisé. Réservé aux administrateurs."
        )
    
    # Construire la requête de base
    query = db.query(UtilisateurModel)
    
    # Appliquer les filtres
    if actif is not None:
        query = query.filter(UtilisateurModel.actif == actif)
    
    if recherche:
        search_term = f"%{recherche}%"
        query = query.filter(
            (UtilisateurModel.nom.like(search_term)) |
            (UtilisateurModel.prenom.like(search_term)) |
            (UtilisateurModel.email.like(search_term)) |
            (UtilisateurModel.telephone.like(search_term))
        )
    
    # Appliquer pagination
    utilisateurs = query.offset(skip).limit(limit).all()
    
    return utilisateurs


@router.get("/{utilisateur_id}", response_model=UtilisateurResponse)
def get_utilisateur(
    utilisateur_id: int,
    db: Session = Depends(get_db),
    current_user: UtilisateurModel = Depends(get_current_user)
) -> Any:
    """
    Récupère un utilisateur spécifique par son ID.
    
    - **utilisateur_id**: ID de l'utilisateur à récupérer
    """
    # Vérifier les permissions : admin, DG ou l'utilisateur lui-même
    if not (is_admin(current_user) or is_dg(current_user) or current_user.id_utilisateur == utilisateur_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès non autorisé. Vous ne pouvez voir que votre propre profil."
        )
    
    utilisateur = db.query(UtilisateurModel).filter(UtilisateurModel.id_utilisateur == utilisateur_id).first()
    
    if not utilisateur:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    
    return utilisateur


@router.post("/", response_model=UtilisateurResponse, status_code=status.HTTP_201_CREATED)
def create_utilisateur(
    utilisateur: UtilisateurCreate,
    db: Session = Depends(get_db),
    current_user: UtilisateurModel = Depends(get_current_user)
) -> Any:
    """
    Crée un nouvel utilisateur.
    
    - **email**: Email unique de l'utilisateur
    - **mot_de_passe**: Mot de passe (sera hashé automatiquement)
    - **nom**: Nom de famille
    - **post_nom**: Post-nom
    - **prenom**: Prénom
    - **telephone**: Numéro de téléphone (optionnel)
    - **role_ids**: Liste des IDs des rôles à assigner
    
    Seuls les administrateurs peuvent créer des utilisateurs.
    """
    audit_service = AuditService()
    
    # Vérifier les permissions
    if not is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès non autorisé. Réservé aux administrateurs."
        )
    
    # Vérifier si l'email existe déjà
    existing_user = db.query(UtilisateurModel).filter(
        UtilisateurModel.email == utilisateur.email
    ).first()
    
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Un utilisateur avec cet email existe déjà"
        )
    
    # Créer l'utilisateur via le service d'authentification
    from ...core.security import get_password_hash
    
    new_user = UtilisateurModel(
        email=utilisateur.email,
        nom=utilisateur.nom,
        post_nom=utilisateur.post_nom,
        prenom=utilisateur.prenom,
        telephone=utilisateur.telephone,
        mot_de_passe=get_password_hash(utilisateur.mot_de_passe),
        actif=True,
        date_creation=datetime.now()
    )
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    # Assigner les rôles si fournis
    if utilisateur.role_ids:
        from ...models.role import Role
        roles = db.query(Role).filter(Role.id_role.in_(utilisateur.role_ids)).all()
        new_user.roles = roles
        db.commit()
    
    # Journaliser la création
    audit_service.log_action(
        db=db,
        user_id=current_user.id_utilisateur,
        table_name="utilisateurs",
        record_id=new_user.id_utilisateur,
        action="CREATE_USER",
        anciennes_valeurs=None,
        nouvelles_valeurs={
            "email": utilisateur.email,
            "nom": utilisateur.nom,
            "prenom": utilisateur.prenom,
            "role_ids": utilisateur.role_ids
        }
    )
    
    logger.info(f"Utilisateur créé : {utilisateur.email} par {current_user.email}")
    
    return new_user


@router.put("/{utilisateur_id}", response_model=UtilisateurResponse)
def update_utilisateur(
    utilisateur_id: int,
    utilisateur: UtilisateurUpdate,
    db: Session = Depends(get_db),
    current_user: UtilisateurModel = Depends(get_current_user)
) -> Any:
    """
    Met à jour un utilisateur existant.
    
    - **utilisateur_id**: ID de l'utilisateur à modifier
    - Tous les champs sont optionnels
    """
    audit_service = AuditService()
    
    # Vérifier les permissions
    if not (is_admin(current_user) or current_user.id_utilisateur == utilisateur_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès non autorisé. Vous ne pouvez modifier que votre propre profil."
        )
    
    # Récupérer l'utilisateur à modifier
    db_utilisateur = db.query(UtilisateurModel).filter(UtilisateurModel.id_utilisateur == utilisateur_id).first()
    
    if not db_utilisateur:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    
    # Stocker les anciennes valeurs pour l'audit
    anciennes_valeurs = {
        "email": db_utilisateur.email,
        "nom": db_utilisateur.nom,
        "post_nom": db_utilisateur.post_nom,
        "prenom": db_utilisateur.prenom,
        "telephone": db_utilisateur.telephone,
        "actif": db_utilisateur.actif
    }
    
    # Mettre à jour les champs
    update_data = utilisateur.dict(exclude_unset=True)
    
    # Ne pas permettre à un utilisateur normal de modifier ses rôles
    if not is_admin(current_user):
        update_data.pop("role_ids", None)
    
    # Gérer le mot de passe séparément
    if "mot_de_passe" in update_data and update_data["mot_de_passe"]:
        from ...core.security import get_password_hash
        db_utilisateur.mot_de_passe = get_password_hash(update_data.pop("mot_de_passe"))
    
    for field, value in update_data.items():
        if field != "mot_de_passe":
            setattr(db_utilisateur, field, value)
    
    # Mettre à jour les rôles si nécessaire
    if "role_ids" in update_data and update_data["role_ids"] and is_admin(current_user):
        from ...models.role import Role
        roles = db.query(Role).filter(Role.id_role.in_(update_data["role_ids"])).all()
        db_utilisateur.roles = roles
    
    db.commit()
    db.refresh(db_utilisateur)
    
    # Journaliser la modification
    audit_service.log_action(
        db=db,
        user_id=current_user.id_utilisateur,
        table_name="utilisateurs",
        record_id=utilisateur_id,
        action="UPDATE_USER",
        anciennes_valeurs=anciennes_valeurs,
        nouvelles_valeurs=update_data
    )
    
    logger.info(f"Utilisateur modifié : {db_utilisateur.email} par {current_user.email}")
    
    return db_utilisateur


@router.delete("/{utilisateur_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_utilisateur(
    utilisateur_id: int,
    db: Session = Depends(get_db),
    current_user: UtilisateurModel = Depends(get_current_user)
) -> None:
    """
    Supprime un utilisateur (suppression définitive).
    
    - **utilisateur_id**: ID de l'utilisateur à supprimer
    
    Seuls les administrateurs peuvent supprimer des utilisateurs.
    """
    audit_service = AuditService()
    
    # Vérifier les permissions
    if not is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès non autorisé. Réservé aux administrateurs."
        )
    
    # Ne pas permettre de se supprimer soi-même
    if current_user.id_utilisateur == utilisateur_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vous ne pouvez pas supprimer votre propre compte"
        )
    
    # Récupérer l'utilisateur à supprimer
    db_utilisateur = db.query(UtilisateurModel).filter(UtilisateurModel.id_utilisateur == utilisateur_id).first()
    
    if not db_utilisateur:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    
    # Journaliser avant suppression
    audit_service.log_action(
        db=db,
        user_id=current_user.id_utilisateur,
        table_name="utilisateurs",
        record_id=utilisateur_id,
        action="DELETE_USER",
        anciennes_valeurs={
            "email": db_utilisateur.email,
            "nom": db_utilisateur.nom,
            "prenom": db_utilisateur.prenom
        },
        nouvelles_valeurs={"statut": "supprimé"}
    )
    
    # Supprimer l'utilisateur
    db.delete(db_utilisateur)
    db.commit()
    
    logger.info(f"Utilisateur supprimé : {db_utilisateur.email} par {current_user.email}")


@router.patch("/{utilisateur_id}/toggle-status", response_model=UtilisateurResponse)
def toggle_utilisateur_status(
    utilisateur_id: int,
    db: Session = Depends(get_db),
    current_user: UtilisateurModel = Depends(get_current_user)
) -> Any:
    """
    Active/désactive un utilisateur.
    
    - **utilisateur_id**: ID de l'utilisateur
    
    Seuls les administrateurs peuvent modifier le statut des utilisateurs.
    """
    audit_service = AuditService()
    
    # Vérifier les permissions
    if not is_admin(current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès non autorisé. Réservé aux administrateurs."
        )
    
    # Récupérer l'utilisateur
    db_utilisateur = db.query(UtilisateurModel).filter(UtilisateurModel.id_utilisateur == utilisateur_id).first()
    
    if not db_utilisateur:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    
    # Inverser le statut
    ancien_statut = db_utilisateur.actif
    db_utilisateur.actif = not db_utilisateur.actif
    db.commit()
    db.refresh(db_utilisateur)
    
    # Journaliser l'action
    audit_service.log_action(
        db=db,
        user_id=current_user.id_utilisateur,
        table_name="utilisateurs",
        record_id=utilisateur_id,
        action="TOGGLE_USER_STATUS",
        anciennes_valeurs={"actif": ancien_statut},
        nouvelles_valeurs={"actif": db_utilisateur.actif}
    )
    
    action = "activé" if db_utilisateur.actif else "désactivé"
    logger.info(f"Utilisateur {action} : {db_utilisateur.email} par {current_user.email}")
    
    return db_utilisateur


@router.get("/{utilisateur_id}/roles", response_model=List[str])
def get_user_roles(
    utilisateur_id: int,
    db: Session = Depends(get_db),
    current_user: UtilisateurModel = Depends(get_current_user)
) -> Any:
    """
    Récupère les rôles d'un utilisateur.
    
    - **utilisateur_id**: ID de l'utilisateur
    """
    # Vérifier les permissions
    if not (is_admin(current_user) or is_dg(current_user) or current_user.id_utilisateur == utilisateur_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès non autorisé."
        )
    
    utilisateur = db.query(UtilisateurModel).filter(UtilisateurModel.id_utilisateur == utilisateur_id).first()
    
    if not utilisateur:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur non trouvé"
        )
    
    return [role.nom for role in utilisateur.roles] if utilisateur.roles else []