// frontend/src/components/ia/AssistantIA.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { iaService } from '../../services/ia';

const AssistantIA = () => {
    const navigate = useNavigate();
    const [messages, setMessages] = useState([
        {
            id: 1,
            type: 'assistant',
            content: "Bonjour ! Je suis l'assistant IA d'OKAPI VISION. Je peux vous aider à analyser votre parc immobilier. Posez-moi vos questions !\n\nExemples :\n• Quels biens doivent être remplacés ?\n• Quelles sont les pièces à commander ?\n• Quelle est la santé du parc ?\n• Quels biens sont totalement amortis ?"
        }
    ]);
    const [inputValue, setInputValue] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!inputValue.trim() || loading) return;

        const userQuestion = inputValue.trim();
        
        // Ajouter le message utilisateur
        setMessages(prev => [...prev, {
            id: Date.now(),
            type: 'user',
            content: userQuestion
        }]);
        
        setInputValue('');
        setLoading(true);

        try {
            const result = await iaService.askAssistant(userQuestion);
            
            // Ajouter la réponse de l'assistant
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                type: 'assistant',
                content: result.reponse,
                data: result.donnees
            }]);
        } catch (err) {
            console.error('Erreur assistant:', err);
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                type: 'assistant',
                content: "Désolé, je n'ai pas pu traiter votre question. Veuillez réessayer.",
                isError: true
            }]);
        } finally {
            setLoading(false);
        }
    };

    const handleSuggestionClick = (suggestion) => {
        setInputValue(suggestion);
        // Optionnel : soumettre automatiquement
        // setTimeout(() => handleSubmit(new Event('submit')), 100);
    };

    const suggestions = [
        "Quels biens doivent être remplacés ?",
        "Quelles sont les pièces à commander ?",
        "Quels biens sont totalement amortis ?",
        "Quelle est la santé du parc ?",
        "Quels biens coûtent cher en maintenance ?",
        "Quels sont les biens avec des pannes fréquentes ?"
    ];

    return (
        <div className="flex flex-col h-[calc(100vh-120px)] bg-gray-50 rounded-xl overflow-hidden border border-gray-200">
            {/* En-tête */}
            <div className="bg-blue-600 text-white p-4 flex items-center gap-3">
                <button onClick={() => navigate(-1)} className="text-white hover:text-gray-200">
                    ←
                </button>
                <div className="flex-1">
                    <h1 className="text-xl font-bold flex items-center gap-2">
                        <span>🤖</span> Assistant IA OKAPI VISION
                    </h1>
                    <p className="text-sm text-blue-100">Posez vos questions sur le parc immobilier</p>
                </div>
                <button
                    onClick={() => window.location.reload()}
                    className="text-white hover:text-gray-200 text-sm"
                >
                    🔄
                </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div
                            className={`max-w-[80%] rounded-lg p-3 ${
                                msg.type === 'user'
                                    ? 'bg-blue-600 text-white'
                                    : msg.isError
                                    ? 'bg-red-100 text-red-700 border border-red-200'
                                    : 'bg-white border border-gray-200 text-gray-800'
                            }`}
                        >
                            <div className="whitespace-pre-wrap text-sm">{msg.content}</div>
                            
                            {/* Afficher les données brutes si présentes (déplié par défaut) */}
                            {msg.data && msg.data.length > 0 && (
                                <details className="mt-2 text-xs">
                                    <summary className="cursor-pointer opacity-70">📊 Voir les détails</summary>
                                    <pre className="mt-1 p-2 bg-gray-100 rounded overflow-x-auto">
                                        {JSON.stringify(msg.data, null, 2)}
                                    </pre>
                                </details>
                            )}
                        </div>
                    </div>
                ))}
                
                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-white border border-gray-200 rounded-lg p-3">
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce"></div>
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-100"></div>
                                <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce delay-200"></div>
                                <span className="text-sm text-gray-500 ml-1">L'IA réfléchit...</span>
                            </div>
                        </div>
                    </div>
                )}
                
                <div ref={messagesEndRef} />
            </div>

            {/* Suggestions */}
            {messages.length === 1 && (
                <div className="px-4 py-2 border-t border-gray-200 bg-white">
                    <p className="text-xs text-gray-500 mb-2">Suggestions :</p>
                    <div className="flex flex-wrap gap-2">
                        {suggestions.map((suggestion, idx) => (
                            <button
                                key={idx}
                                onClick={() => handleSuggestionClick(suggestion)}
                                className="px-3 py-1 bg-gray-100 text-gray-600 text-xs rounded-full hover:bg-gray-200 transition"
                            >
                                {suggestion}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Formulaire */}
            <form onSubmit={handleSubmit} className="p-4 bg-white border-t border-gray-200">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Posez votre question..."
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        disabled={loading}
                    />
                    <button
                        type="submit"
                        disabled={loading || !inputValue.trim()}
                        className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
                    >
                        {loading ? '...' : 'Envoyer'}
                    </button>
                </div>
                <p className="text-xs text-gray-400 mt-2 text-center">
                    L'assistant analyse les données en temps réel (biens, pannes, maintenances, amortissements, stocks)
                </p>
            </form>
        </div>
    );
};

export default AssistantIA;