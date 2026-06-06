// frontend/src/components/ia/AssistantWidget.jsx
import React, { useState } from 'react';
import { iaService } from '../../services/ia';

const AssistantWidget = ({ onFullPage }) => {
    const [question, setQuestion] = useState('');
    const [reponse, setReponse] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [isOpen, setIsOpen] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!question.trim()) return;

        setLoading(true);
        setError(null);

        try {
            const result = await iaService.askAssistant(question);
            setReponse(result.reponse);
        } catch (err) {
            console.error('Erreur assistant:', err);
            setError(err.response?.data?.detail || 'Impossible de traiter votre question');
        } finally {
            setLoading(false);
        }
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition-all z-50"
                title="Assistant IA"
            >
                <span className="text-2xl">🤖</span>
            </button>
        );
    }

    return (
        <div className="fixed bottom-6 right-6 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
            {/* En-tête */}
            <div className="bg-blue-600 text-white p-4 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <span className="text-xl">🤖</span>
                    <h3 className="font-semibold">Assistant OKAPI VISION</h3>
                </div>
                <button onClick={() => setIsOpen(false)} className="text-white hover:text-gray-200">
                    ✕
                </button>
            </div>

            {/* Corps */}
            <div className="h-80 overflow-y-auto p-4 bg-gray-50">
                {reponse ? (
                    <div className="bg-blue-50 rounded-lg p-3 mb-3">
                        <p className="text-sm text-gray-800">{reponse}</p>
                    </div>
                ) : (
                    <div className="text-center text-gray-400 py-8">
                        <p className="text-4xl mb-2">🤖</p>
                        <p className="text-sm">Posez votre question sur le parc immobilier</p>
                        <div className="mt-4 text-xs text-left space-y-1">
                            <p className="font-medium text-gray-500">Exemples :</p>
                            <p>• Quels biens doivent être remplacés ?</p>
                            <p>• Quelles sont les pièces à commander ?</p>
                            <p>• Quelle est la santé du parc ?</p>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="bg-red-50 text-red-600 p-2 rounded-lg text-sm mb-3">
                        {error}
                    </div>
                )}

                {loading && (
                    <div className="flex justify-center py-4">
                        <div className="animate-pulse text-blue-500">🤔 Analyse en cours...</div>
                    </div>
                )}
            </div>

            {/* Formulaire */}
            <form onSubmit={handleSubmit} className="p-3 border-t border-gray-200 bg-white">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Posez votre question..."
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        disabled={loading}
                    />
                    <button
                        type="submit"
                        disabled={loading || !question.trim()}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                        Envoyer
                    </button>
                </div>
                {onFullPage && (
                    <button
                        type="button"
                        onClick={onFullPage}
                        className="mt-2 text-xs text-blue-500 hover:text-blue-700 w-full text-center"
                    >
                        Ouvrir en plein écran →
                    </button>
                )}
            </form>
        </div>
    );
};

export default AssistantWidget;