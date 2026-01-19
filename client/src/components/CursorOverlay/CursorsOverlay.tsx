import { useState, useEffect } from 'react';
import { socket } from '../../services/socket';
import { RemoteCursor } from './RemoteCursor';
import type { CursorPosition } from '../../types/types';

export const CursorsOverlay = () => {
    const [cursors, setCursors] = useState<Map<string, CursorPosition>>(new Map());

    useEffect(() => {
        const handleCursorUpdate = (data: CursorPosition) => {
            // Debounce? RAF? React state might be slow for 60fps cursors.
            // But for < 10 users it's fine.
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

        socket.on('cursor-update', handleCursorUpdate);
        socket.on('user-left', handleUserLeft); // Also clear cursor on leave

        return () => {
            socket.off('cursor-update', handleCursorUpdate);
            socket.off('user-left', handleUserLeft);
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
