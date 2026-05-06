import React from 'react';

const LoadingSpinner = ({ fullScreen = false, size = 'md', message = 'Chargement...' }) => {
  const sizes = {
    sm: 'w-8 h-8 border-2',
    md: 'w-12 h-12 border-4',
    lg: 'w-16 h-16 border-4',
  };

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="text-center">
          <div className={`spinner ${sizes[size]}`} />
          <p className="mt-4 text-gray-600">{message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-12">
      <div className={`spinner ${sizes[size]}`} />
      {message && <p className="mt-4 text-gray-500">{message}</p>}
    </div>
  );
};

export default LoadingSpinner;