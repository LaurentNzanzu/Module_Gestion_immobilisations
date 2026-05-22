import smtplib
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime, timezone

from ..models.notification import Notification, TypeNotificationEnum
from ..models.utilisateur import Utilisateur
from ..core.config import settings

logger = logging.getLogger(__name__)

class NotificationService:
    def __init__(self, db: Session):
        self.db = db

    def envoyer_notification(self, id_destinataire: int, type_notif: TypeNotificationEnum,
                             titre: str, contenu: str, lien: Optional[str] = None) -> Notification:
        # 1. Enregistrement en base
        notif = Notification(
            id_utilisateur=id_destinataire,
            type_notification=type_notif,
            titre=titre,
            contenu=contenu,
            lien_action=lien,
            est_lu=False,
            date_creation=datetime.now(timezone.utc)
        )
        self.db.add(notif)
        self.db.commit()
        self.db.refresh(notif)

        # 2. Envoi Email (Try/Except pour ne jamais bloquer l'app)
        self._envoyer_email(id_destinataire, titre, contenu, lien)
        return notif

    def _envoyer_email(self, id_destinataire: int, titre: str, contenu: str, lien: Optional[str]):
        if not all([settings.SMTP_USER, settings.SMTP_PASSWORD, settings.MAIL_FROM]):
            logger.debug("SMTP non configuré. Notification DB créée uniquement.")
            return

        try:
            user = self.db.query(Utilisateur).filter(Utilisateur.id == id_destinataire).first()
            if not user or not user.email:
                return

            msg = MIMEMultipart()
            msg["From"] = settings.MAIL_FROM
            msg["To"] = user.email
            msg["Subject"] = f"[Gestion Biens] {titre}"
            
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
        # ✅ CORRECTION : Notification.id_utilisateur au lieu de Notification.id
        return self.db.query(Notification).filter(
            Notification.id_utilisateur == id_utilisateur,
            Notification.est_lu == False
        ).count()

    def marquer_comme_lue(self, id_notification: int, id_utilisateur: int) -> Optional[Notification]:
        # ✅ CORRECTION : id_utilisateur au lieu de id
        notif = self.db.query(Notification).filter(
            Notification.id_notification == id_notification,
            Notification.id_utilisateur == id_utilisateur
        ).first()
        if notif:
            notif.est_lu = True
            self.db.commit()
            self.db.refresh(notif)
        return notif

    def marquer_tout_comme_lu(self, id_utilisateur: int) -> int:
        # ✅ CORRECTION : Notification.id_utilisateur au lieu de Notification.id
        count = self.db.query(Notification).filter(
            Notification.id_utilisateur == id_utilisateur,
            Notification.est_lu == False
        ).update({"est_lu": True}, synchronize_session=False)
        self.db.commit()
        return count

    def get_historique(self, id_utilisateur: int, limit: int = 50) -> List[Notification]:
        # ✅ CORRECTION : Notification.id_utilisateur au lieu de Notification.id
        return self.db.query(Notification).filter(
            Notification.id_utilisateur == id_utilisateur
        ).order_by(Notification.date_creation.desc()).limit(limit).all()