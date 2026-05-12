import React, { useState, useEffect } from 'react';
import { amortissementsService } from '../../services/amortissements';
import { formatPrice } from '../../utils/formatters';

const TableauAmortissement = ({ bienId }) => {
    const [plan, setPlan] = useState([]);
    useEffect(() => {
        if (bienId) amortissementsService.getPlan(bienId).then(setPlan);
    }, [bienId]);

    return (
        <div className="bg-white rounded-lg shadow p-4 mt-6">
            <h3 className="text-lg font-bold mb-4">Plan d'Amortissement Complet</h3>
            <table className="w-full text-left">
                <thead className="bg-gray-100">
                    <tr>
                        <th className="p-2">Année</th>
                        <th className="p-2">VNC Début (C)</th>
                        <th className="p-2">Annuité C</th>
                        <th className="p-2">Annuité F</th>
                        <th className="p-2">Écart</th>
                        <th className="p-2">VNC Fin (C)</th>
                    </tr>
                </thead>
                <tbody>
                    {plan.map((row, i) => (
                        <tr key={i} className="border-t">
                            <td className="p-2">{row.annee}</td>
                            <td className="p-2">{formatPrice(row.vnc_debut_c)}</td>
                            <td className="p-2">{formatPrice(row.annuite_c)}</td>
                            <td className="p-2">{formatPrice(row.annuite_f)}</td>
                            <td className="p-2 text-red-600">{formatPrice(row.ecart)}</td>
                            <td className="p-2 font-medium">{formatPrice(row.vnc_fin_c)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
export default TableauAmortissement;