import React from 'react';

const Card = ({ 
  children, 
  className = '',
  title,
  subtitle,
  icon,
  actions 
}) => {
  return (
    <div className={`bg-white rounded-xl shadow-card border border-gray-100 overflow-hidden ${className}`}>
      {(title || actions) && (
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
          <div className="flex items-center gap-3">
            {icon && <div className="text-primary-500">{icon}</div>}
            <div>
              {title && <h3 className="text-lg font-semibold text-gray-900">{title}</h3>}
              {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
            </div>
          </div>
          {actions && <div>{actions}</div>}
        </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  );
};

export default Card;