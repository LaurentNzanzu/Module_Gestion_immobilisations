import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { validationsService } from '../../services/validations';
import { formatPrice, formatDate } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext'; // ✅ Import du contexte utilisateur
import WorkflowValidation from './WorkflowValidation';

const FicheValidation = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth(); // ✅ Récupération de l'utilisateur connecté
    
    const [workflow, setWorkflow] = useState(null);
    const [historique, setHistorique] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [decision, setDecision] = useState('APPROUVE');
    const [commentaire, setCommentaire] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchData();
    }, [id]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [workflowData, historiqueData] = await Promise.all([
                validationsService.getWorkflow(id),
                validationsService.getHistorique(id)
            ]);
            setWorkflow(workflowData);
            setHistorique(historiqueData);
        } catch (err) {
            setError('Impossible de charger les détails');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async () => {
        try {
            setSubmitting(true);
            await validationsService.valider(id, decision, commentaire);
            setShowModal(false);
            fetchData();
        } catch (err) {
            alert(err.response?.data?.detail || 'Erreur lors de la validation');
        } finally {
            setSubmitting(false);
        }
    };

    // ✅ LOGIQUE DE PERMISSION : Vérifie si l'utilisateur actuel est celui qui doit valider
    const isCurrentValidator = () => {
        if (!workflow || !user || !user.roles) return false;
        
        // Rôle de l'utilisateur connecté
        const currentRole = user.roles.find(r => ['DG', 'COMPTABLE', 'CAISSE', 'ADMIN'].includes(r));
        const status = workflow.statut_actuel;

        if (currentRole === 'ADMIN') return true; // L'admin peut toujours valider
        if (status === 'BROUILLON' || status === 'EN_VALIDATION') return currentRole === 'DG';
        if (status === 'DG_VALIDE') return currentRole === 'COMPTABLE';
        if (status === 'COMPTABLE_VALIDE') return currentRole === 'CAISSE';
        return false;
    };

    // ✅ Message indiquant qui doit valider ensuite
    const getNextValidatorLabel = () => {
        if (!workflow) return '';
        const status = workflow.statut_actuel;
        if (status === 'BROUILLON' || status === 'EN_VALIDATION') return 'le Directeur Général (DG)';
        if (status === 'DG_VALIDE') return 'le Comptable';
        if (status === 'COMPTABLE_VALIDE') return 'la Caisse';
        return '';
    };

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
        );
    }

    if (!workflow) {
        return (
            <div className="text-center py-12">
                <p className="text-gray-500">Besoin non trouvé</p>
                <button onClick={() => navigate('/validations')} className="mt-4 text-primary-500">
                    ← Retour
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <button onClick={() => navigate('/validations')} className="text-gray-500 hover:text-gray-700">
                    ←
                </button>
                <div>
                    <h1 className="text-2xl font-bold">Détails de la validation</h1>
                    <p className="text-sm text-gray-500">Demande {workflow.numero_demande}</p>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg">
                    {error}
                </div>
            )}

            {/* Résumé */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div>
                        <p className="text-sm text-gray-500">Montant total</p>
                        <p className="text-2xl font-bold text-primary-600">
                            {formatPrice(workflow.montant_total)}
                        </p>
                    </div>
                    <div>
                        <p className="text-sm text-gray-500">Statut actuel</p>
                        <p className="text-lg font-semibold">{workflow.statut_actuel}</p>
                    </div>
                </div>

                <WorkflowValidation workflow={workflow} />
            </div>

            {/* ✅ BOUTON D'ACTION CONDITIONNEL */}
            {!loading && workflow.statut_actuel !== 'APPROUVEE' && workflow.statut_actuel !== 'REJETE' && (
                <div className="bg-white rounded-lg shadow-sm border p-6">
                    <h3 className="font-semibold mb-4">Actions</h3>
                    
                    {isCurrentValidator() ? (
                        <button
                            onClick={() => setShowModal(true)}
                            className="px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium flex items-center gap-2"
                        >
                            ✍️ Donner mon avis (Valider)
                        </button>
                    ) : (
                        <div className="bg-gray-50 p-4 rounded-lg border text-center text-gray-600">
                            <p>⏳ Vous n'êtes pas l'attendu(e) pour cette étape.</p>
                            <p className="text-sm mt-1">La prochaine validation doit être effectuée par <strong>{getNextValidatorLabel()}</strong>.</p>
                        </div>
                    )}
                </div>
            )}

            {/* Modal de validation */}
            {showModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-semibold mb-4">Valider la demande</h3>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Décision
                                </label>
                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setDecision('APPROUVE')}
                                        className={`flex-1 px-4 py-2 rounded-lg border ${
                                            decision === 'APPROUVE'
                                                ? 'bg-green-500 text-white border-green-500'
                                                : 'border-gray-300 hover:bg-gray-50'
                                        }`}
                                    >
                                        ✅ Approuver
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setDecision('REJETE')}
                                        className={`flex-1 px-4 py-2 rounded-lg border ${
                                            decision === 'REJETE'
                                                ? 'bg-red-500 text-white border-red-500'
                                                : 'border-gray-300 hover:bg-gray-50'
                                        }`}
                                    >
                                        ❌ Rejeter
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Commentaire (optionnel)
                                </label>
                                <textarea
                                    value={commentaire}
                                    onChange={(e) => setCommentaire(e.target.value)}
                                    rows={3}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                    placeholder="Ajouter un commentaire..."
                                />
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                                >
                                    Annuler
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={submitting}
                                    className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50"
                                >
                                    {submitting ? 'Enregistrement...' : 'Confirmer'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FicheValidation;