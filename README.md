# Gestion des immobilisations – Application Full Stack

Application web de gestion d’immobilisations (biens, véhicules, machines, ordinateurs) avec génération de QR codes, authentification et gestion des rôles (RBAC).

## 🧱 Stack technique

- **Backend** : FastAPI, SQLAlchemy, PostgreSQL, Uvicorn
- **Frontend** : React (Vite), Material UI
- **Authentification** : JWT (python-jose), bcrypt
- **QR codes** : qrcode[pil], opencv-python, pyzbar

---

## 📋 Prérequis

Avant de commencer, installez les outils suivants :

- **Python 3.10+** – [Télécharger Python](https://www.python.org/downloads/)
- **Node.js 18+** – [Télécharger Node.js](https://nodejs.org/) (inclus npm)
- **PostgreSQL 14+** – [Télécharger PostgreSQL](https://www.postgresql.org/download/)
- **Git** – [Télécharger Git](https://git-scm.com/)

> ⚠️ Sur **Windows**, exécutez PowerShell ou l’invité de commandes en tant qu’administrateur si nécessaire.  
> Si vous rencontrez une erreur d’exécution de scripts PowerShell (`npm.ps1`), exécutez la commande suivante **une fois** :
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```

---

## 🚀 Étapes d’installation (pour un nouveau clone)

### 1. Cloner le dépôt

```bash
git clone https://github.com/votre-utilisateur/Gestion_des_immobilisations.git
cd Gestion_des_immobilisations
2. Backend – FastAPI
2.1. Créer et activer l’environnement virtuel
bash
cd backend
python -m venv venv
Windows : venv\Scripts\activate

macOS / Linux : source venv/bin/activate

2.2. Installer toutes les dépendances backend
bash
pip install -r requirements.txt
📦 Le fichier requirements.txt contient tous les packages nécessaires (FastAPI, SQLAlchemy, python-jose, qrcode, opencv, etc.).

2.3. Configurer la base de données PostgreSQL
Créez une base de données (par exemple gestion_immobilisations) dans PostgreSQL.

Créez un fichier .env à la racine du dossier backend avec le contenu suivant (adaptez les valeurs) :

env
APP_NAME="Gestion des Immobilisations"
DEBUG=True

# URL de connexion PostgreSQL
DATABASE_URL=postgresql://postgres:VOTRE_MOT_DE_PASSE@localhost:5432/gestion_immobilisations

# Origines autorisées pour CORS (frontend)
BACKEND_CORS_ORIGINS=["http://localhost:5173", "http://localhost:3000"]

# Clé secrète pour JWT (générez-en une aléatoire)
SECRET_KEY=votre_clé_secrète_très_longue_et_aléatoire
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
🔐 Générez une clé secrète : vous pouvez utiliser openssl rand -hex 32 (Linux/Mac) ou tout générateur en ligne.

2.4. Initialiser les rôles et l’utilisateur admin
bash
# Depuis le dossier backend, avec l’environnement virtuel activé
python scripts/seed_roles.py
python scripts/seed_users.py
Cela va créer automatiquement 5 rôles (ADMIN, DG, COMPTABLE, TECHNICIEN, CAISSE) et un utilisateur par rôle avec les identifiants suivants :

Rôle	Email	Mot de passe
ADMIN	admin@it.com	admin123
DG	dg@it.com	dg123
COMPTABLE	comptable@it.com	compta123
TECHNICIEN	technicien@it.com	tech123
CAISSE	caisse@it.com	caisse123
2.5. Démarrer le serveur backend
bash
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
Accéder à la documentation interactive : http://localhost:8000/docs

Tester l’état de l’API : http://localhost:8000/health

3. Frontend – React + Vite
3.1. Installer les dépendances frontend
bash
cd ../frontend   # depuis le dossier backend, remontez puis entrez dans frontend
npm install
3.2. Démarrer le serveur de développement
bash
npm run dev
Le frontend sera accessible à l’adresse : http://localhost:5173

🔗 Faire communiquer le frontend et le backend
Le frontend doit pointer vers l’API backend.
Créez un fichier .env dans le dossier frontend (ou modifiez le fichier de configuration existant) :

env
VITE_API_URL=http://localhost:8000
L’URL par défaut est souvent déjà définie dans le code. Vérifiez les appels API dans les services frontend.

🛠️ Commandes utiles quotidiennes
Action	Commande (depuis la racine du projet)
Activer l’environnement backend (Windows)	backend\venv\Scripts\activate
Lancer le backend	cd backend puis uvicorn app.main:app --reload
Lancer le frontend	cd frontend puis npm run dev
Réinitialiser les rôles / utilisateurs	python backend/scripts/seed_roles.py puis python backend/scripts/seed_users.py
Générer un nouveau requirements.txt	pip freeze > requirements.txt (dans l’environnement actif)
⚠️ Résolution d’erreurs fréquentes
ModuleNotFoundError: No module named 'sqlalchemy' ou pydantic_settings
→ Toutes les dépendances sont listées dans requirements.txt. Utilisez pip install -r requirements.txt (pas d’installation séparée).

Le backend ne démarre pas – erreur de base de données
Vérifiez que PostgreSQL est lancé.

Vérifiez l’URL DATABASE_URL dans le fichier .env.

Si le type etatbien ne contient pas les valeurs en majuscules, connectez-vous à PostgreSQL et exécutez :

sql
ALTER TYPE etatbien ADD VALUE IF NOT EXISTS 'NEUF';
ALTER TYPE etatbien ADD VALUE IF NOT EXISTS 'BON';
ALTER TYPE etatbien ADD VALUE IF NOT EXISTS 'USAGE';
ALTER TYPE etatbien ADD VALUE IF NOT EXISTS 'PANNE';
ALTER TYPE etatbien ADD VALUE IF NOT EXISTS 'REFORME';
ALTER TYPE etatbien ADD VALUE IF NOT EXISTS 'MAINTENANCE';
Erreur npm.ps1 cannot be loaded sur Windows
→ Exécutez une fois dans PowerShell (administrateur) :
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned

Le QR code ne s’affiche pas
→ Assurez-vous que qrcode[pil], opencv-python et pyzbar sont bien installés (ils sont dans requirements.txt).

📁 Structure du projet (aperçu)
text
Gestion_des_immobilisations/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── core/
│   │   ├── models/
│   │   └── main.py
│   ├── scripts/
│   │   ├── seed_roles.py
│   │   └── seed_users.py
│   ├── .env
│   ├── requirements.txt
│   └── venv/
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
└── README.md
🧑‍💻 Auteur
Projet réalisé dans le cadre du travail de fin de cycle (projet tutoré).

Bon développement ! 🚀

text

## ✅ Améliorations apportées

1. **Ordre logique** : du plus général (prérequis) au plus spécifique (lancement).
2. **Clarté des commandes** : chaque commande est précise, avec le bon répertoire.
3. **Fichier `.env`** : modèle explicite avec toutes les variables nécessaires (CORS, JWT, DB).
4. **Scripts d’initialisation** : mention claire de `seed_roles.py` et `seed_users.py`.
5. **Dépendances unifiées** : `pip install -r requirements.txt` suffit grâce au fichier mis à jour.
6. **Résolution d’erreurs** : les problèmes courants (PowerShell, types enum PostgreSQL) sont traités.
7. **Identifiants par défaut** : tableau récapitulatif des comptes de test.
8. **Structure du projet** : arborescence simplifiée pour se repérer.

Vous pouvez maintenant **remplacer le contenu de votre `README.md`** par celui-ci. Votre projet sera prêt à être partagé et exécuté en quelques minutes par n’importe quel développeur.

** les nouveaut ajout dans la base de donnees 
-- Ajouter tous les nouveaux types à l'enum
ALTER TYPE typenotificationenum ADD VALUE IF NOT EXISTS 'ALERTE_FIN_ECHANCE_MAINTENANCE';
ALTER TYPE typenotificationenum ADD VALUE IF NOT EXISTS 'ALERTE_VNC_ZERO';
ALTER TYPE typenotificationenum ADD VALUE IF NOT EXISTS 'RAPPEL_AMORTISSEMENT_MANQUANT';
ALTER TYPE typenotificationenum ADD VALUE IF NOT EXISTS 'DECISION_IA_HEALTH_SCORE';
ALTER TYPE typenotificationenum ADD VALUE IF NOT EXISTS 'DECISION_IA_STRATEGIQUE';
ALTER TYPE typenotificationenum ADD VALUE IF NOT EXISTS 'DECISION_IA_ACHAT';
ALTER TYPE typenotificationenum ADD VALUE IF NOT EXISTS 'MOUVEMENT_CREE';
ALTER TYPE typenotificationenum ADD VALUE IF NOT EXISTS 'AMORTISSEMENT_CALCULE';


//////////////////////////////////////////
-- 1. Créer la table de liaison
CREATE TABLE IF NOT EXISTS notification_user (
    id_notification INTEGER NOT NULL REFERENCES notifications(id_notification) ON DELETE CASCADE,
    id_utilisateur INTEGER NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
    est_lu BOOLEAN DEFAULT FALSE,
    date_lecture TIMESTAMP WITH TIME ZONE,
    PRIMARY KEY (id_notification, id_utilisateur)
);

-- 2. Migrer les données existantes
-- Pour chaque notification existante, ajouter une entrée dans notification_user
INSERT INTO notification_user (id_notification, id_utilisateur, est_lu, date_lecture)
SELECT 
    n.id_notification,
    n.id_utilisateur,
    n.est_lu,
    CASE WHEN n.est_lu THEN n.date_creation ELSE NULL END
FROM notifications n;

-- 3. Supprimer l'ancienne colonne id_utilisateur
ALTER TABLE notifications DROP COLUMN id_utilisateur;


# up date 