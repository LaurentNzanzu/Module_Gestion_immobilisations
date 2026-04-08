# Gestion_des_immobilisations
Pour le cadre du travail de fin de cycle (projet tutore)

Guide d'installation 
#Premier jour 

#installation et teste
#ÉTAPE 1 : Créer le BACKEND (FastAPI)
1.Créer le dossier
mkdir gestion_immobilisation
cd gestion_immobilisation
mkdir backend
cd backend
#2.Créer environnement virtuel
python -m venv venv
Activer :
Windows :
venv\Scripts\activate
#3.Installer FastAPI
pip install fastapi uvicorn
#4. Créer fichier principal

Créer un fichier  main.py dans backend/app/main.py :

from fastapi import FastAPI

app = FastAPI()

@app.get("/")
def read_root():
    return {"message": "Backend fonctionne"}
#5.Lancer serveur
uvicorn app.main:app --reload

#Ouvre navigateur :

et lance http://127.0.0.1:8000

Résultat attendu :

{"message": "Backend fonctionne"}

/////////////////////////////////////cote frontend/////////////////////
Initialiser le projet frontend avec Vite
/////////////////////////////////////////////
# Dans le dossier frontend
cd frontend
npm create vite@latest . -- --template react



Commandes d'installation et démarrage
/////////////////////////////////////
# Installation des dépendances frontend
cd frontend
npm install

# Lancer le serveur de développement Vite
npm run dev



# 2 eme jour


# 1 Creer le fichier dans  backend/app/core/config.py<-

2 Contenu de backend/.env :


# 3 Créez le fichier database.py dans backend/app/core/
Contenu de backend/app/core/database.py :


# 4  Modifiez ou créez backend/app/main.py
Contenu minimal de backend/app/main.py 


# Assurez-vous que le venv est activé
.\venv\Scripts\activate

# Lancez le serveur avec rechargement automatique
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

#installation de qr code
pip install qrcode


#Pour today je modifier la base de donnees 
-- Supprimer les données existantes
DELETE FROM role_permissions;
DELETE FROM dashboard_widgets;
DELETE FROM utilisateurs;
DELETE FROM permissions;
DELETE FROM roles;

pour today 
npm install @mui/material @mui/icons-material @emotion/react @emotion/styled

# installation du bibl pour le qr code du cote du backend
(venv) PS C:\Users\Laurent\OneDrive\Documents\TEAM 719\gestion-immobilisations\backend> pip install qrcode[pil] opencv-python pyzbar
>>

# installation du biblo du cote du frontend
npm install html5-qrcode

