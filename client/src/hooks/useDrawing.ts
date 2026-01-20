import { useRef, useCallback, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useDrawingStore } from '../services/store';
import type { DrawOperation } from '../types/types';
import { webSocketService } from '../services/websocket.service';

export const useDrawing = (
    canvasRef: React.RefObject<HTMLCanvasElement>,
    userId: string
) => {
    const [isDrawing, setIsDrawing] = useState(false);
    const { tool, color, width, opacity, setPreviewOperation, addOperation } = useDrawingStore();

    // We keep a local ref of points to avoid dependency issues in callbacks, 
    // but we mostly push to store.
    const currentPoints = useRef<{ x: number, y: number }[]>([]);
    const currentOpId = useRef<string | null>(null);

    const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault(); // Prevent default to avoid issues
        const canvas = canvasRef.current;
        if (!canvas) {
            console.warn('Canvas ref is null');
            return;
        }
        console.log('Start drawing event fired'); // Debug

        // Calculate coordinates
        const rect = canvas.getBoundingClientRect();
        let clientX, clientY;

        if ('touches' in e) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = (e as React.MouseEvent).clientX;
            clientY = (e as React.MouseEvent).clientY;
        }

        const x = clientX - rect.left;
        const y = clientY - rect.top;

        setIsDrawing(true);
        currentPoints.current = [{ x, y }];
        currentOpId.current = uuidv4();

        const op: DrawOperation = {
            id: currentOpId.current,
            userId,
            roomId: 'default',
            type: 'path',
            timestamp: Date.now(),
            data: {
                points: currentPoints.current,
                color,
                width,
                opacity,
                tool
            }
        };

        setPreviewOperation(op);

        // Emit draw-start for real-time sync
        webSocketService.emit('draw-start', {
            operationId: currentOpId.current,
            tool,
            x: currentPoints.current[0].x,
            y: currentPoints.current[0].y,
            color,
            width,
            opacity
        });
    }, [tool, color, width, opacity, userId, setPreviewOperation, canvasRef]);

    const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault(); // Prevent default
        if (!isDrawing || !currentOpId.current) return;
        const canvas = canvasRef.current;
        if (!canvas) return;

        const rect = canvas.getBoundingClientRect();
        let clientX, clientY;
        if ('touches' in e) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = (e as React.MouseEvent).clientX;
            clientY = (e as React.MouseEvent).clientY;
        }
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        if (tool === 'rectangle') {
            // For rectangle, we only need start point and current point
            // But to keep data consistent, we can store [start, current]
            const start = currentPoints.current[0];
            currentPoints.current = [start, { x, y }];
        } else {
            // Brush/Eraser: append
            currentPoints.current.push({ x, y });
        }

        const op: DrawOperation = {
            id: currentOpId.current,
            userId,
            roomId: 'default',
            type: 'path',
            timestamp: Date.now(),
            data: {
                points: [...currentPoints.current],
                color,
                width,
                opacity,
                tool
            }
        };

        setPreviewOperation(op);

        // Emit draw-move for real-time sync
        webSocketService.emit('draw-move', {
            operationId: currentOpId.current,
            points: [...currentPoints.current]
        });

    }, [isDrawing, tool, color, width, opacity, userId, setPreviewOperation, canvasRef]);

    const endDrawing = useCallback(() => {
        if (!isDrawing || !currentOpId.current) return;

        setIsDrawing(false);

        const op: DrawOperation = {
            id: currentOpId.current,
            userId,
            roomId: 'default',
            type: 'path',
            timestamp: Date.now(),
            data: {
                points: currentPoints.current,
                color,
                width,
                opacity,
                tool
            }
        };

        // Commit to store (local)
        addOperation(op);
        // Clear preview
        setPreviewOperation(null);

        // Emit draw-end and operation to server
        webSocketService.emit('draw-end', { operationId: currentOpId.current });
        webSocketService.emit('operation', op);

        currentPoints.current = [];
        currentOpId.current = null;

    }, [isDrawing, tool, color, width, opacity, userId, addOperation, setPreviewOperation]);

    return { startDrawing, draw, endDrawing };
};
