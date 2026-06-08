// frontend/src/components/prints/PrintInventaireBiens.jsx
import React, { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import PrintHeader from '../common/PrintHeader';
import PrintFooter from '../common/PrintFooter';

const PrintInventaireBiens = ({ biens, onClose }) => {
  const componentRef = useRef();

  const handlePrint = useReactToPrint({
    content: () => componentRef.current,
    pageStyle: `
      @media print {
        @page {
          size: A4;
          margin: 1.5cm;
        }
        body {
          margin: 0;
          padding: 0;
          font-family: 'Times New Roman', Arial, sans-serif;
        }
      }
    `,
    onAfterPrint: () => onClose && onClose()
  });

  // Calcul des totaux
  const totalValeur = biens.reduce((sum, b) => sum + (b.prix_acquisition || 0), 0);
  const totalBiens = biens.length;
  const parType = biens.reduce((acc, b) => {
    acc[b.type_bien] = (acc[b.type_bien] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="print-container">
      {/* Contenu à imprimer */}
      <div ref={componentRef} className="print-content">
        <PrintHeader 
          title="INVENTAIRE DES IMMOBILISATIONS"
          subtitle="État récapitulatif du patrimoine"
          date={new Date().toLocaleDateString('fr-FR')}
        />

        {/* Section récapitulative */}
        <div className="print-summary">
          <table className="print-summary-table">
            <thead>
              <tr>
                <th>Indicateur</th>
                <th>Valeur</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Nombre total d'immobilisations</td><td className="text-right">{totalBiens}</td></tr>
              <tr><td>Valeur totale d'acquisition</td><td className="text-right">{totalValeur.toLocaleString()} FCFA</td></tr>
              <tr><td>Véhicules</td><td className="text-right">{parType.vehicule || 0}</td></tr>
              <tr><td>Machines</td><td className="text-right">{parType.machine || 0}</td></tr>
              <tr><td>Ordinateurs</td><td className="text-right">{parType.ordinateur || 0}</td></tr>
            </tbody>
          </table>
        </div>

        {/* Tableau des biens */}
        <table className="print-table">
          <thead>
            <tr className="print-table-header">
              <th>N°</th>
              <th>Type</th>
              <th>Désignation</th>
              <th>N° Série</th>
              <th>Date acq.</th>
              <th>Valeur (FCFA)</th>
              <th>État</th>
              <th>Localisation</th>
            </tr>
          </thead>
          <tbody>
            {biens.map((bien, idx) => (
              <tr key={bien.id_bien || bien.id} className="print-table-row">
                <td className="text-center">{idx + 1}</td>
                <td className="text-center">
                  {bien.type_bien === 'vehicule' ? '🚗 Véhicule' : 
                   bien.type_bien === 'machine' ? '🏭 Machine' : 
                   bien.type_bien === 'ordinateur' ? '💻 Ordinateur' : bien.type_bien}
                </td>
                <td>{bien.marque || bien.fabricant} {bien.modele}</td>
                <td className="font-mono text-xs">{bien.numero_serie || bien.immatriculation || '-'}</td>
                <td className="text-center">{bien.date_acquisition ? new Date(bien.date_acquisition).toLocaleDateString('fr-FR') : '-'}</td>
                <td className="text-right">{(bien.prix_acquisition || 0).toLocaleString()}</td>
                <td className="text-center">
                  <span className={`status-badge status-${bien.etat?.toLowerCase()}`}>
                    {bien.etat === 'NEUF' ? 'Neuf' :
                     bien.etat === 'BON' ? 'Bon état' :
                     bien.etat === 'USAGE' ? 'En usage' :
                     bien.etat === 'PANNE' ? 'En panne' :
                     bien.etat === 'MAINTENANCE' ? 'En maintenance' : bien.etat}
                  </span>
                </td>
                <td>{bien.localisation || '-'}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="print-table-footer">
              <td colSpan="5" className="text-right font-bold">TOTAL GÉNÉRAL</td>
              <td className="text-right font-bold">{totalValeur.toLocaleString()} FCFA</td>
              <td colSpan="2"></td>
            </tr>
          </tfoot>
        </table>

        <div className="print-signatures">
          <div className="signature-line">
            <p>Le Responsable du Patrimoine</p>
            <div className="signature-placeholder"></div>
            <p className="signature-name">(Cachet et signature)</p>
          </div>
          <div className="signature-line">
            <p>Le Directeur Général</p>
            <div className="signature-placeholder"></div>
            <p className="signature-name">(Cachet et signature)</p>
          </div>
        </div>

        <PrintFooter />
      </div>

      {/* Boutons d'action */}
      <div className="print-actions">
        <button onClick={handlePrint} className="btn-print">🖨️ Imprimer / PDF</button>
        <button onClick={onClose} className="btn-close">✖️ Fermer</button>
      </div>

      <style jsx>{`
        .print-container {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          padding: 20px;
        }
        .print-content {
          background: white;
          width: 210mm;
          min-height: 297mm;
          padding: 15mm;
          box-shadow: 0 10px 30px rgba(0,0,0,0.2);
          overflow-y: auto;
          max-height: 85vh;
        }
        .print-actions {
          margin-top: 15px;
          display: flex;
          gap: 10px;
        }
        .btn-print, .btn-close {
          padding: 10px 24px;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: bold;
        }
        .btn-print {
          background: #2e7d32;
          color: white;
        }
        .btn-close {
          background: #dc2626;
          color: white;
        }
        @media print {
          .print-container {
            position: static;
            background: none;
            padding: 0;
          }
          .print-content {
            width: 100%;
            padding: 0;
            box-shadow: none;
            max-height: none;
          }
          .print-actions {
            display: none;
          }
        }
        .print-summary {
          margin-bottom: 20px;
          background: #f5f5f5;
          padding: 12px;
          border-radius: 8px;
        }
        .print-summary-table {
          width: 100%;
          border-collapse: collapse;
        }
        .print-summary-table td {
          padding: 6px 12px;
          border-bottom: 1px solid #eee;
        }
        .print-summary-table td:last-child {
          text-align: right;
          font-weight: bold;
        }
        .print-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 10px;
          margin-top: 15px;
        }
        .print-table-header th {
          background: #2e7d32;
          color: white;
          padding: 8px;
          border: 1px solid #1b5e20;
        }
        .print-table-row td {
          padding: 6px;
          border: 1px solid #ddd;
        }
        .print-table-footer td {
          background: #f0f0f0;
          padding: 8px;
          font-weight: bold;
          border: 1px solid #ddd;
        }
        .print-signatures {
          display: flex;
          justify-content: space-between;
          margin-top: 40px;
          padding-top: 20px;
        }
        .signature-line {
          text-align: center;
          width: 45%;
        }
        .signature-placeholder {
          height: 50px;
          margin: 10px 0;
          border-bottom: 1px solid #000;
        }
        .signature-name {
          font-size: 10px;
          color: #666;
        }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .font-bold { font-weight: bold; }
        .font-mono { font-family: monospace; }
        .status-badge {
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 9px;
        }
        .status-neuf { background: #c8e6c9; color: #2e7d32; }
        .status-bon { background: #bbdefb; color: #1565c0; }
        .status-usage { background: #fff3e0; color: #e65100; }
        .status-panne { background: #ffcdd2; color: #c62828; }
        .status-maintenance { background: #ffe0b2; color: #ef6c00; }
      `}</style>
    </div>
  );
};

export default PrintInventaireBiens;