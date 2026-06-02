// frontend/src/components/ia/ScanPiece.jsx
import React, { useState } from 'react';
import { iaService } from '../../services/ia';

const ScanPiece = () => {
    const [resultat, setResultat] = useState(null);
    const [loading, setLoading] = useState(false);
    const [image, setImage] = useState(null);

    const handleImageUpload = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => setImage(e.target.result);
        }
    };

    const handleScan = async () => {
        if (!image) return;
        setLoading(true);
        try {
            // Simuler l'envoi de l'image
            const mockData = { imageData: "base64..." }; // En réalité, vous enverriez l'image réelle
            const data = await iaService.scanPiece(mockData);
            setResultat(data);
        } catch (err) {
            console.error('Erreur scan pièce:', err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-6">
            <h1 className="text-2xl font-bold text-gray-800 mb-6">🔍 Scanner une pièce</h1>
            <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Prendre ou charger une photo</label>
                    <input
                        type="file"
                        accept="image/*"
                        capture="environment" // Ouvre la caméra arrière sur mobile
                        onChange={handleImageUpload}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                    {image && (
                        <div className="mt-3">
                            <img src={image} alt="Aperçu" className="max-w-xs h-auto rounded-lg border" />
                        </div>
                    )}
                </div>
                <button
                    onClick={handleScan}
                    disabled={loading || !image}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                    {loading ? 'Analyse en cours...' : 'Scanner la pièce'}
                </button>

                {resultat && (
                    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                        <h3 className="font-semibold mb-2">Résultats de l'analyse</h3>
                        <div className="mb-4">
                            <p className="font-medium">Pièce identifiée : {resultat.piece_identifiee.designation}</p>
                        </div>
                        <div>
                            <h4 className="font-medium mb-2">Alternatives trouvées :</h4>
                            <div className="space-y-2">
                                {resultat.alternatives.map((alt, index) => (
                                    <div key={index} className="p-3 bg-white rounded-lg border flex justify-between items-center">
                                        <div>
                                            <p className="font-medium">{alt.nom}</p>
                                            <p className="text-sm text-gray-500">{alt.fournisseur} • Note: {alt.note}/5</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-green-600">{alt.prix} FCFA</p>
                                            <span className={`px-2 py-0.5 rounded-full text-xs ${
                                                alt.recommandee ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                                            }`}>
                                                {alt.recommandee ? 'Recommandée' : 'Alternative'}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ScanPiece;