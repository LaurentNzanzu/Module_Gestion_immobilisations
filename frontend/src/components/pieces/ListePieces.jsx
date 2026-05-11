import React, { useState, useEffect } from 'react';
import { piecesService } from '../../services/pieces';
import { useAuth } from '../../hooks/useAuth';
import { formatPrice } from '../../utils/formatters';

const ListePieces = () => {
    const { user, hasPermission } = useAuth();
    const [pieces, setPieces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterLowStock, setFilterLowStock] = useState(false);
    const [error, setError] = useState(null);

    const canEdit = hasPermission('edit_piece') || hasPermission('create_piece');

    useEffect(() => {
        fetchPieces();
    }, []);

    const fetchPieces = async () => {
        try {
            setLoading(true);
            const data = await piecesService.getAll({ est_active: true });
            setPieces(data);
        } catch (err) {
            console.error('Erreur chargement pièces:', err);
            setError('Impossible de charger le catalogue');
        } finally {
            setLoading(false);
        }
    };

    const getFilteredPieces = () => {
        let filtered = [...pieces];
        
        if (searchTerm) {
            filtered = filtered.filter(p =>
                p.reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.designation.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }
        
        if (filterLowStock) {
            filtered = filtered.filter(p => p.stock_actuel < p.stock_minimum);
        }
        
        return filtered;
    };

    const isLowStock = (piece) => piece.stock_actuel < piece.stock_minimum;

    const filteredPieces = getFilteredPieces();
    const lowStockCount = pieces.filter(p => isLowStock(p)).length;

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                <span className="ml-2 text-gray-500">Chargement...</span>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">📦 Catalogue des pièces de rechange</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {pieces.length} pièce(s) enregistrée(s) • {lowStockCount} alerte(s) stock
                    </p>
                </div>
            </div>

            <div className="bg-white p-4 rounded-lg border">
                <div className="flex flex-wrap gap-4">
                    <div className="flex-1">
                        <input
                            type="text"
                            placeholder="Rechercher par référence ou désignation..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                        />
                    </div>
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={filterLowStock}
                            onChange={(e) => setFilterLowStock(e.target.checked)}
                            className="w-4 h-4 text-primary-500"
                        />
                        <span className="text-sm text-gray-600">⚠️ Afficher uniquement les stocks faibles</span>
                    </label>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg">{error}</div>
            )}

            {filteredPieces.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">Aucune pièce trouvée</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredPieces.map(piece => {
                        const lowStock = isLowStock(piece);
                        return (
                            <div key={piece.id_piece} className={`bg-white border rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow ${lowStock ? 'border-red-200 bg-red-50/30' : ''}`}>
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <span className="font-mono text-xs text-gray-400">{piece.reference}</span>
                                        <h3 className="font-semibold text-gray-800">{piece.designation}</h3>
                                    </div>
                                    {lowStock && (
                                        <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">⚠️ Stock faible</span>
                                    )}
                                </div>
                                
                                {piece.description && (
                                    <p className="text-sm text-gray-500 mt-1">{piece.description}</p>
                                )}
                                
                                <div className="mt-3 grid grid-cols-2 gap-2 text-sm border-t pt-3">
                                    <div>
                                        <p className="text-gray-400 text-xs">Prix achat</p>
                                        <p className="font-medium text-primary-600">{formatPrice(piece.prix_achat)}</p>
                                    </div>
                                    <div>
                                        <p className="text-gray-400 text-xs">Stock</p>
                                        <p className={`font-medium ${lowStock ? 'text-red-600' : 'text-gray-800'}`}>
                                            {piece.stock_actuel} / {piece.stock_minimum} (min)
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-gray-400 text-xs">Fournisseur</p>
                                        <p className="text-gray-700">{piece.fournisseur_principal || '—'}</p>
                                    </div>
                                    <div>
                                        <p className="text-gray-400 text-xs">Délai livraison</p>
                                        <p className="text-gray-700">{piece.delai_livraison_jours} jours</p>
                                    </div>
                                </div>
                                
                                {piece.compatible_avec && (
                                    <div className="mt-2 text-xs text-gray-400 border-t pt-2">
                                        🔗 Compatible: {piece.compatible_avec}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ListePieces;