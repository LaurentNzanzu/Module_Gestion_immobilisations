import React, { useState } from 'react';
import { amortissementsService } from '../../services/amortissements';

const CalculAmortissement = ({ bienId, onSuccess }) => {
    const [formData, setFormData] = useState({
        exercice: new Date().getFullYear(),
        methode: 'LINEAIRE',
        valeur_origine: '',
        valeur_residuelle: 0,
        duree_vie_comptable_ans: 5,
        duree_vie_fiscale_ans: 4,
        date_debut: new Date().toISOString().split('T')[0]
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        await amortissementsService.create({ ...formData, id_bien: bienId });
        onSuccess();
    };

    return (
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
            <h3 className="text-lg font-bold">Générer Amortissement</h3>
            <div className="grid grid-cols-2 gap-4">
                <input type="number" placeholder="Exercice" value={formData.exercice} onChange={e => setFormData({...formData, exercice: e.target.value})} className="border p-2 rounded" required />
                <select value={formData.methode} onChange={e => setFormData({...formData, methode: e.target.value})} className="border p-2 rounded">
                    <option value="LINEAIRE">Linéaire</option>
                    <option value="DEGRESSIF">Dégressif</option>
                    <option value="COMPOSANTS">Composants</option>
                    <option value="SPECIFIQUE_OKAPI">Spécifique OKAPI</option>
                </select>
                <input type="number" placeholder="Valeur d'origine" value={formData.valeur_origine} onChange={e => setFormData({...formData, valeur_origine: e.target.value})} className="border p-2 rounded" required />
                <input type="number" placeholder="Durée comptable (ans)" value={formData.duree_vie_comptable_ans} onChange={e => setFormData({...formData, duree_vie_comptable_ans: e.target.value})} className="border p-2 rounded" required />
                <input type="number" placeholder="Durée fiscale (ans)" value={formData.duree_vie_fiscale_ans} onChange={e => setFormData({...formData, duree_vie_fiscale_ans: e.target.value})} className="border p-2 rounded" required />
                <input type="date" value={formData.date_debut} onChange={e => setFormData({...formData, date_debut: e.target.value})} className="border p-2 rounded" required />
            </div>
            <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">Calculer et Enregistrer</button>
        </form>
    );
};
export default CalculAmortissement;