import { useState, useEffect } from 'react';
import { webSocketService } from '../../services/websocket.service';
import { RemoteCursor } from './RemoteCursor';
import type { CursorPosition } from '../../types/types';

export const CursorsOverlay = () => {
    const [cursors, setCursors] = useState<Map<string, CursorPosition>>(new Map());

    useEffect(() => {
        const handleCursorUpdate = (data: CursorPosition) => {
            setCursors(prev => {
                const next = new Map(prev);
                next.set(data.userId, data);
                return next;
            });
        };

        const handleUserLeft = ({ userId }: { userId: string }) => {
            setCursors(prev => {
                const next = new Map(prev);
                next.delete(userId);
                return next;
            });
        };

        const socketInstance = webSocketService.getSocket();
        if (socketInstance) {
            socketInstance.on('cursor-update', handleCursorUpdate);
            socketInstance.on('user-left', handleUserLeft);
        }

        return () => {
            if (socketInstance) {
                socketInstance.off('cursor-update', handleCursorUpdate);
                socketInstance.off('user-left', handleUserLeft);
            }
        };
    }, []);

    return (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {Array.from(cursors.values()).map(cursor => (
                <RemoteCursor
                    key={cursor.userId}
                    x={cursor.x}
                    y={cursor.y}
                    color={cursor.color || '#F59E0B'}
                    userName={cursor.userName || 'User'}
                />
            ))}
        </div>
    );
};
