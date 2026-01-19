import { useEffect } from 'react';
import { socket } from '../services/socket';
import { useDrawingStore } from '../services/store';
import type { DrawOperation } from '../types/types';


export const useSocket = (
    userId: string
) => {

    const { addOperation, setOperations, undoOperation, setRemotePreview } = useDrawingStore();

    useEffect(() => {
        socket.auth = { userId };
        
        // Add error handlers before connecting
        socket.on('connect_error', (error) => {
            console.warn('Socket connection error:', error.message);
            console.warn('Make sure the server is running on http://localhost:3000');
        });

        socket.on('disconnect', (reason) => {
            console.warn('Socket disconnected:', reason);
        });

        socket.connect();

        socket.on('connect', () => {
            console.log('Connected to server');
            socket.emit('join-room', { roomId: 'default', userId, userName: 'User-' + userId.slice(0, 4) });
        });

        // Track remote drawing operations for real-time preview
        const remoteOps = new Map<string, DrawOperation>();

        socket.on('draw-start', (data) => {
            // Server uses socket.to() which excludes sender, so these are always remote
            if (data.operationId && !remoteOps.has(data.operationId)) {
                const op: DrawOperation = {
                    id: data.operationId,
                    userId: '', // Will be set by draw-move
                    roomId: 'default',
                    type: 'path',
                    timestamp: Date.now(),
                    data: {
                        points: [{ x: data.x, y: data.y }],
                        color: data.color,
                        width: data.width,
                        opacity: data.opacity,
                        tool: data.tool
                    }
                };
                remoteOps.set(data.operationId, op);
                setRemotePreview(data.operationId, op);
            }
        });

        socket.on('draw-move', (data) => {
            const existing = remoteOps.get(data.operationId);
            if (existing) {
                const updated: DrawOperation = {
                    ...existing,
                    data: {
                        ...existing.data,
                        points: data.points
                    }
                };
                remoteOps.set(data.operationId, updated);
                setRemotePreview(data.operationId, updated);
            }
        });

        socket.on('draw-end', (data) => {
            // Remove preview, operation will come via 'operation' event
            remoteOps.delete(data.operationId);
            setRemotePreview(data.operationId, null);
        });

        socket.on('operation', (op) => {
            // Only add if it's not from us (we already added it locally)
            if (op.userId !== userId) {
                addOperation(op);
            }
            // Clear any preview for this operation
            remoteOps.delete(op.id);
            setRemotePreview(op.id, null);
        });

        socket.on('full-sync', (state) => {
            setOperations(state.operations);
        });

        socket.on('undo', () => {
            undoOperation();
        });

        socket.on('redo', () => {
            // Redo will be handled by the operation event that comes after
        });

        socket.on('clear-canvas', () => {
            setOperations([]);
            remoteOps.clear();
        });

        return () => {
            socket.off('connect');
            socket.off('connect_error');
            socket.off('disconnect');
            socket.off('draw-start');
            socket.off('draw-move');
            socket.off('draw-end');
            socket.off('operation');
            socket.off('full-sync');
            socket.off('undo');
            socket.off('redo');
            socket.off('clear-canvas');
            socket.disconnect();
        };
    }, [userId, addOperation, setOperations, undoOperation, setRemotePreview]);

    return socket;
};
