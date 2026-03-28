# -*- coding: utf-8 -*-
"""
Endpoints d'authentification : login, logout, refresh token, gestion profil
"""
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Any, List

from ...core.database import get_db
from ...schemas.auth import (
    LoginRequest, LoginResponse, LogoutResponse,
    RefreshTokenRequest, ChangePasswordRequest,
    ForgotPasswordRequest, ResetPasswordRequest,
    Token, UserAuthResponse
)
from ...services.auth_service import AuthService
from ...services.audit_service import AuditService
from ...api.dependencies import get_current_user
from ...models.utilisateur import Utilisateur
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentification"])


@router.post("/login", response_model=LoginResponse, status_code=status.HTTP_200_OK)
def login(
    request: Request,
    email: str,
    mot_de_passe: str,
    db: Session = Depends(get_db)
) -> Any:
    """
    Authentifie un utilisateur et retourne les tokens d'accès.
    
    - **email**: Email de l'utilisateur
    - **mot_de_passe**: Mot de passe en clair
    
    Retourne un access_token (30 min) et un refresh_token (7 jours).
    """
    audit_service = AuditService()
    
    # Authentification
    user = AuthService.authenticate_user(db, email, mot_de_passe)
    
    if not user:
        # Journaliser la tentative échouée
        audit_service.log_action(
            db=db,
            user_id=None,
            table_name="utilisateurs",
            record_id=None,
            action="LOGIN_FAILED",
            anciennes_valeurs=None,
            nouvelles_valeurs={"email_tente": email, "ip": request.client.host}
        )
        
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Génération des tokens
    tokens = AuthService.create_tokens(user.id)
    
    # Mise à jour de la dernière connexion
    AuthService.update_last_login(db, user, audit_service)
    
    # ✅ Récupération des rôles (méthode corrigée)
    roles: List[str] = AuthService.get_user_roles(db, user)
    
    # Préparation de la réponse utilisateur
    user_response = UserAuthResponse(
        id=user.id,
        email=user.email,
        nom=user.nom,
        post_nom=user.post_nom,
        prenom=user.prenom,
        telephone=user.telephone,
        roles=roles,  # ✅ Liste de strings ex: ["ADMIN"]
        est_actif=user.est_actif,
        last_login=user.last_login
    )
    
    logger.info(f"Connexion réussie : {user.email} (ID: {user.id})")
    
    return LoginResponse(
        message="Connexion réussie",
        token=Token(
            access_token=tokens["access_token"],
            refresh_token=tokens["refresh_token"],
            token_type=tokens["token_type"],
            expires_in=tokens["expires_in"]
        ),
        user=user_response
    )


@router.post("/refresh", response_model=LoginResponse)
def refresh_token(
    request: RefreshTokenRequest,
    db: Session = Depends(get_db)
) -> Any:
    """
    Rafraîchit le token d'accès à partir d'un refresh token valide.
    
    - **refresh_token**: Token de rafraîchissement précédemment obtenu
    """
    audit_service = AuditService()
    
    try:
        # Rafraîchir les tokens via le service
        new_tokens = AuthService.refresh_access_token(request.refresh_token, db)
        
        # Récupérer l'utilisateur pour la réponse
        user_id = AuthService.get_token_subject(request.refresh_token)
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token invalide"
            )
        
        user = AuthService.get_user_by_id(db, int(user_id))
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Utilisateur non trouvé"
            )
        
        # ✅ Récupération des rôles (méthode corrigée)
        roles: List[str] = AuthService.get_user_roles(db, user)
        
        user_response = UserAuthResponse(
            id=user.id,
            email=user.email,
            nom=user.nom,
            post_nom=user.post_nom,
            prenom=user.prenom,
            telephone=user.telephone,
            roles=roles,
            est_actif=user.est_actif,
            last_login=user.last_login
        )
        
        logger.info(f"Token rafraîchi pour l'utilisateur {user.email}")
        
        return LoginResponse(
            message="Token rafraîchi avec succès",
            token=Token(
                access_token=new_tokens["access_token"],
                refresh_token=new_tokens["refresh_token"],
                token_type=new_tokens["token_type"],
                expires_in=new_tokens["expires_in"]
            ),
            user=user_response
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Erreur lors du rafraîchissement du token : {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Impossible de rafraîchir le token"
        )


@router.post("/logout", response_model=LogoutResponse)
def logout(
    request: Request,
    current_user: Utilisateur = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """
    Déconnecte l'utilisateur courant et journalise l'action.
    """
    audit_service = AuditService()
    
    # Journaliser la déconnexion
    audit_service.log_action(
        db=db,
        user_id=current_user.id,
        table_name="utilisateurs",
        record_id=current_user.id,
        action="LOGOUT",
        anciennes_valeurs={"statut": "connecté"},
        nouvelles_valeurs={"statut": "déconnecté", "ip": request.client.host}
    )
    
    logger.info(f"Déconnexion : {current_user.email}")
    
    return LogoutResponse(message="Déconnexion réussie")


@router.get("/me", response_model=UserAuthResponse)
def get_current_user_info(
    current_user: Utilisateur = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """
    Retourne les informations de l'utilisateur connecté.
    Endpoint utile pour vérifier l'état de la session côté client.
    """
    # ✅ Récupération des rôles (méthode corrigée)
    roles: List[str] = AuthService.get_user_roles(db, current_user)
    
    return UserAuthResponse(
        id=current_user.id,
        email=current_user.email,
        nom=current_user.nom,
        post_nom=current_user.post_nom,
        prenom=current_user.prenom,
        telephone=current_user.telephone,
        roles=roles,
        est_actif=current_user.est_actif,
        last_login=current_user.last_login
    )


@router.put("/me/password", response_model=dict)
def change_password(
    request: ChangePasswordRequest,
    current_user: Utilisateur = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    """
    Permet à un utilisateur de changer son mot de passe.
    """
    from ...core.security import verify_password, get_password_hash
    
    # Vérifier l'ancien mot de passe
    if not verify_password(request.ancien_mot_de_passe, current_user.mot_de_passe):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="L'ancien mot de passe est incorrect"
        )
    
    # Hasher et mettre à jour le nouveau mot de passe
    current_user.mot_de_passe = get_password_hash(request.nouveau_mot_de_passe)
    db.add(current_user)
    db.commit()
    
    # Journaliser le changement
    audit_service = AuditService()
    audit_service.log_action(
        db=db,
        user_id=current_user.id,
        table_name="utilisateurs",
        record_id=current_user.id,
        action="PASSWORD_CHANGED",
        anciennes_valeurs=None,
        nouvelles_valeurs={"mot_de_passe": "****"}
    )
    
    logger.info(f"Mot de passe changé pour l'utilisateur {current_user.email}")
    
    return {"message": "Mot de passe mis à jour avec succès"}


@router.post("/forgot-password")
def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db)
) -> Any:
    """
    Demande de réinitialisation de mot de passe.
    """
    user = AuthService.get_user_by_email(db, request.email)
    
    # Toujours retourner le même message pour éviter l'énumération d'utilisateurs
    if user and user.est_actif:
        logger.info(f"Demande de réinitialisation pour : {request.email}")
        # TODO: Implémenter l'envoi d'email avec token de réinitialisation
    
    return {
        "message": "Si un compte existe avec cet email, vous recevrez un lien de réinitialisation"
    }


@router.post("/reset-password")
def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
) -> Any:
    """
    Réinitialisation du mot de passe avec un token.
    """
    # TODO: Implémenter la logique complète de réinitialisation
    return {"message": "Fonctionnalité en cours de développement"}