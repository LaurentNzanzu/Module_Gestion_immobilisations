import React, { useState, useEffect } from 'react';
import { ecrituresService } from '../../services/ecritures_comptables';
import { formatPrice } from '../../utils/formatters';

const EcrituresComptables = () => {
    const [ecritures, setEcritures] = useState([]);
    useEffect(() => {
        ecrituresService.getNonValidees().then(setEcritures);
    }, []);

    const handleValider = async (id) => {
        await ecrituresService.valider(id);
        setEcritures(ecritures.filter(e => e.id_ecriture !== id));
    };

    return (
        <div className="bg-white rounded-lg shadow p-4 mt-6">
            <h3 className="text-lg font-bold mb-4">Écritures en attente de validation</h3>
            <table className="w-full text-left">
                <thead className="bg-gray-100">
                    <tr>
                        <th className="p-2">Date</th>
                        <th className="p-2">Libellé</th>
                        <th className="p-2">Débit/Crédit</th>
                        <th className="p-2">Montant</th>
                        <th className="p-2">Action</th>
                    </tr>
                </thead>
                <tbody>
                    {ecritures.map((e) => (
                        <tr key={e.id_ecriture} className="border-t">
                            <td className="p-2">{new Date(e.date_ecriture).toLocaleDateString()}</td>
                            <td className="p-2">{e.libelle}</td>
                            <td className="p-2">{e.compte_debit} / {e.compte_credit}</td>
                            <td className="p-2">{formatPrice(e.montant)}</td>
                            <td className="p-2">
                                <button onClick={() => handleValider(e.id_ecriture)} className="bg-green-600 text-white px-3 py-1 rounded">Valider</button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
export default EcrituresComptables;