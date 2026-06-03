// frontend/src/components/ia/AideDecision.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { iaService } from '../../services/ia';
import { biensService } from '../../services/biens';
import HealthScoreCard from './HealthScoreCard';

const AideDecision = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const bienIdFromUrl = searchParams.get('bien_id');

    const [bienId, setBienId] = useState(bienIdFromUrl || '');
    const [bien, setBien] = useState(null);
    const [healthScore, setHealthScore] = useState(null);
    const [decisionStrategique, setDecisionStrategique] = useState(null);
    const [loading, setLoading] = useState(false);
    const [loadingDecision, setLoadingDecision] = useState(false);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);

    const searchBiens = async (term) => {
        if (!term || term.length < 2) return;
        try {
            const response = await biensService.getAll({ search: term, limit: 10 });
            setSearchResults(response.biens || []);
        } catch (err) {
            console.error('Erreur recherche:', err);
        }
    };

    const loadBienAndScore = async (id) => {
        if (!id) return;
        setLoading(true);
        setError(null);
        setHealthScore(null);
        setDecisionStrategique(null);

        try {
            // Charger les infos du bien
            const bienData = await biensService.getById(id);
            setBien(bienData);

            // Charger le Health Score
            const scoreData = await iaService.getHealthScore(id);
            setHealthScore(scoreData);

            // Charger la décision stratégique
            setLoadingDecision(true);
            try {
                const decisionData = await iaService.getDecisionStrategique(id);
                setDecisionStrategique(decisionData);
            } catch (err) {
                console.warn('Décision stratégique non disponible:', err);
            } finally {
                setLoadingDecision(false);
            }
        } catch (err) {
            console.error('Erreur chargement:', err);
            if (err.response?.status === 404) {
                setError(`Bien avec l'ID ${id} non trouvé`);
            } else {
                setError(err.response?.data?.detail || 'Erreur lors du calcul du score');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (bienId && !isNaN(bienId)) {
            loadBienAndScore(parseInt(bienId));
        } else {
            setError('Veuillez saisir un ID de bien valide');
        }
    };

    const getDecisionClass = (decision) => {
        if (decision === 'REMPLACEMENT_RECOMMANDE') return 'bg-red-50 border-red-200';
        if (decision === 'CONSERVATION') return 'bg-green-50 border-green-200';
        return 'bg-yellow-50 border-yellow-200';
    };

    const getDecisionIcon = (decision) => {
        if (decision === 'REMPLACEMENT_RECOMMANDE') return '🔴';
        if (decision === 'CONSERVATION') return '🟢';
        return '🟡';
    };

    return (
        <div className="max-w-5xl mx-auto p-6">
            <div className="flex items-center gap-3 mb-6">
                <button onClick={() => navigate(-1)} className="text-gray-500 hover:text-gray-700">
                    ←
                </button>
                <h1 className="text-2xl font-bold">🤖 Aide à la décision IA</h1>
            </div>

            {/* Formulaire de sélection du bien */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
                <h2 className="text-lg font-semibold mb-4">1. Sélectionner un bien</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Bien à analyser
                        </label>
                        <div className="flex gap-3">
                            <input
                                type="number"
                                placeholder="ID du bien..."
                                value={bienId}
                                onChange={(e) => setBienId(e.target.value)}
                                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                            >
                                {loading ? 'Analyse...' : 'Analyser'}
                            </button>
                        </div>
                        <p className="text-xs text-gray-400 mt-1">
                            Ou rechercher par désignation:
                        </p>
                        <input
                            type="text"
                            placeholder="Rechercher un bien..."
                            value={searchTerm}
                            onChange={(e) => {
                                setSearchTerm(e.target.value);
                                searchBiens(e.target.value);
                            }}
                            className="w-full mt-2 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        />
                        {searchResults.length > 0 && (
                            <div className="mt-2 border rounded-lg overflow-hidden max-h-60 overflow-y-auto">
                                {searchResults.map(b => (
                                    <button
                                        key={b.id_bien}
                                        type="button"
                                        onClick={() => {
                                            setBienId(b.id_bien.toString());
                                            setSearchTerm('');
                                            setSearchResults([]);
                                            loadBienAndScore(b.id_bien);
                                        }}
                                        className="w-full text-left px-4 py-2 hover:bg-gray-50 border-b last:border-b-0"
                                    >
                                        <div className="font-medium">{b.marque || b.fabricant} {b.modele || ''}</div>
                                        <div className="text-xs text-gray-400">ID: {b.id_bien} • {b.type_bien}</div>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </form>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg mb-6">
                    {error}
                </div>
            )}

            {/* Affichage des résultats */}
            {bien && healthScore && (
                <div className="space-y-6">
                    {/* En-tête du bien */}
                    <div className="bg-white rounded-lg shadow p-4">
                        <div className="flex justify-between items-center">
                            <div>
                                <h2 className="text-xl font-bold text-gray-800">
                                    {bien.marque || bien.fabricant} {bien.modele || ''}
                                </h2>
                                <p className="text-sm text-gray-500">
                                    Type: {bien.type_bien} • État: {bien.etat}
                                </p>
                            </div>
                            <button
                                onClick={() => navigate(`/biens/${bien.id_bien}`)}
                                className="text-blue-600 hover:text-blue-800 text-sm"
                            >
                                Voir la fiche complète →
                            </button>
                        </div>
                    </div>

                    {/* Health Score Card */}
                    <HealthScoreCard
                        healthScore={healthScore}
                        onRefresh={() => loadBienAndScore(bien.id_bien)}
                    />

                    {/* Décision stratégique */}
                    {loadingDecision ? (
                        <div className="bg-white rounded-lg shadow p-8 text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                            <p className="mt-2 text-gray-500">Analyse stratégique en cours...</p>
                        </div>
                    ) : decisionStrategique && (
                        <div className={`rounded-lg shadow p-6 ${getDecisionClass(decisionStrategique.decision)}`}>
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                {getDecisionIcon(decisionStrategique.decision)} Décision stratégique
                            </h3>
                            
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div className="bg-white/50 p-3 rounded-lg">
                                    <p className="text-sm text-gray-500">💰 Coût annuel si CONSERVATION</p>
                                    <p className="text-xl font-bold text-red-600">
                                        {decisionStrategique.cout_conserver_annuel?.toLocaleString()} FCFA
                                    </p>
                                </div>
                                <div className="bg-white/50 p-3 rounded-lg">
                                    <p className="text-sm text-gray-500">🔄 Coût annuel si REMPLACEMENT</p>
                                    <p className="text-xl font-bold text-green-600">
                                        {decisionStrategique.cout_remplacer_annuel?.toLocaleString()} FCFA
                                    </p>
                                </div>
                            </div>

                            <div className="bg-white/50 p-3 rounded-lg mb-4">
                                <p className="text-sm text-gray-500">📊 Économie potentielle</p>
                                <p className="text-2xl font-bold text-blue-600">
                                    {decisionStrategique.economie_annuelle?.toLocaleString()} FCFA / an
                                </p>
                            </div>

                            <div className="mb-4">
                                <p className="text-sm font-medium text-gray-700 mb-2">Raisons:</p>
                                <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
                                    {decisionStrategique.raisons?.map((raison, idx) => (
                                        <li key={idx}>{raison}</li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <p className="text-sm font-medium text-gray-700 mb-2">Actions suggérées:</p>
                                <ul className="space-y-1 text-sm text-gray-600">
                                    {decisionStrategique.actions_suggerees?.map((action, idx) => (
                                        <li key={idx} className="flex items-center gap-2">
                                            <span className="text-blue-500">→</span> {action}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Message d'accueil si aucun bien sélectionné */}
            {!bien && !loading && !error && (
                <div className="bg-gray-50 rounded-lg p-12 text-center">
                    <div className="text-6xl mb-4">🤖</div>
                    <h2 className="text-xl font-semibold text-gray-700 mb-2">Assistant IA OKAPI VISION</h2>
                    <p className="text-gray-500">
                        Sélectionnez un bien ci-dessus pour obtenir une analyse complète :
                    </p>
                    <ul className="mt-4 text-sm text-gray-400 space-y-1">
                        <li>📊 Score de santé (0-100)</li>
                        <li>💰 Analyse coût de conservation vs remplacement</li>
                        <li>🔧 Recommandations personnalisées</li>
                    </ul>
                </div>
            )}
        </div>
    );
};

export default AideDecision;