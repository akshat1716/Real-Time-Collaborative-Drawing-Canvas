import React, { useEffect, useMemo, useRef } from 'react';
import { useDrawing } from '../../hooks/useDrawing';
import { useDrawingStore } from '../../services/store';
import { useSocket } from '../../hooks/useSocket';
import { v4 as uuidv4 } from 'uuid';
import { CursorsOverlay } from '../../components/CursorOverlay/CursorsOverlay';
import { webSocketService } from '../../services/websocket.service';
import { useCallback } from 'react';
import { DrawingEngine } from '../../core/DrawingEngine';
import type { DrawOperation } from '../../types/types';

// Throttle helper
const throttle = (callback: Function, limit: number) => {
    let waiting = false;
    return function (...args: any[]) {
        if (!waiting) {
            callback(...args);
            waiting = true;
            setTimeout(() => {
                waiting = false;
            }, limit);
        }
    }
}

export const Canvas: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const engineRef = useRef<DrawingEngine | null>(null);

    // We strictly use one userId per session for now
    const userId = useMemo(() => uuidv4(), []);

    useSocket(userId);
    const { startDrawing, draw, endDrawing } = useDrawing(canvasRef, userId);

    // Selecting state ensuring shallow comparison where possible or just direct values
    const operations = useDrawingStore(state => state.operations);
    const previewOperation = useDrawingStore(state => state.previewOperation);
    const remotePreviews = useDrawingStore(state => state.remotePreviews);
    const tool = useDrawingStore(state => state.tool);

    // Initialize Engine
    useEffect(() => {
        if (!canvasRef.current) return;

        try {
            const engine = new DrawingEngine(canvasRef.current);
            engineRef.current = engine;

            const handleResize = () => {
                const { innerWidth, innerHeight } = window;
                const dpr = window.devicePixelRatio || 1;
                engine.setSize(innerWidth, innerHeight, dpr);
            };

            handleResize();
            window.addEventListener('resize', handleResize);

            return () => {
                window.removeEventListener('resize', handleResize);
                engine.stopRenderLoop();
            };
        } catch (err) {
            console.error("Failed to initialize DrawingEngine", err);
        }
    }, []);

    // Sync operations to engine
    useEffect(() => {
        const engine = engineRef.current;
        if (!engine) return;

        // The Engine has a `clear` and `executeOperation` model. 
        // We should rebuild the canvas if operations change drastically (like history jump),
        // or just append if it's new. 

        // For simplicity in this step: Clear and Redraw all. 
        engine.clear();

        // precise LWW: Sort by timestamp to ensure correct layering
        // We copy the array to avoid mutating store state if strict mode is on
        const sortedOperations = [...operations].sort((a, b) => a.timestamp - b.timestamp);

        sortedOperations.forEach(op => engine.executeOperation(op));

        // Prepare previews for the engine
        const previews: DrawOperation[] = [];
        if (previewOperation) {
            previews.push(previewOperation);
        }
        previews.push(...Array.from(remotePreviews.values()));

        engine.setPreviews(previews);

    }, [operations, previewOperation, remotePreviews]);

    // Mouse tracking for others
    const handleMouseMove = useCallback(throttle((e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        webSocketService.emit('cursor-move', { x, y });
    }, 50), []);

    return (
        <div className={`w-full h-full relative ${tool === 'brush' ? 'cursor-crosshair' : 'cursor-cell'}`}>
            <CursorsOverlay />
            <canvas
                ref={canvasRef}
                className="block w-full h-full bg-white select-none touch-none"
                onPointerDown={(e) => {
                    (e.target as Element).setPointerCapture(e.pointerId);
                    startDrawing(e);
                }}
                onPointerMove={(e) => {
                    draw(e);
                    handleMouseMove(e);
                }}
                onPointerUp={(e) => {
                    (e.target as Element).releasePointerCapture(e.pointerId);
                    endDrawing();
                }}
                onPointerLeave={endDrawing}
            />
        </div>
    );
};
