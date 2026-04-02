-- Table mère biens
CREATE TABLE biens (
    id_bien SERIAL PRIMARY KEY,
    qr_code VARCHAR(100) UNIQUE NOT NULL,
    date_acquisition DATE NOT NULL,
    prix_acquisition DECIMAL(10, 2) NOT NULL,
    etat VARCHAR(50) NOT NULL DEFAULT 'neuf',
    localisation VARCHAR(200),
    description TEXT,
    image VARCHAR(500),
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    type_bien VARCHAR(50) NOT NULL,
    CONSTRAINT chk_etat_bien CHECK (etat IN ('neuf', 'bon', 'usage', 'panne', 'reforme', 'maintenance'))
);

CREATE INDEX idx_biens_qr_code ON biens(qr_code);
CREATE INDEX idx_biens_type ON biens(type_bien);
CREATE INDEX idx_biens_etat ON biens(etat);

-- Table véhicules
CREATE TABLE vehicules (
    id_bien INTEGER PRIMARY KEY REFERENCES biens(id_bien) ON DELETE CASCADE,
    type_vehicule VARCHAR(100),
    marque VARCHAR(100) NOT NULL,
    modele VARCHAR(100) NOT NULL,
    immatriculation VARCHAR(50) UNIQUE NOT NULL,
    poids DECIMAL(8, 2),
    dimension VARCHAR(100),
    type_carburant VARCHAR(50),
    consommation_carburant DECIMAL(5, 2),
    consommation_huile DECIMAL(5, 2),
    type_propulsion VARCHAR(50)
);

CREATE INDEX idx_vehicules_immatriculation ON vehicules(immatriculation);

-- Table machines
CREATE TABLE machines (
    id_bien INTEGER PRIMARY KEY REFERENCES biens(id_bien) ON DELETE CASCADE,
    numero_serie VARCHAR(100) UNIQUE NOT NULL,
    fabricant VARCHAR(100) NOT NULL,
    modele VARCHAR(100) NOT NULL,
    puissance DECIMAL(10, 2),
    type_alimentation VARCHAR(50),
    tension_normal VARCHAR(50),
    service_affecte VARCHAR(200),
    responsable VARCHAR(100),
    consommation_elec DECIMAL(10, 2),
    frequence_maintenance VARCHAR(50)
);

CREATE INDEX idx_machines_numero_serie ON machines(numero_serie);

-- Table ordinateurs
CREATE TABLE ordinateurs (
    id_bien INTEGER PRIMARY KEY REFERENCES biens(id_bien) ON DELETE CASCADE,
    marque VARCHAR(100) NOT NULL,
    modele VARCHAR(100) NOT NULL,
    processeur VARCHAR(100),
    ram VARCHAR(50),
    stockage VARCHAR(100),
    adresse_ip VARCHAR(50),
    utilisateur_affecte VARCHAR(100)
);

CREATE INDEX idx_ordinateurs_ip ON ordinateurs(adresse_ip);

-- Insertion de données de test
INSERT INTO biens (qr_code, date_acquisition, prix_acquisition, etat, localisation, description, type_bien) VALUES
('QR-VEH-001', '2024-01-15', 25000.00, 'bon', 'Parking A', 'Véhicule de service', 'vehicule'),
('QR-MAC-001', '2023-06-20', 15000.00, 'usage', 'Atelier Production', 'Machine de découpe', 'machine'),
('QR-ORD-001', '2025-03-10', 1200.00, 'neuf', 'Bureau IT', 'Ordinateur portable', 'ordinateur');

INSERT INTO vehicules (id_bien, type_vehicule, marque, modele, immatriculation, poids, type_carburant, consommation_carburant, type_propulsion) VALUES
(1, 'Voiture', 'Toyota', 'Corolla', 'AB-123-CD', 1200.5, 'Essence', 6.5, '4x2');

INSERT INTO machines (id_bien, numero_serie, fabricant, modele, puissance, type_alimentation, tension_normal, service_affecte, responsable, frequence_maintenance) VALUES
(2, 'SN-2023-001', 'Siemens', 'Cutter Pro', 50.0, 'Electrique', '380V', 'Production', 'Jean Dupont', 'Hebdomadaire');

INSERT INTO ordinateurs (id_bien, marque, modele, processeur, ram, stockage, adresse_ip, utilisateur_affecte) VALUES
(3, 'Dell', 'Latitude 5420', 'Intel i7', '16GB', '512GB SSD', '192.168.1.100', 'Marie Martin');