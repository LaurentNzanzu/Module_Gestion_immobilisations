// frontend/src/components/common/PrintHeader.jsx
import React from 'react';

const PrintHeader = ({ title, subtitle, documentRef, date }) => {
  const currentDate = date || new Date().toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  return (
    <div className="mb-5 print:mb-5">
      {/* Bordure supérieure */}
      <div className="border-t-4 border-green-700 mb-3"></div>
      
      <div className="flex justify-between items-start flex-wrap gap-4">
        {/* Logo et informations société */}
        <div className="flex gap-3 items-center">
          <div className="w-12 h-12 bg-gradient-to-br from-green-700 to-green-800 rounded-xl flex items-center justify-center">
            <span className="text-3xl">🌾</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-green-700 tracking-wide m-0">OKAPI AGROBUSINESS</h1>
            <p className="text-xs text-gray-500 my-0.5">Société Privée à Responsabilité Limitée</p>
            <div className="text-[9px] text-gray-400 mt-1">
              <span>RCCM: CD/KNG/RCCM/21-B-03234</span>
              <span className="mx-1">|</span>
              <span>Id. Nat.: 01-A0101-N93880K</span>
              <span className="mx-1">|</span>
              <span>Impôt: A2283297Q</span>
            </div>
          </div>
        </div>

        {/* Informations du document */}
        <div className="text-right border-l-2 border-green-700 pl-4">
          <div className="flex items-center gap-1.5">
            <span className="text-2xl">📄</span>
            <span className="text-base font-bold text-gray-800">{title}</span>
          </div>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
          <div className="mt-2 text-[10px] text-gray-400">
            {documentRef && <div className="block">N°: {documentRef}</div>}
            <div className="block">Date: {currentDate}</div>
          </div>
        </div>
      </div>

      {/* Bordure inférieure */}
      <div className="border-b border-gray-200 mt-3 mb-5"></div>
    </div>
  );
};

export default PrintHeader;