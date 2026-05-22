from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Any, Optional
import secrets
import logging

from ...core.database import get_db
from ...schemas.auth import (
    LoginRequest, LoginResponse, LogoutResponse,
    RefreshTokenRequest, ChangePasswordRequest,
    ForgotPasswordRequest, ResetPasswordRequest,
    Token, UserAuthResponse, PasswordResetResponse
)
from ...services.auth_service import AuthService
from ...services.audit_service import AuditService
from ...api.dependencies import get_current_user
from ...models.utilisateur import Utilisateur
from ...core.security import get_password_hash, decode_token, create_access_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentification"])

reset_tokens = {}


@router.post("/login", response_model=LoginResponse, status_code=status.HTTP_200_OK)
def login(
    request: Request,
    email: str,
    mot_de_passe: str,
    db: Session = Depends(get_db)
) -> Any:
    # ✅ CORRECTION : Passer db à AuditService
    audit_service = AuditService(db)
    user = AuthService.authenticate_user(db, email, mot_de_passe)

    if not user:
        audit_service.log_action(
            db=db, user_id=None, table_name="utilisateurs", record_id=None,
            action="LOGIN_FAILED", anciennes_valeurs=None,
            nouvelles_valeurs={"email_tente": email, "ip": request.client.host}
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
            headers={"WWW-Authenticate": "Bearer"},
        )

    tokens = AuthService.create_tokens(user.id)
    AuthService.update_last_login(db, user, audit_service)
    roles = AuthService.get_user_roles(db, user)

    user_response = UserAuthResponse(
        id=user.id, email=user.email, nom=user.nom, post_nom=user.post_nom,
        prenom=user.prenom, telephone=user.telephone, roles=roles,
        est_actif=user.est_actif, last_login=user.last_login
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


@router.post("/refresh", response_model=Token)
def refresh_token(
    refresh_token: str,
    db: Session = Depends(get_db)
) -> Any:
    try:
        payload = decode_token(refresh_token)
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalide")
        
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalide")
        
        user = db.query(Utilisateur).filter(Utilisateur.id == int(user_id)).first()
        if not user or not user.est_actif:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Utilisateur invalide ou désactivé")
        
        new_access_token = create_access_token(user.id)
        
        return Token(
            access_token=new_access_token,
            refresh_token=refresh_token,
            token_type="bearer",
            expires_in=30
        )
    except Exception as e:
        logger.error(f"Erreur refresh token: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token invalide ou expiré"
        )


@router.post("/logout", response_model=LogoutResponse, status_code=status.HTTP_200_OK)
def logout(
    current_user: Utilisateur = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    # ✅ Optionnel : Loguer la déconnexion
    audit_service = AuditService(db)
    audit_service.log_action(
        db=db, user_id=current_user.id, table_name="utilisateurs",
        record_id=current_user.id, action="LOGOUT",
        anciennes_valeurs=None, nouvelles_valeurs=None
    )
    logger.info(f"Déconnexion : {current_user.email}")
    return LogoutResponse(message="Déconnexion réussie")


@router.get("/me", response_model=UserAuthResponse)
def get_current_user_info(
    current_user: Utilisateur = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    roles = AuthService.get_user_roles(db, current_user)
    return UserAuthResponse(
        id=current_user.id, email=current_user.email, nom=current_user.nom,
        post_nom=current_user.post_nom, prenom=current_user.prenom,
        telephone=current_user.telephone, roles=roles,
        est_actif=current_user.est_actif, last_login=current_user.last_login
    )


@router.put("/me/password", response_model=dict)
def change_password(
    request: ChangePasswordRequest,
    current_user: Utilisateur = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Any:
    from ...core.security import verify_password
    if not verify_password(request.ancien_mot_de_passe, current_user.mot_de_passe):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="L'ancien mot de passe est incorrect")
    
    current_user.mot_de_passe = get_password_hash(request.nouveau_mot_de_passe)
    db.commit()
    
    # ✅ CORRECTION : Passer db à AuditService
    audit_service = AuditService(db)
    audit_service.log_action(
        db=db, user_id=current_user.id, table_name="utilisateurs",
        record_id=current_user.id, action="PASSWORD_CHANGED",
        anciennes_valeurs=None, nouvelles_valeurs={"mot_de_passe": "****"}
    )
    
    logger.info(f"Mot de passe changé pour l'utilisateur {current_user.email}")
    return {"message": "Mot de passe mis à jour avec succès"}


@router.post("/forgot-password", response_model=PasswordResetResponse)
async def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    user = db.query(Utilisateur).filter(Utilisateur.email == request.email).first()
    if not user or not user.est_actif:
        return PasswordResetResponse(message="Si un compte correspond, un lien a été envoyé.")

    token = secrets.token_urlsafe(32)
    reset_tokens[token] = {
        "user_id": user.id,
        "email": user.email,
        "expires_at": datetime.utcnow() + timedelta(hours=1)
    }

    reset_link = f"http://localhost:3000/reset-password?token={token}"
    
    # ✅ CORRECTION : Passer db à AuditService
    audit_service = AuditService(db)
    audit_service.log_action(
        db=db, user_id=user.id, table_name="utilisateurs", record_id=user.id,
        action="PASSWORD_RESET_REQUESTED", anciennes_valeurs=None,
        nouvelles_valeurs={"email": user.email}
    )
    logger.info(f"Token de réinitialisation généré pour: {user.email}")
    return PasswordResetResponse(message="Si un compte correspond, un lien a été envoyé.", token=reset_link)


@router.post("/reset-password", response_model=PasswordResetResponse)
async def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    token_data = reset_tokens.get(request.token)
    if not token_data or datetime.utcnow() > token_data["expires_at"]:
        if token_data:
            del reset_tokens[request.token]
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Token invalide ou expiré")

    user = db.query(Utilisateur).filter(Utilisateur.id == token_data["user_id"]).first()
    if not user:
        del reset_tokens[request.token]
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Utilisateur non trouvé")

    user.mot_de_passe = get_password_hash(request.nouveau_mot_de_passe)
    db.commit()
    del reset_tokens[request.token]
    
    # ✅ CORRECTION : Passer db à AuditService
    audit_service = AuditService(db)
    audit_service.log_action(
        db=db, user_id=user.id, table_name="utilisateurs", record_id=user.id,
        action="PASSWORD_RESET_COMPLETED", anciennes_valeurs=None, nouvelles_valeurs=None
    )
    logger.info(f"Mot de passe réinitialisé pour: {user.email}")
    return PasswordResetResponse(message="Mot de passe réinitialisé avec succès")


@router.get("/verify-token/{token}")
async def verify_token(token: str):
    token_data = reset_tokens.get(token)
    if not token_data or datetime.utcnow() > token_data["expires_at"]:
        if token_data:
            del reset_tokens[token]
        return {"valid": False}
    return {"valid": True}