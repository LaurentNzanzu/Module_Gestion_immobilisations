import qrcode
from io import BytesIO
import base64
from typing import Optional
import os

class QRCodeService:
    @staticmethod
    def generate_qr_code(data: str, bien_id: int) -> str:
        """
        Génère un QR code pour un bien
        Retourne le QR code en base64
        """
        # Créer le QR code
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_L,
            box_size=10,
            border=4,
        )
        qr.add_data(data)
        qr.make(fit=True)
        
        # Créer l'image
        img = qr.make_image(fill_color="black", back_color="white")
        
        # Sauvegarder dans un buffer
        buffer = BytesIO()
        img.save(buffer, format="PNG")
        buffer.seek(0)
        
        # Encoder en base64
        img_base64 = base64.b64encode(buffer.getvalue()).decode()
        
        return f"data:image/png;base64,{img_base64}"
    
    @staticmethod
    def save_qr_code_image(data: str, filepath: str) -> bool:
        """
        Sauvegarde un QR code dans un fichier
        """
        try:
            qr = qrcode.QRCode(
                version=1,
                error_correction=qrcode.constants.ERROR_CORRECT_L,
                box_size=10,
                border=4,
            )
            qr.add_data(data)
            qr.make(fit=True)
            
            img = qr.make_image(fill_color="black", back_color="white")
            img.save(filepath)
            
            return True
        except Exception as e:
            print(f"Erreur génération QR code: {e}")
            return False
    
    @staticmethod
    def decode_qr_code(image_path: str) -> Optional[str]:
        """
        Décode un QR code à partir d'une image
        Nécessite: pip install opencv-python pyzbar
        """
        try:
            import cv2
            from pyzbar import pyzbar
            
            img = cv2.imread(image_path)
            decoded_objects = pyzbar.decode(img)
            
            for obj in decoded_objects:
                return obj.data.decode("utf-8")
            
            return None
        except Exception as e:
            print(f"Erreur décodage QR code: {e}")
            return None