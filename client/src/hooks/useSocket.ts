import { useEffect, useState } from 'react';
import { webSocketService } from '../services/websocket.service';
import { useDrawingStore } from '../services/store';
import type { DrawOperation } from '../types/types';


export const useSocket = (
    userId: string
) => {

    const { addOperation, setOperations, undoOperation, setRemotePreview } = useDrawingStore();
    const [socket, setSocket] = useState(webSocketService.getSocket());

    useEffect(() => {
        webSocketService.connect(userId);
        const socketInstance = webSocketService.getSocket();
        setSocket(socketInstance);

        if (!socketInstance) return;

        socketInstance.auth = { userId };

        // Add error handlers
        socketInstance.on('connect_error', (error) => {
            console.warn('Socket connection error:', error.message);
        });

        socketInstance.on('disconnect', (reason) => {
            console.warn('Socket disconnected:', reason);
        });

        // ... (rest of the listeners same, just attached to socketInstance)

        // Track remote drawing operations for real-time preview
        const remoteOps = new Map<string, DrawOperation>();

        socketInstance.on('draw-start', (data) => {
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

        socketInstance.on('draw-move', (data) => {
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

        socketInstance.on('draw-end', (data) => {
            // Remove preview, operation will come via 'operation' event
            remoteOps.delete(data.operationId);
            setRemotePreview(data.operationId, null);
        });

        socketInstance.on('operation', (op) => {
            // Only add if it's not from us (we already added it locally)
            if (op.userId !== userId) {
                addOperation(op);
            }
            // Clear any preview for this operation
            remoteOps.delete(op.id);
            setRemotePreview(op.id, null);
        });

        socketInstance.on('full-sync', (state) => {
            setOperations(state.operations);
        });

        socketInstance.on('undo', () => {
            undoOperation();
        });

        socketInstance.on('redo', () => {
            // Redo will be handled by the operation event that comes after
        });

        socketInstance.on('clear-canvas', () => {
            setOperations([]);
            remoteOps.clear();
        });

        return () => {
            webSocketService.disconnect();
        };
    }, [userId, addOperation, setOperations, undoOperation, setRemotePreview]);

    return socket;
};
