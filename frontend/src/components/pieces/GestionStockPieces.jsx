import React, { useState, useEffect } from 'react';
import { piecesService } from '../../services/pieces';
import { useAuth } from '../../hooks/useAuth';
import { formatPrice } from '../../utils/formatters';

const GestionStockPieces = () => {
    const { user, hasPermission } = useAuth();
    const [pieces, setPieces] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [success, setSuccess] = useState(null);
    const [selectedPiece, setSelectedPiece] = useState(null);
    const [showStockModal, setShowStockModal] = useState(false);
    const [stockOperation, setStockOperation] = useState({ type: 'add', quantite: 1 });

    const canEdit = hasPermission('edit_piece');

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
            setError('Impossible de charger les pièces');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateStock = async () => {
        if (!selectedPiece) return;
        if (stockOperation.quantite < 1) {
            setError('La quantité doit être au moins 1');
            return;
        }

        try {
            const newStock = stockOperation.type === 'add' 
                ? selectedPiece.stock_actuel + stockOperation.quantite
                : Math.max(0, selectedPiece.stock_actuel - stockOperation.quantite);
            
            await piecesService.update(selectedPiece.id_piece, {
                stock_actuel: newStock
            });
            
            setSuccess(`Stock mis à jour: ${selectedPiece.reference} → ${newStock} unités`);
            fetchPieces();
            setShowStockModal(false);
            setSelectedPiece(null);
            setStockOperation({ type: 'add', quantite: 1 });
        } catch (err) {
            setError(err.response?.data?.detail || 'Erreur lors de la mise à jour');
        }
    };

    const openStockModal = (piece) => {
        setSelectedPiece(piece);
        setStockOperation({ type: 'add', quantite: 1 });
        setShowStockModal(true);
        setError(null);
    };

    const isLowStock = (piece) => piece.stock_actuel < piece.stock_minimum;

    if (loading) {
        return (
            <div className="flex justify-center items-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
                <span className="ml-2 text-gray-500">Chargement...</span>
            </div>
        );
    }

    const lowStockCount = pieces.filter(p => isLowStock(p)).length;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-2xl font-bold">📊 Gestion des stocks</h1>
                    <p className="text-sm text-gray-500 mt-1">
                        {pieces.length} pièce(s) en stock • {lowStockCount} alerte(s)
                    </p>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 text-red-600 p-3 rounded-lg">{error}</div>
            )}
            {success && (
                <div className="bg-green-50 text-green-600 p-3 rounded-lg">{success}</div>
            )}

            <div className="bg-white rounded-lg border overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Référence</th>
                            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">Désignation</th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Stock actuel</th>
                            <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Stock min.</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Prix unitaire</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">Valeur stock</th>
                            {canEdit && <th className="px-4 py-3 text-center text-xs font-medium text-gray-500">Action</th>}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {pieces.map(piece => {
                            const lowStock = isLowStock(piece);
                            return (
                                <tr key={piece.id_piece} className={lowStock ? 'bg-red-50/30' : ''}>
                                    <td className="px-4 py-3 font-mono text-sm">{piece.reference}</td>
                                    <td className="px-4 py-3">
                                        <span className="font-medium">{piece.designation}</span>
                                        {piece.compatible_avec && (
                                            <div className="text-xs text-gray-400">{piece.compatible_avec}</div>
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`font-bold ${lowStock ? 'text-red-600' : 'text-gray-800'}`}>
                                            {piece.stock_actuel}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-center text-gray-500">{piece.stock_minimum}</td>
                                    <td className="px-4 py-3 text-right">{formatPrice(piece.prix_achat)}</td>
                                    <td className="px-4 py-3 text-right font-medium">
                                        {formatPrice(piece.stock_actuel * piece.prix_achat)}
                                    </td>
                                    {canEdit && (
                                        <td className="px-4 py-3 text-center">
                                            <button
                                                onClick={() => openStockModal(piece)}
                                                className="px-3 py-1 text-sm bg-primary-500 text-white rounded-lg hover:bg-primary-600"
                                            >
                                                📦 Gérer stock
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {showStockModal && selectedPiece && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl p-6 w-full max-w-md">
                        <h3 className="text-xl font-semibold mb-4">Gérer le stock - {selectedPiece.reference}</h3>
                        <p className="text-gray-600 mb-4">{selectedPiece.designation}</p>
                        
                        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                            <div className="flex justify-between">
                                <span className="text-gray-600">Stock actuel:</span>
                                <span className="font-bold">{selectedPiece.stock_actuel} unités</span>
                            </div>
                            <div className="flex justify-between mt-1">
                                <span className="text-gray-600">Stock minimum:</span>
                                <span className="text-gray-600">{selectedPiece.stock_minimum} unités</span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex gap-4">
                                <button
                                    type="button"
                                    onClick={() => setStockOperation({ ...stockOperation, type: 'add' })}
                                    className={`flex-1 py-2 rounded-lg border ${stockOperation.type === 'add' ? 'bg-green-500 border-green-500 text-white' : 'border-gray-300 text-gray-600'}`}
                                >
                                    ➕ Ajouter
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStockOperation({ ...stockOperation, type: 'remove' })}
                                    className={`flex-1 py-2 rounded-lg border ${stockOperation.type === 'remove' ? 'bg-red-500 border-red-500 text-white' : 'border-gray-300 text-gray-600'}`}
                                >
                                    ➖ Retirer
                                </button>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Quantité</label>
                                <input
                                    type="number"
                                    min="1"
                                    value={stockOperation.quantite}
                                    onChange={(e) => setStockOperation({ ...stockOperation, quantite: parseInt(e.target.value) || 1 })}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
                            <button
                                onClick={() => { setShowStockModal(false); setSelectedPiece(null); setError(null); }}
                                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                            >
                                Annuler
                            </button>
                            <button
                                onClick={handleUpdateStock}
                                className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
                            >
                                Valider
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GestionStockPieces;