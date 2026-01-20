import { useState, useEffect } from 'react';
import { webSocketService } from '../../services/websocket.service';

export const ConnectionStatus = () => {
    const [isConnected, setIsConnected] = useState(false);
    const [transport, setTransport] = useState('N/A');

    useEffect(() => {
        const socket = webSocketService.getSocket();

        const onConnect = () => {
            setIsConnected(true);
            setTransport(socket?.io.engine.transport.name || 'N/A');

            socket?.io.engine.on('upgrade', (transport) => {
                setTransport(transport.name);
            });
        };

        const onDisconnect = () => {
            setIsConnected(false);
            setTransport('N/A');
        };

        if (socket?.connected) {
            onConnect();
        }

        socket?.on('connect', onConnect);
        socket?.on('disconnect', onDisconnect);

        return () => {
            socket?.off('connect', onConnect);
            socket?.off('disconnect', onDisconnect);
        };
    }, []);

    return (
        <div className="absolute bottom-4 left-4 z-50 flex items-center gap-2 px-3 py-1.5 bg-white/90 backdrop-blur-sm rounded-full shadow-sm border border-gray-200 text-xs font-medium text-gray-500 pointer-events-none select-none">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
            <span>{isConnected ? 'Connected' : 'Connecting...'}</span>
            {isConnected && <span className="opacity-50 border-l pl-2 border-gray-300">{transport}</span>}
        </div>
    );
};
