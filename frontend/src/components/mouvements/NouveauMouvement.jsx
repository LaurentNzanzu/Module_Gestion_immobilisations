import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { mouvementsService } from '../../services/mouvements';
import { biensService } from '../../services/biens';
import { useAuth } from '../../hooks/useAuth';

// ✅ DÉFINITION DES TYPES AVEC RÔLES AUTORISÉS (selon le tableau)
const TYPE_OPTIONS = [
    { value: 'TRANSFERT', label: '🔄 Transfert', description: 'Changement de localisation', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { value: 'SORTIE', label: '📤 Sortie', description: 'Sortie temporaire du parc', color: 'bg-orange-50 text-orange-700 border-orange-200' },
    { value: 'CESSION', label: '💰 Cession', description: 'Vente ou donation (réforme)', color: 'bg-red-50 text-red-700 border-red-200' },
    { value: 'AFFECTATION', label: '👤 Affectation', description: 'Attribution à un utilisateur', color: 'bg-purple-50 text-purple-700 border-purple-200' },
    { value: 'RETOUR', label: '↩️ Retour', description: 'Retour au parc après sortie', color: 'bg-green-50 text-green-700 border-green-200' }
];

// ✅ TABLEAU DES PERMISSIONS PAR RÔLE
const TYPES_PAR_ROLE = {
    'ADMIN':      ['TRANSFERT', 'SORTIE', 'CESSION', 'AFFECTATION', 'RETOUR'],
    'DG':         ['TRANSFERT', 'SORTIE', 'CESSION', 'AFFECTATION', 'RETOUR'],
    'COMPTABLE':  ['TRANSFERT', 'SORTIE', 'CESSION', 'AFFECTATION'],  // ❌ Pas RETOUR
    'TECHNICIEN': ['TRANSFERT', 'SORTIE', 'AFFECTATION', 'RETOUR'],   // ❌ Pas CESSION
};

const NouveauMouvement = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const bienIdFromUrl = searchParams.get('bien_id');
    const { user, hasRole } = useAuth();

    const [formData, setFormData] = useState({
        id_bien: bienIdFromUrl || '',
        type_mouvement: '',
        date_mouvement: new Date().toISOString().slice(0, 16),
        localisation_source: '',
        localisation_destination: '',
        responsable_sortie: '',
        raison: '',
        piece_justificative: ''
    });

    const [bien, setBien] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [searchResults, setSearchResults] = useState([]);

    // ✅ FILTRAGE DES TYPES SELON LE RÔLE DE L'UTILISATEUR
    const allowedTypes = React.useMemo(() => {
        if (!user || !user.roles || !Array.isArray(user.roles)) return [];

        // Déterminer le rôle principal
        const userRole = user.roles.find(r => TYPES_PAR_ROLE[r]) || 'USER';
        const typesAutorises = TYPES_PAR_ROLE[userRole] || [];

        // Filtrer TYPE_OPTIONS pour ne garder que les types autorisés
        return TYPE_OPTIONS.filter(type => typesAutorises.includes(type.value));
    }, [user]);

    useEffect(() => {
        if (bienIdFromUrl) loadBien(bienIdFromUrl);
    }, [bienIdFromUrl]);

    const loadBien = async (id) => {
        try {
            const data = await biensService.getById(id);
            setBien(data);
            setFormData(prev => ({ ...prev, id_bien: id }));
        } catch (err) {
            setError("Bien non trouvé");
        }
    };

    const searchBiens = async (term) => {
        if (!term || term.length < 2) return;
        try {
            const response = await biensService.getAll({ search: term, limit: 10 });
            setSearchResults(response.biens || []);
        } catch (err) {
            console.error('Erreur recherche:', err);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.id_bien || !formData.type_mouvement || !formData.raison) {
            setError("Veuillez remplir tous les champs obligatoires");
            return;
        }

        // ✅ Vérification côté frontend : le type doit être autorisé
        if (!allowedTypes.some(t => t.value === formData.type_mouvement)) {
            setError("Vous n'avez pas les permissions pour ce type de mouvement");
            return;
        }

        if (['CESSION', 'SORTIE'].includes(formData.type_mouvement) && !formData.responsable_sortie) {
            setError("Le responsable de sortie est obligatoire pour une cession ou sortie");
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const payload = {
                id_bien: parseInt(formData.id_bien),
                type_mouvement: formData.type_mouvement,
                date_mouvement: formData.date_mouvement,
                localisation_source: formData.localisation_source || null,
                localisation_destination: formData.localisation_destination || null,
                responsable_sortie: formData.responsable_sortie || null,
                raison: formData.raison,
                piece_justificative: formData.piece_justificative || null
            };

            await mouvementsService.create(payload);
            navigate('/mouvements/liste');
        } catch (err) {
            if (err.response?.data?.detail) {
                const detail = err.response.data.detail;
                if (Array.isArray(detail)) {
                    const messages = detail.map(d => `${d.loc.join('.')}: ${d.msg}`);
                    setError(messages.join(', '));
                } else if (typeof detail === 'string') {
                    setError(detail);
                } else {
                    setError(JSON.stringify(detail));
                }
            } else {
                setError("Erreur lors de la création du mouvement");
            }
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        if (field === 'type_mouvement') {
            if (!['CESSION', 'SORTIE'].includes(value)) {
                setFormData(prev => ({ ...prev, responsable_sortie: '', piece_justificative: '' }));
            }
        }
    };

    const showJustificatifs = ['CESSION', 'SORTIE'].includes(formData.type_mouvement);

    // ✅ Message si aucun type autorisé
    if (allowedTypes.length === 0) {
        return (
            <div className="max-w-4xl mx-auto p-6">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
                    <h2 className="text-xl font-bold text-yellow-800 mb-2">⚠️ Accès non autorisé</h2>
                    <p className="text-yellow-700">
                        Votre rôle ne vous permet pas de créer des mouvements de biens.
                    </p>
                    <button
                        onClick={() => navigate(-1)}
                        className="mt-4 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
                    >
                        ← Retour
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto p-6">
            <div className="flex items-center gap-3 mb-8">
                <button onClick={() => navigate(-1)} className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition">
                    ← Retour
                </button>
                <div>
                    <h1 className="text-3xl font-bold text-gray-800">📦 Nouveau mouvement</h1>
                    <p className="text-gray-500">Enregistrez un déplacement, une sortie ou une affectation de bien</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Carte 1 : Sélection du Bien */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        📍 1. Bien concerné
                    </h3>

                    {!bien ? (
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Rechercher par marque, modèle ou ID..."
                                value={searchTerm}
                                onChange={(e) => { setSearchTerm(e.target.value); searchBiens(e.target.value); }}
                                className="w-full pl-4 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                            {searchResults.length > 0 && (
                                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                                    {searchResults.map(b => (
                                        <button
                                            key={b.id_bien}
                                            type="button"
                                            onClick={() => {
                                                setBien(b);
                                                setFormData(prev => ({ ...prev, id_bien: b.id_bien }));
                                                setSearchResults([]);
                                                setSearchTerm('');
                                            }}
                                            className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b last:border-b-0 transition"
                                        >
                                            <div className="font-bold">{b.marque || b.fabricant} {b.modele || ''}</div>
                                            <div className="text-sm text-gray-500">{b.type_bien} • {b.localisation || 'N/A'}</div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex justify-between items-center p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <div>
                                <p className="text-sm text-gray-500 mb-1">Bien sélectionné</p>
                                <p className="font-bold text-lg">{bien.marque || bien.fabricant} {bien.modele || ''}</p>
                                <span className="inline-block mt-1 px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full">{bien.type_bien}</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => { setBien(null); setFormData(prev => ({ ...prev, id_bien: '' })); }}
                                className="text-sm text-red-600 hover:text-red-800 font-medium"
                            >
                                Changer
                            </button>
                        </div>
                    )}
                </div>

                {/* Carte 2 : Type de mouvement - FILTRÉ SELON LE RÔLE */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        📋 2. Type de mouvement <span className="text-red-500">*</span>
                    </h3>

                    {/* ✅ Grille filtrée selon le rôle */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {allowedTypes.map((type) => {
                            const isSelected = formData.type_mouvement === type.value;
                            return (
                                <button
                                    key={type.value}
                                    type="button"
                                    onClick={() => handleChange('type_mouvement', type.value)}
                                    className={`
                                        relative p-4 rounded-xl border-2 text-left transition-all duration-200 group
                                        ${isSelected
                                            ? 'border-blue-500 bg-blue-50 shadow-md ring-2 ring-blue-200'
                                            : 'border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm'
                                        }
                                    `}
                                >
                                    {isSelected && (
                                        <div className="absolute top-2 right-2 bg-blue-500 text-white rounded-full p-1">
                                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"></path>
                                            </svg>
                                        </div>
                                    )}
                                    <div className={`text-2xl mb-2 ${isSelected ? 'scale-110' : 'group-hover:scale-110'} transition-transform origin-left`}>
                                        {type.label.split(' ')[0]}
                                    </div>
                                    <div className={`font-bold ${isSelected ? 'text-blue-800' : 'text-gray-700'}`}>
                                        {type.label.split(' ').slice(1).join(' ')}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                        {type.description}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* ✅ Indication du rôle */}
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                        <p className="text-xs text-gray-600">
                            <strong>Votre rôle :</strong> {user?.roles?.join(', ') || 'Non défini'}
                            <br />
                            <strong>Types autorisés :</strong> {allowedTypes.map(t => t.value).join(', ')}
                        </p>
                    </div>
                </div>

                {/* Carte 3 : Détails du mouvement */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
                        📝 3. Détails opérationnels
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Date du mouvement</label>
                            <input
                                type="datetime-local"
                                value={formData.date_mouvement}
                                onChange={(e) => handleChange('date_mouvement', e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                            <p className="text-xs text-gray-400 mt-1">Peut être planifiée dans le futur</p>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Raison du mouvement *</label>
                            <input
                                type="text"
                                value={formData.raison}
                                onChange={(e) => handleChange('raison', e.target.value)}
                                placeholder="Ex: Transfert vers nouveau site..."
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Localisation source</label>
                            <input
                                type="text"
                                value={formData.localisation_source}
                                onChange={(e) => handleChange('localisation_source', e.target.value)}
                                placeholder="Ex: Entrepôt A"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Localisation destination</label>
                            <input
                                type="text"
                                value={formData.localisation_destination}
                                onChange={(e) => handleChange('localisation_destination', e.target.value)}
                                placeholder="Ex: Site Rutshuru"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                            />
                        </div>
                    </div>

                    {/* Section conditionnelle pour CESSION/SORTIE */}
                    {showJustificatifs && (
                        <div className="mt-6 p-5 bg-orange-50 rounded-lg border border-orange-200 animate-fade-in">
                            <h4 className="font-bold text-orange-800 mb-4 flex items-center gap-2">
                                ⚠️ Pièces requises pour Sortie/Cession
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Responsable de la sortie *</label>
                                    <input
                                        type="text"
                                        value={formData.responsable_sortie}
                                        onChange={(e) => handleChange('responsable_sortie', e.target.value)}
                                        className="w-full px-4 py-2 border border-orange-300 rounded-lg focus:ring-2 focus:ring-orange-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Référence Document</label>
                                    <input
                                        type="text"
                                        value={formData.piece_justificative}
                                        onChange={(e) => handleChange('piece_justificative', e.target.value)}
                                        placeholder="Ex: Bon de sortie n°..."
                                        className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Boutons d'action */}
                <div className="flex justify-end gap-4 pt-4 border-t border-gray-200">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="px-6 py-3 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition"
                    >
                        Annuler
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold shadow-lg shadow-blue-200 transition transform hover:-translate-y-0.5"
                    >
                        {loading ? 'Création en cours...' : '✅ Enregistrer le mouvement'}
                    </button>
                </div>

                {error && (
                    <div className="mt-4 p-4 bg-red-50 text-red-700 rounded-lg border border-red-200 flex items-center gap-2">
                        <span>⚠️</span> {error}
                    </div>
                )}
            </form>
        </div>
    );
};

export default NouveauMouvement;