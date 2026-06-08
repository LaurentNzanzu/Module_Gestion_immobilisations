// frontend/src/context/LanguageContext.jsx
import React, { createContext, useState, useContext, useEffect } from 'react';
import { translations } from '../i18n/translations';

const LanguageContext = createContext();

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within LanguageProvider');
    }
    return context;
};

export const LanguageProvider = ({ children }) => {
    const [language, setLanguage] = useState(() => {
        const savedLanguage = localStorage.getItem('language');
        return savedLanguage || 'fr';
    });
    
    const [t, setT] = useState(() => translations[language] || translations.fr);

    useEffect(() => {
        const newTranslations = translations[language] || translations.fr;
        setT(newTranslations);
        localStorage.setItem('language', language);
        document.documentElement.lang = language;
    }, [language]);

    const changeLanguage = (lang) => {
        if (translations[lang]) {
            setLanguage(lang);
        }
    };

    const translate = (key, params = {}) => {
        let text = t[key] || key;
        Object.keys(params).forEach(param => {
            text = text.replace(`{${param}}`, params[param]);
        });
        return text;
    };

    return (
        <LanguageContext.Provider value={{ language, changeLanguage, t: translate }}>
            {children}
        </LanguageContext.Provider>
    );
};