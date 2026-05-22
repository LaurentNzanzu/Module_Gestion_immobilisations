from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import Optional, Dict, Any, List
from datetime import datetime
import logging

from ..models.audit_log import AuditLog
from ..models.utilisateur import Utilisateur

logger = logging.getLogger(__name__)

class AuditService:
    def __init__(self, db: Session):
        self.db = db

    def log_action(
        self,
        user_id: Optional[int],
        table_name: str,
        record_id: Optional[int],
        action: str,
        anciennes_valeurs: Optional[Dict[str, Any]] = None,
        nouvelles_valeurs: Optional[Dict[str, Any]] = None,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None
    ) -> AuditLog:
        log = AuditLog(
            id_utilisateur=user_id,
            table_concernee=table_name,
            id_enregistrement=record_id,
            action=action,
            anciennes_valeurs=anciennes_valeurs,
            nouvelles_valeurs=nouvelles_valeurs,
            adresse_ip=ip_address,
            user_agent=user_agent
        )
        self.db.add(log)
        self.db.commit()
        self.db.refresh(log)
        logger.info(f"Audit: {action} on {table_name}#{record_id} by user#{user_id}")
        return log

    def get_logs(
        self,
        utilisateur_id: Optional[int] = None,
        table: Optional[str] = None,
        action: Optional[str] = None,
        date_debut: Optional[datetime] = None,
        date_fin: Optional[datetime] = None,
        page: int = 1,
        page_size: int = 50
    ) -> tuple[List[AuditLog], int]:
        query = self.db.query(AuditLog)

        if utilisateur_id:
            query = query.filter(AuditLog.id_utilisateur == utilisateur_id)
        if table:
            query = query.filter(AuditLog.table_concernee == table)
        if action:
            query = query.filter(AuditLog.action == action)
        if date_debut:
            query = query.filter(AuditLog.date_action >= date_debut)
        if date_fin:
            query = query.filter(AuditLog.date_action <= date_fin)

        total = query.count()
        offset = (page - 1) * page_size
        items = query.order_by(AuditLog.date_action.desc()).offset(offset).limit(page_size).all()

        return items, total

    def get_user_history(self, user_id: int, limit: int = 100) -> List[AuditLog]:
        return self.db.query(AuditLog).filter(
            AuditLog.id_utilisateur == user_id
        ).order_by(AuditLog.date_action.desc()).limit(limit).all()

    def get_record_history(self, table_name: str, record_id: int, limit: int = 50) -> List[AuditLog]:
        return self.db.query(AuditLog).filter(
            AuditLog.table_concernee == table_name,
            AuditLog.id_enregistrement == record_id
        ).order_by(AuditLog.date_action.desc()).limit(limit).all()