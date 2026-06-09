import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from sqlalchemy.orm import Session
from typing import List, Optional, Union
from datetime import datetime, timezone
from ..models.notification import Notification, TypeNotificationEnum, notification_user
from ..models.utilisateur import Utilisateur
from ..models.role import Role
from ..core.config import settings

logger = logging.getLogger(__name__)

class NotificationService:
    def __init__(self, db: Session):
        self.db = db
    
    def envoyer_notification(
        self, 
        ids_destinataires: Union[int, List[int]],  # ✅ Accepte int ou List[int]
        type_notif: TypeNotificationEnum,
        titre: str, 
        contenu: str, 
        lien: Optional[str] = None
    ) -> Notification:
        """
        Envoie une notification à un ou plusieurs utilisateurs.
        Une seule notification en base, liée à plusieurs utilisateurs.
        """
        # ✅ Conversion automatique en liste si un seul ID est passé
        if isinstance(ids_destinataires, int):
            ids_destinataires = [ids_destinataires]
        
        if not ids_destinataires:
            logger.warning("Aucun destinataire pour la notification")
            return None
        
        # 1. Créer une seule notification
        notif = Notification(
            type_notification=type_notif,
            titre=titre,
            contenu=contenu,
            lien_action=lien,
            date_creation=datetime.now(timezone.utc)
        )
        self.db.add(notif)
        self.db.flush()  # Pour obtenir l'ID
        
        # 2. Lier la notification aux destinataires
        for id_dest in ids_destinataires:
            self.db.execute(
                notification_user.insert().values(
                    id_notification=notif.id_notification,
                    id_utilisateur=id_dest,
                    est_lu=False,
                    date_lecture=None
                )
            )
        
        self.db.commit()
        self.db.refresh(notif)
        
        # 3. Envoi email (non bloquant)
        for id_dest in ids_destinataires:
            self._envoyer_email(id_dest, titre, contenu, lien)
        
        logger.info(f"Notification '{titre}' envoyée à {len(ids_destinataires)} destinataire(s)")
        return notif
    
    def envoyer_notification_par_role(
        self,
        role_nom: str,
        type_notif: TypeNotificationEnum,
        titre: str,
        contenu: str,
        lien: Optional[str] = None
    ) -> Optional[Notification]:
        """Envoie une notification à tous les utilisateurs d'un rôle donné"""
        users = self.db.query(Utilisateur).join(Role).filter(Role.nom == role_nom.upper()).all()
        if not users:
            logger.warning(f"Aucun utilisateur trouvé pour le rôle {role_nom}")
            return None
        
        ids_destinataires = [user.id for user in users]
        return self.envoyer_notification(ids_destinataires, type_notif, titre, contenu, lien)
    
    def _envoyer_email(self, id_destinataire: int, titre: str, contenu: str, lien: Optional[str]):
        """Envoi d'email (non bloquant)"""
        if not all([settings.SMTP_USER, settings.SMTP_PASSWORD, settings.MAIL_FROM]):
            logger.debug("SMTP non configuré.")
            return

        try:
            user = self.db.query(Utilisateur).filter(Utilisateur.id == id_destinataire).first()
            if not user or not user.email:
                return

            msg = MIMEMultipart()
            msg["From"] = settings.MAIL_FROM
            msg["To"] = user.email
            msg["Subject"] = f"[OKAPI] {titre}"
            
            body = f"{contenu}\n\nPour plus de détails, consultez votre tableau de bord."
            if lien:
                body += f"\n🔗 Lien direct: {lien}"
                
            msg.attach(MIMEText(body, "plain", "utf-8"))

            with smtplib.SMTP(settings.SMTP_SERVER, settings.SMTP_PORT) as server:
                server.starttls()
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.send_message(msg)
            logger.info(f"Email envoyé à {user.email}")
        except Exception as e:
            logger.error(f"Échec envoi email SMTP: {e}")
    
    def get_non_lues_count(self, id_utilisateur: int) -> int:
        """Compte les notifications non lues pour un utilisateur"""
        result = self.db.execute(
            notification_user.select().where(
                notification_user.c.id_utilisateur == id_utilisateur,
                notification_user.c.est_lu == False
            )
        )
        return len(list(result))
    
    def get_notifications_by_user(self, id_utilisateur: int, limit: int = 50) -> List[Notification]:
        """Récupère les notifications d'un utilisateur"""
        result = self.db.execute(
            notification_user.select()
            .where(notification_user.c.id_utilisateur == id_utilisateur)
            .order_by(notification_user.c.date_lecture.desc().nullsfirst())
            .limit(limit)
        )
        notification_ids = [row.id_notification for row in result]
        
        return self.db.query(Notification).filter(
            Notification.id_notification.in_(notification_ids)
        ).order_by(Notification.date_creation.desc()).all()
    
    def get_all_notifications_for_admin(self, limit: int = 100) -> List[Notification]:
        """Récupère toutes les notifications (pour ADMIN/DG)"""
        return self.db.query(Notification).order_by(
            Notification.date_creation.desc()
        ).limit(limit).all()
    
    def marquer_comme_lue(self, id_notification: int, id_utilisateur: int) -> bool:
        """Marque une notification comme lue pour un utilisateur spécifique"""
        result = self.db.execute(
            notification_user.update()
            .where(
                notification_user.c.id_notification == id_notification,
                notification_user.c.id_utilisateur == id_utilisateur
            )
            .values(est_lu=True, date_lecture=datetime.now(timezone.utc))
        )
        self.db.commit()
        return result.rowcount > 0
    
    def marquer_tout_comme_lu(self, id_utilisateur: int) -> int:
        """Marque toutes les notifications d'un utilisateur comme lues"""
        result = self.db.execute(
            notification_user.update()
            .where(
                notification_user.c.id_utilisateur == id_utilisateur,
                notification_user.c.est_lu == False
            )
            .values(est_lu=True, date_lecture=datetime.now(timezone.utc))
        )
        self.db.commit()
        return result.rowcount
    
    def get_historique(self, id_utilisateur: int, limit: int = 50) -> List[Notification]:
        return self.get_notifications_by_user(id_utilisateur, limit)