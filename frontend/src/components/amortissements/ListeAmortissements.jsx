import React, { useState, useEffect } from 'react';
import { amortissementsService } from '../../services/amortissements';
import { formatPrice } from '../../utils/formatters';

const ListeAmortissements = ({ bienId }) => {
    const [data, setData] = useState([]);
    useEffect(() => {
        if (bienId) amortissementsService.getByBien(bienId).then(setData);
    }, [bienId]);

    return (
        <div className="overflow-x-auto bg-white rounded-lg shadow p-4">
            <h3 className="text-lg font-bold mb-4">Historique des Amortissements</h3>
            <table className="w-full text-left">
                <thead className="bg-gray-100">
                    <tr>
                        <th className="p-2">Exercice</th>
                        <th className="p-2">Méthode</th>
                        <th className="p-2">Comptable</th>
                        <th className="p-2">Fiscal</th>
                        <th className="p-2">Écart</th>
                    </tr>
                </thead>
                <tbody>
                    {data.map((item) => (
                        <tr key={item.id_amortissement} className="border-t">
                            <td className="p-2">{item.exercice}</td>
                            <td className="p-2">{item.methode}</td>
                            <td className="p-2">{formatPrice(item.annuite_comptable)}</td>
                            <td className="p-2">{formatPrice(item.annuite_fiscale)}</td>
                            <td className="p-2 font-semibold text-red-600">{formatPrice(item.ecart_a_reintegrer)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
export default ListeAmortissements;