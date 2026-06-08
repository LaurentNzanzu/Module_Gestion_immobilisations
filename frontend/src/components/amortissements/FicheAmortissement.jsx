// frontend/src/components/amortissements/FicheAmortissement.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { amortissementsService } from '../../services/amortissements';
import { biensService } from '../../services/biens';
import { ecrituresService } from '../../services/ecritures_comptables';
import { formatPrice, formatDate } from '../../utils/formatters';
import etatsService from '../../services/etats';

const FicheAmortissement = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    
    const [bien, setBien] = useState(null);
    const [amortissement, setAmortissement] = useState(null);
    const [plan, setPlan] = useState([]);
    const [ecritures, setEcritures] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [printing, setPrinting] = useState(false);
    
    // État pour la dépréciation
    const [showDepreciationModal, setShowDepreciationModal] = useState(false);
    const [nouvelleValeur, setNouvelleValeur] = useState('');
    const [motifDepreciation, setMotifDepreciation] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (id) {
            fetchData();
        }
    }, [id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            setError(null);
            
            const [bienData, planData, ecrituresData] = await Promise.all([
                biensService.getById(id),
                amortissementsService.getPlan(id),
                ecrituresService.getAll({ limit: 100 })
            ]);
            
            setBien(bienData);
            setPlan(planData);
            
            // Filtrer les écritures du bien
            const ecrituresBien = ecrituresData.filter(e => e.id_bien === parseInt(id));
            setEcritures(ecrituresBien);
            
            // Récupérer l'amortissement en cours
            const amortissementsData = await amortissementsService.getByBien(id);
            if (amortissementsData && amortissementsData.length > 0) {
                setAmortissement(amortissementsData[0]);
            }
            
        } catch (err) {
            console.error('Erreur chargement:', err);
            setError('Impossible de charger les données d\'amortissement');
        } finally {
            setLoading(false);
        }
    };

    // Impression PDF de la fiche d'amortissement
    const handlePrintFiche = async () => {
        try {
            setPrinting(true);
            await etatsService.exportFicheAmortissement(parseInt(id));
        } catch (err) {
            console.error('Erreur lors de l\'impression:', err);
            setError(err.message || 'Erreur lors de la génération du PDF');
            setTimeout(() => setError(null), 3000);
        } finally {
            setPrinting(false);
        }
    };

    const handleAppliquerDepreciation = async () => {
        if (!nouvelleValeur || parseFloat(nouvelleValeur) <= 0) {
            setError('Veuillez saisir une nouvelle valeur valide');
            return;
        }
        
        if (!motifDepreciation.trim()) {
            setError('Veuillez saisir un motif pour la dépréciation');
            return;
        }
        
        setSubmitting(true);
        try {
            // Appel API pour appliquer la dépréciation
            await amortissementsService.appliquerDepreciation(id, {
                nouvelle_valeur: parseFloat(nouvelleValeur),
                motif: motifDepreciation,
                date_depreciation: new Date().toISOString()
            });
            
            setSuccess('Dépréciation appliquée avec succès');
            setShowDepreciationModal(false);
            setNouvelleValeur('');
            setMotifDepreciation('');
            fetchData(); // Recharger les données
            
            setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
            console.error('Erreur dépréciation:', err);
            setError(err.response?.data?.detail || 'Erreur lors de l\'application de la dépréciation');
            setTimeout(() => setError(null), 3000);
        } finally {
            setSubmitting(false);
        }
    };

    const getStatutBadge = (statut) => {
        const badges = {
            'EN_COURS': <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">🟢 En cours</span>,
            'TERMINE': <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">🔵 Terminé</span>,
            'SUSPENDU': <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">🔴 Suspendu</span>
        };
        return badges[statut] || <span className="text-xs bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full">{statut}</span>;
    };

    const getVNCProjetee = () => {
        if (plan.length === 0) return 0;
        const anneeEnCours = new Date().getFullYear();
        const ligneAnneeEnCours = plan.find(row => row.annee === anneeEnCours);
        return ligneAnneeEnCours?.vnc_fin_c || plan[plan.length - 1]?.vnc_fin_c || 0;
    };

    const getTauxProgression = () => {
        if (!amortissement) return 0;
        const total = amortissement.valeur_origine;
        const amorti = amortissement.cumul_comptable;
        return (amorti / total) * 100;
    };

    if (loading) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
                <p className="mt-2 text-gray-500">Chargement de la fiche d'amortissement...</p>
            </div>
        );
    }

    if (!bien) {
        return (
            <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-red-500">Bien non trouvé</p>
                <button onClick={() => navigate('/biens')} className="mt-4 text-primary-500">Retour à la liste</button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg border border-red-200">
                    {error}
                </div>
            )}
            {success && (
                <div className="bg-green-50 text-green-600 p-3 rounded-lg border border-green-200">
                    {success}
                </div>
            )}

            {/* En-tête avec informations bien */}
            <div className="bg-white rounded-lg shadow p-6">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-2xl font-bold">
                            {bien.marque || bien.fabricant} {bien.modele || ''}
                        </h1>
                        <p className="text-gray-500 text-sm mt-1">
                            Catégorie: <span className="capitalize">{bien.type_bien}</span> | 
                            ID: #{bien.id_bien}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() => navigate(`/biens/${id}`)}
                            className="px-3 py-1 bg-gray-500 text-white rounded-lg hover:bg-gray-600 text-sm"
                        >
                            Voir fiche bien
                        </button>
                        <button
                            onClick={handlePrintFiche}
                            disabled={printing}
                            className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm flex items-center gap-1 disabled:opacity-50"
                        >
                            {printing ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                    <span>Génération...</span>
                                </>
                            ) : (
                                <>
                                    🖨️ Imprimer fiche amortissement
                                </>
                            )}
                        </button>
                        <button
                            onClick={() => setShowDepreciationModal(true)}
                            className="px-3 py-1 bg-red-500 text-white rounded-lg hover:bg-red-600 text-sm"
                            disabled={!amortissement}
                        >
                            📉 Appliquer dépréciation
                        </button>
                    </div>
                </div>
            </div>

            {/* Cartes de synthèse */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white rounded-lg shadow p-4">
                    <p className="text-sm text-gray-500">Valeur d'origine</p>
                    <p className="text-xl font-bold text-gray-800">{formatPrice(bien.prix_acquisition)}</p>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                    <p className="text-sm text-gray-500">VNC actuelle</p>
                    <p className="text-xl font-bold text-primary-600">
                        {formatPrice(amortissement?.valeur_nette_comptable || getVNCProjetee())}
                    </p>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                    <p className="text-sm text-gray-500">Cumul amorti</p>
                    <p className="text-xl font-bold text-green-600">{formatPrice(amortissement?.cumul_comptable || 0)}</p>
                </div>
                <div className="bg-white rounded-lg shadow p-4">
                    <p className="text-sm text-gray-500">Progression</p>
                    <p className="text-xl font-bold text-blue-600">{getTauxProgression().toFixed(1)}%</p>
                    <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                        <div 
                            className="bg-primary-500 h-1.5 rounded-full" 
                            style={{ width: `${Math.min(getTauxProgression(), 100)}%` }}
                        ></div>
                    </div>
                </div>
            </div>

            {/* Informations amortissement */}
            {amortissement && (
                <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-bold mb-4">📊 Situation actuelle</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                            <p className="text-gray-500">Méthode</p>
                            <p className="font-medium">{amortissement.methode}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Exercice en cours</p>
                            <p className="font-medium">{amortissement.exercice}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Taux comptable</p>
                            <p className="font-medium">{amortissement.taux_comptable}%</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Statut</p>
                            <p>{getStatutBadge(amortissement.statut)}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Date début</p>
                            <p className="font-medium">{formatDate(amortissement.date_debut)}</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Durée comptable</p>
                            <p className="font-medium">{amortissement.duree_vie_comptable_ans} ans</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Durée fiscale</p>
                            <p className="font-medium">{amortissement.duree_vie_fiscale_ans} ans</p>
                        </div>
                        <div>
                            <p className="text-gray-500">Écart à réintégrer</p>
                            <p className="font-medium text-red-600">{formatPrice(amortissement.ecart_a_reintegrer)}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Plan d'amortissement */}
            {plan.length > 0 && (
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <div className="p-4 border-b bg-gray-50">
                        <h3 className="text-lg font-bold">📅 Plan d'amortissement prévisionnel</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Année</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">VNC début</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Annuité</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Écart fiscal</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Cumul</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">VNC fin</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {plan.slice(0, 8).map((row, idx) => (
                                    <tr key={idx} className={row.annee === new Date().getFullYear() ? 'bg-yellow-50' : 'hover:bg-gray-50'}>
                                        <td className="px-4 py-3 text-sm font-medium">{row.annee}</td>
                                        <td className="px-4 py-3 text-sm text-right">{formatPrice(row.vnc_debut_c)}</td>
                                        <td className="px-4 py-3 text-sm text-right text-green-600 font-medium">{formatPrice(row.annuite_c)}</td>
                                        <td className="px-4 py-3 text-sm text-right text-red-600">{formatPrice(row.ecart)}</td>
                                        <td className="px-4 py-3 text-sm text-right">{formatPrice(row.cumul_c)}</td>
                                        <td className="px-4 py-3 text-sm text-right font-medium">{formatPrice(row.vnc_fin_c)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            {plan.length > 8 && (
                                <tfoot>
                                    <tr>
                                        <td colSpan="6" className="px-4 py-3 text-center text-gray-400 text-sm">
                                            ... et {plan.length - 8} années supplémentaires
                                            <button 
                                                onClick={() => navigate(`/amortissements/tableau/${id}`)}
                                                className="ml-2 text-primary-500 hover:underline"
                                            >
                                                Voir plan complet
                                            </button>
                                        </td>
                                    </tr>
                                </tfoot>
                            )}
                        </table>
                    </div>
                </div>
            )}

            {/* Écritures comptables */}
            {ecritures.length > 0 && (
                <div className="bg-white rounded-lg shadow overflow-hidden">
                    <div className="p-4 border-b bg-gray-50">
                        <h3 className="text-lg font-bold">📝 Écritures comptables liées</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Date</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Type</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Comptes</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Montant</th>
                                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Statut</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {ecritures.slice(0, 5).map((e) => (
                                    <tr key={e.id_ecriture} className="hover:bg-gray-50">
                                        <td className="px-4 py-3 text-sm">{formatDate(e.date_ecriture)}</td>
                                        <td className="px-4 py-3 text-sm font-mono text-gray-500">{e.type_operation}</td>
                                        <td className="px-4 py-3 text-sm font-mono">{e.compte_debit} / {e.compte_credit}</td>
                                        <td className="px-4 py-3 text-sm text-right font-medium">{formatPrice(e.montant)}</td>
                                        <td className="px-4 py-3 text-center">
                                            {e.validee ? 
                                                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">✅ Validée</span> :
                                                <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">⏳ En attente</span>
                                            }
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modal Dépréciation */}
            {showDepreciationModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
                        <div className="p-6">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-xl font-bold">📉 Appliquer une dépréciation</h3>
                                <button onClick={() => setShowDepreciationModal(false)} className="text-gray-400 hover:text-gray-600">✕</button>
                            </div>

                            <div className="space-y-4">
                                <div className="bg-yellow-50 p-3 rounded-lg">
                                    <p className="text-sm text-yellow-700">
                                        La dépréciation permet de réduire la valeur du bien sur le plan comptable 
                                        en cas de perte de valeur significative.
                                    </p>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Valeur actuelle: {formatPrice(amortissement?.valeur_nette_comptable || 0)}
                                    </label>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Nouvelle valeur estimée *
                                    </label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        value={nouvelleValeur}
                                        onChange={(e) => setNouvelleValeur(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                        placeholder="Ex: 5000000"
                                        required
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Motif de la dépréciation *</label>
                                    <textarea
                                        value={motifDepreciation}
                                        onChange={(e) => setMotifDepreciation(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                        rows="3"
                                        placeholder="Ex: Panne majeure, obsolescence, détérioration..."
                                        required
                                    />
                                </div>

                                <div className="flex gap-3 pt-4 border-t">
                                    <button
                                        onClick={handleAppliquerDepreciation}
                                        disabled={submitting}
                                        className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 disabled:opacity-50"
                                    >
                                        {submitting ? 'Traitement...' : 'Appliquer la dépréciation'}
                                    </button>
                                    <button
                                        onClick={() => setShowDepreciationModal(false)}
                                        className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                                    >
                                        Annuler
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FicheAmortissement;