import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { amortissementsService } from '../../services/amortissements';
import { biensService } from '../../services/biens';
import { formatPrice } from '../../utils/formatters';

const TableauAmortissement = () => {
    const { id } = useParams();
    const [plan, setPlan] = useState([]);
    const [bien, setBien] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showFiscal, setShowFiscal] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [planData, bienData] = await Promise.all([
                    amortissementsService.getPlan(id),
                    biensService.getById(id)
                ]);
                setPlan(planData);
                setBien(bienData);
            } catch (err) {
                console.error('Erreur chargement plan:', err);
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchData();
    }, [id]);

    const handleExportCSV = () => {
        if (plan.length === 0) return;
        const headers = showFiscal 
            ? ['Année', 'VNC début (C)', 'Annuité C', 'Annuité F', 'Écart', 'Cumul C', 'Cumul F', 'VNC fin (C)']
            : ['Année', 'VNC début', 'Annuité', 'Cumul', 'VNC fin'];
        
        const rows = plan.map(row => {
            if (showFiscal) {
                return [
                    row.annee,
                    formatPrice(row.vnc_debut_c),
                    formatPrice(row.annuite_c),
                    formatPrice(row.annuite_f),
                    formatPrice(row.ecart),
                    formatPrice(row.cumul_c),
                    formatPrice(row.cumul_f),
                    formatPrice(row.vnc_fin_c)
                ];
            }
            return [
                row.annee,
                formatPrice(row.vnc_debut_c),
                formatPrice(row.annuite_c),
                formatPrice(row.cumul_c),
                formatPrice(row.vnc_fin_c)
            ];
        });
        
        const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.setAttribute('download', `plan_amortissement_${bien?.id_bien || id}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handlePrint = () => {
        window.print();
    };

    const getVNCProjetee = () => {
        if (plan.length === 0) return 0;
        const anneeEnCours = new Date().getFullYear();
        const ligneAnneeEnCours = plan.find(row => row.annee === anneeEnCours);
        return ligneAnneeEnCours?.vnc_fin_c || plan[plan.length - 1]?.vnc_fin_c || 0;
    };

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-2 text-gray-500">Chargement du plan...</p>
            </div>
        );
    }

    if (plan.length === 0) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-500">Aucun plan d'amortissement trouvé pour ce bien</p>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                    <h3 className="text-lg font-bold">Plan d'amortissement complet (RDC/SYSCOHADA)</h3>
                    <p className="text-sm text-gray-500">
                        {bien?.marque || bien?.fabricant} {bien?.modele || ''} - Valeur: {formatPrice(bien?.prix_acquisition)}
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setShowFiscal(!showFiscal)}
                        className="px-3 py-1 bg-gray-500 text-white rounded-lg hover:bg-gray-600 text-sm"
                    >
                        {showFiscal ? 'Masquer colonnes fiscales' : 'Afficher colonnes fiscales'}
                    </button>
                    <button
                        onClick={handleExportCSV}
                        className="px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm"
                    >
                        📥 Exporter CSV
                    </button>
                    <button
                        onClick={handlePrint}
                        className="px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 text-sm"
                    >
                        🖨️ Imprimer
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-3 bg-blue-50 border-b flex justify-between text-sm">
                    <span>📅 Base de calcul: 360 jours (SYSCOHADA)</span>
                    <span>💰 VNC projetée: {formatPrice(getVNCProjetee())}</span>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Année</th>
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">VNC début (comptable)</th>
                                {showFiscal && <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">VNC début (fiscal)</th>}
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Annuité comptable</th>
                                {showFiscal && <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Annuité fiscale</th>}
                                {showFiscal && <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Écart à réintégrer</th>}
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Cumul comptable</th>
                                {showFiscal && <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Cumul fiscal</th>}
                                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">VNC fin (comptable)</th>
                                {showFiscal && <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">VNC fin (fiscal)</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {plan.map((row, idx) => (
                                <tr key={idx} className={row.annee === new Date().getFullYear() ? 'bg-yellow-50' : 'hover:bg-gray-50'}>
                                    <td className="px-4 py-3 text-sm font-medium">{row.annee}</td>
                                    <td className="px-4 py-3 text-sm text-right">{formatPrice(row.vnc_debut_c)}</td>
                                    {showFiscal && <td className="px-4 py-3 text-sm text-right">{formatPrice(row.vnc_debut_f)}</td>}
                                    <td className="px-4 py-3 text-sm text-right font-medium text-green-600">{formatPrice(row.annuite_c)}</td>
                                    {showFiscal && <td className="px-4 py-3 text-sm text-right text-gray-600">{formatPrice(row.annuite_f)}</td>}
                                    {showFiscal && (
                                        <td className="px-4 py-3 text-sm text-right font-medium text-red-600">{formatPrice(row.ecart)}</td>
                                    )}
                                    <td className="px-4 py-3 text-sm text-right">{formatPrice(row.cumul_c)}</td>
                                    {showFiscal && <td className="px-4 py-3 text-sm text-right">{formatPrice(row.cumul_f)}</td>}
                                    <td className="px-4 py-3 text-sm text-right font-medium">{formatPrice(row.vnc_fin_c)}</td>
                                    {showFiscal && <td className="px-4 py-3 text-sm text-right">{formatPrice(row.vnc_fin_f)}</td>}
                                </tr>
                            ))}
                        </tbody>
                        <tfoot className="bg-gray-50 border-t">
                            <tr>
                                <td colSpan={showFiscal ? 8 : 4} className="px-4 py-3 text-right font-bold">
                                    Valeur résiduelle (fin de vie)
                                </td>
                                <td className="px-4 py-3 text-right font-bold text-primary-600">
                                    {formatPrice(plan[plan.length - 1]?.vnc_fin_c || 0)}
                                </td>
                                {showFiscal && <td></td>}
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg text-sm text-gray-600">
                <p className="font-bold mb-2">📐 Règles de calcul appliquées (RDC / SYSCOHADA Révisé):</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                    <li>Amortissement linéaire: base 360 jours, prorata temporis en jours réels</li>
                    <li>Amortissement dégressif: prorata en mois complets (tout mois entamé compte)</li>
                    <li>Annuité fiscale: toujours calculée selon le mode linéaire (règle DGI)</li>
                    <li>Arrondis à 2 décimales</li>
                </ul>
            </div>
        </div>
    );
};

export default TableauAmortissement;