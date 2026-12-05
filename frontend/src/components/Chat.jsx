import { useState, useEffect, useRef } from 'react';

function Chat({ socket, roomId, pseudo }) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [error, setError] = useState('');
    const messagesEndRef = useRef(null);

    // Scroll automatique vers le bas
    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    // Écouter les événements Socket.IO
    useEffect(() => {
        if (!socket) return;

        // Réception d'un nouveau message
        const handleMessage = (message) => {
            setMessages((prev) => [...prev, message]);
        };

        // Réception de l'historique à l'arrivée
        const handleHistory = (history) => {
            setMessages(history || []);
        };

        // Erreurs venant du serveur
        const handleError = (err) => {
            setError(err.message);
            setTimeout(() => setError(''), 3000); // disparaît après 3s
        };

        socket.on('chat-message', handleMessage);
        socket.on('chat-history', handleHistory);
        socket.on('chat-error', handleError);

        // Nettoyage
        return () => {
            socket.off('chat-message', handleMessage);
            socket.off('chat-history', handleHistory);
            socket.off('chat-error', handleError);
        };
    }, [socket]);

    // Envoyer un message
    const sendMessage = (e) => {
        e.preventDefault();

        const content = input.trim();

        if (!content) {
            setError('Le message ne peut pas être vide');
            return;
        }

        if (content.length > 300) {
            setError('Le message est trop long (max 300 caractères)');
            return;
        }

        if (!socket || !roomId || !pseudo) return;

        socket.emit('chat-message', {
            roomId,
            pseudo,
            content
        });

        setInput('');
        setError('');
    };

    // Formater l'heure
    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <div className="flex flex-col h-full bg-gray-900 text-white rounded-lg overflow-hidden">

            {/* Zone des messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 && (
                    <p className="text-gray-400 text-center text-sm">Aucun message pour le moment...</p>
                )}

                {messages.map((msg) => (
                    <div key={msg.id} className="flex flex-col">
                        <div className="flex items-baseline gap-2">
                            <span className="font-semibold text-blue-400">{msg.pseudo}</span>
                            <span className="text-xs text-gray-500">{formatTime(msg.timestamp)}</span>
                        </div>
                        <p className="text-gray-200 break-words">{msg.content}</p>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>

            {/* Message d'erreur */}
            {error && (
                <div className="bg-red-600 text-white text-sm px-4 py-2">
                    {error}
                </div>
            )}

            {/* Zone de saisie */}
            <form onSubmit={sendMessage} className="p-3 border-t border-gray-700 flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Écris un message..."
                    maxLength={300}
                    className="flex-1 bg-gray-800 text-white rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                    type="submit"
                    className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium transition"
                >
                    Envoyer
                </button>
            </form>
        </div>
    );
}

export default Chat;