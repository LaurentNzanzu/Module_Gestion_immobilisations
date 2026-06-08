// frontend/src/components/prints/PrintFicheBien.jsx
import React, { forwardRef } from 'react';
import PrintHeader from '../common/PrintHeader';
import PrintFooter from '../common/PrintFooter';

const PrintFicheBien = forwardRef(({ bien = {}, composants = [] }, ref) => {
  const formatPrice = (price) => {
    if (!price) return '0';
    return price.toLocaleString('fr-FR');
  };

  const formatDate = (date) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('fr-FR');
  };

  const hasValue = (value) => {
    return value !== null && value !== undefined && value !== '' && value !== '-';
  };

  const getTypeLabel = (type) => {
    const labels = {
      'vehicule': '🚗 Véhicule',
      'machine': '🏭 Machine',
      'ordinateur': '💻 Ordinateur'
    };
    return labels[type] || type || 'Non défini';
  };

  const getEtatLabel = (etat) => {
    const labels = {
      'NEUF': 'Neuf',
      'BON': 'Bon état',
      'USAGE': 'En usage',
      'PANNE': 'En panne',
      'REFORME': 'Réformé',
      'MAINTENANCE': 'En maintenance'
    };
    return labels[etat] || etat || 'Non défini';
  };

  // Vérifier si les données sont valides
  if (!bien || Object.keys(bien).length === 0) {
    return (
      <div ref={ref} className="print-fiche-bien p-5">
        <div className="text-center py-10">
          <p className="text-red-500">Erreur : Données du bien manquantes pour l'impression</p>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="print-fiche-bien p-5" style={{ fontFamily: 'Arial, sans-serif', fontSize: '12px' }}>
      <PrintHeader 
        title="FICHE D'IMMOBILISATION"
        subtitle={`${getTypeLabel(bien?.type_bien)} • ${bien?.marque || bien?.fabricant || ''} ${bien?.modele || ''}`}
        documentRef={bien?.qr_code}
      />

      {/* Section identification - uniquement les champs remplis */}
      <div className="mb-5">
        <h3 className="bg-green-700 text-white px-3 py-1.5 text-xs rounded-md m-0 mb-3">1. IDENTIFICATION DU BIEN</h3>
        <table className="w-full text-xs border-collapse">
          <tbody>
            <tr className="border-b border-gray-100">
              <td className="w-1/3 py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Type :</td>
              <td className="w-2/3 py-1.5 px-2">{getTypeLabel(bien?.type_bien)}</td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">État :</td>
              <td className="py-1.5 px-2">{getEtatLabel(bien?.etat)}</td>
            </tr>
            {hasValue(bien?.marque || bien?.fabricant) && (
              <tr className="border-b border-gray-100">
                <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Marque / Fabricant :</td>
                <td className="py-1.5 px-2">{bien?.marque || bien?.fabricant}</td>
              </tr>
            )}
            {hasValue(bien?.modele) && (
              <tr className="border-b border-gray-100">
                <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Modèle :</td>
                <td className="py-1.5 px-2">{bien?.modele}</td>
              </tr>
            )}
            {hasValue(bien?.numero_serie || bien?.immatriculation) && (
              <tr className="border-b border-gray-100">
                <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">N° Série / Immatriculation :</td>
                <td className="py-1.5 px-2 font-mono">{bien?.numero_serie || bien?.immatriculation}</td>
              </tr>
            )}
            {hasValue(bien?.qr_code) && (
              <tr className="border-b border-gray-100">
                <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">QR Code :</td>
                <td className="py-1.5 px-2 font-mono">{bien?.qr_code}</td>
              </tr>
            )}
            {hasValue(bien?.localisation) && (
              <tr className="border-b border-gray-100">
                <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Localisation :</td>
                <td className="py-1.5 px-2">{bien?.localisation}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Section acquisition */}
      <div className="mb-5">
        <h3 className="bg-green-700 text-white px-3 py-1.5 text-xs rounded-md m-0 mb-3">2. INFORMATIONS D'ACQUISITION</h3>
        <table className="w-full text-xs border-collapse">
          <tbody>
            <tr className="border-b border-gray-100">
              <td className="w-1/3 py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Date d'acquisition :</td>
              <td className="w-2/3 py-1.5 px-2">{formatDate(bien?.date_acquisition)}</td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Prix d'acquisition :</td>
              <td className="py-1.5 px-2 font-bold text-green-700">{formatPrice(bien?.prix_acquisition)} FCFA</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Section caractéristiques spécifiques - uniquement si des données existent */}
      {bien.type_bien === 'vehicule' && (
        <div className="mb-5">
          <h3 className="bg-green-700 text-white px-3 py-1.5 text-xs rounded-md m-0 mb-3">3. CARACTÉRISTIQUES VÉHICULE</h3>
          <table className="w-full text-xs border-collapse">
            <tbody>
              {hasValue(bien.type_vehicule) && (
                <tr className="border-b border-gray-100">
                  <td className="w-1/3 py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Type véhicule :</td>
                  <td className="w-2/3 py-1.5 px-2">{bien.type_vehicule}</td>
                </tr>
              )}
              {hasValue(bien.immatriculation) && (
                <tr className="border-b border-gray-100">
                  <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Immatriculation :</td>
                  <td className="py-1.5 px-2">{bien.immatriculation}</td>
                </tr>
              )}
              {hasValue(bien.type_de_carburant) && (
                <tr className="border-b border-gray-100">
                  <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Carburant :</td>
                  <td className="py-1.5 px-2">{bien.type_de_carburant}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {bien.type_bien === 'machine' && (
        <div className="mb-5">
          <h3 className="bg-green-700 text-white px-3 py-1.5 text-xs rounded-md m-0 mb-3">3. CARACTÉRISTIQUES MACHINE</h3>
          <table className="w-full text-xs border-collapse">
            <tbody>
              {hasValue(bien.fabricant) && (
                <tr className="border-b border-gray-100">
                  <td className="w-1/3 py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Fabricant :</td>
                  <td className="w-2/3 py-1.5 px-2">{bien.fabricant}</td>
                </tr>
              )}
              {hasValue(bien.numero_serie) && (
                <tr className="border-b border-gray-100">
                  <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">N° de série :</td>
                  <td className="py-1.5 px-2">{bien.numero_serie}</td>
                </tr>
              )}
              {hasValue(bien.puissance) && (
                <tr className="border-b border-gray-100">
                  <td className="py-1.5 px-2 font-bold text-gray-600 bg-gray-50">Puissance :</td>
                  <td className="py-1.5 px-2">{bien.puissance} kW</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <PrintFooter />
    </div>
  );
});

PrintFicheBien.displayName = 'PrintFicheBien';

export default PrintFicheBien;