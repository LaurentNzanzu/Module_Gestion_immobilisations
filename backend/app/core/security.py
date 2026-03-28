# -*- coding: utf-8 -*-
"""
Module de sécurité : hachage des mots de passe et gestion des tokens JWT
"""
from datetime import datetime, timedelta
from typing import Optional, Union, Any
from jose import jwt, JWTError
from passlib.context import CryptContext
from .config import settings
import logging

logger = logging.getLogger(__name__)

# Configuration du hachage des mots de passe (bcrypt)
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


# === Gestion des mots de passe ===

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Vérifie si un mot de passe en clair correspond à un hash bcrypt.
    
    Args:
        plain_password: Mot de passe saisi par l'utilisateur
        hashed_password: Hash stocké en base de données
        
    Returns:
        bool: True si les mots de passe correspondent
    """
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except Exception as e:
        logger.error(f"Erreur lors de la vérification du mot de passe : {e}")
        return False


def get_password_hash(password: str) -> str:
    """
    Génère un hash bcrypt sécurisé pour un mot de passe.
    
    Args:
        password: Mot de passe en clair
        
    Returns:
        str: Hash bcrypt du mot de passe
    """
    try:
        return pwd_context.hash(password)
    except Exception as e:
        logger.error(f"Erreur lors du hachage du mot de passe : {e}")
        raise


# === Gestion des tokens JWT ===

def create_access_token(subject: Union[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """
    Crée un token d'accès JWT signé.
    
    Args:
        subject: ID de l'utilisateur (ou autre identifiant)
        expires_delta: Durée de validité du token (optionnel)
        
    Returns:
        str: Token JWT encodé
    """
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "type": "access"
    }
    
    encoded_jwt = jwt.encode(
        to_encode, 
        settings.SECRET_KEY, 
        algorithm=settings.ALGORITHM
    )
    
    logger.info(f"Token d'accès créé pour l'utilisateur {subject}")
    return encoded_jwt


def create_refresh_token(subject: Union[str, Any]) -> str:
    """
    Crée un token de rafraîchissement JWT (durée de vie plus longue).
    
    Args:
        subject: ID de l'utilisateur
        
    Returns:
        str: Refresh token JWT encodé
    """
    expire = datetime.utcnow() + timedelta(days=7)  # 7 jours
    
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "type": "refresh"
    }
    
    encoded_jwt = jwt.encode(
        to_encode,
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM
    )
    
    logger.info(f"Refresh token créé pour l'utilisateur {subject}")
    return encoded_jwt


def decode_token(token: str) -> dict:
    """
    Décode et vérifie un token JWT.
    
    Args:
        token: Token JWT à décoder
        
    Returns:
        dict: Payload du token décodé
        
    Raises:
        JWTError: Si le token est invalide ou expiré
    """
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM]
        )
        return payload
    except jwt.ExpiredSignatureError:
        logger.warning("Token JWT expiré")
        raise JWTError("Token expiré")
    except jwt.JWTError as e:
        logger.error(f"Erreur de décodage du token JWT : {e}")
        raise JWTError(f"Token invalide : {str(e)}")


def get_token_subject(token: str) -> Optional[str]:
    """
    Extrait l'identifiant de l'utilisateur (subject) depuis un token.
    
    Args:
        token: Token JWT
        
    Returns:
        str ou None: ID de l'utilisateur si le token est valide
    """
    try:
        payload = decode_token(token)
        return payload.get("sub")
    except JWTError:
        return None