import React, { useEffect, useMemo } from 'react';
import { useCanvas } from '../../hooks/useCanvas';
import { useDrawing } from '../../hooks/useDrawing';
import { useDrawingStore } from '../../services/store';
import { useSocket } from '../../hooks/useSocket';
import { v4 as uuidv4 } from 'uuid';
import { CursorsOverlay } from '../../components/CursorOverlay/CursorsOverlay';
import { socket } from '../../services/socket';
import { useCallback } from 'react';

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
    const { canvasRef, contextRef } = useCanvas();
    const userId = useMemo(() => uuidv4(), []);
    useSocket(userId);

    const { startDrawing, draw, endDrawing } = useDrawing(canvasRef, userId);
    const { tool, operations, previewOperation, remotePreviews } = useDrawingStore();

    // Redraw effect
    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = contextRef.current;
        if (!canvas || !ctx) return;

        const dpr = window.devicePixelRatio || 1;
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        // Save current transform
        ctx.save();
        
        // Clear and fill background (reset transform temporarily to clear entire canvas)
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Restore transform and ensure DPR scaling is set
        ctx.restore();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const renderOp = (op: any) => {
            const { points, color, width, opacity, tool } = op.data;
            if (points.length < 1) return;

            ctx.save();
            ctx.beginPath();
            ctx.lineWidth = width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.globalAlpha = opacity;

            if (tool === 'eraser') {
                ctx.globalCompositeOperation = 'destination-out';
                ctx.strokeStyle = 'rgba(0,0,0,1)'; // Color doesn't matter for destination-out
            } else {
                ctx.strokeStyle = color;
            }

            if (tool === 'rectangle') {
                if (points.length < 2) return;
                const start = points[0];
                const end = points[points.length - 1]; // Use last point as current end
                const w = end.x - start.x;
                const h = end.y - start.y;
                ctx.strokeRect(start.x, start.y, w, h);
            } else {
                ctx.moveTo(points[0].x, points[0].y);
                for (let i = 1; i < points.length; i++) {
                    ctx.lineTo(points[i].x, points[i].y);
                }
                ctx.stroke();
            }
            ctx.restore();
        };

        // Redraw all committed operations
        operations.forEach(renderOp);

        // Render local preview if exists
        if (previewOperation) {
            renderOp(previewOperation);
        }

        // Render remote previews for real-time drawing
        remotePreviews.forEach((op) => {
            renderOp(op);
        });

        // Transform is already set above, no need to restore

    }, [operations, previewOperation, remotePreviews, canvasRef, contextRef]);

    // Also we need to make sure useDrawing adds the operation to store LOCALLY too.
    // Currently useDrawing emits 'operation' but doesn't add to store. 
    // It relies on server echoing it back? 
    // RoomManager: `socket.to(roomId).emit('operation', op);` -> this only sends to OTHERS.
    // So the sender does NOT receive 'operation' back.
    // So the sender must add to store locally.

    // I need to update useDrawing to addOperation(op) locally.

    const handleMouseMove = useCallback(throttle((e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;

        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        socket.emit('cursor-move', { x, y });
    }, 50), [canvasRef]);

    return (
        <div className={`w-full h-full relative ${tool === 'brush' ? 'cursor-crosshair' : 'cursor-cell'}`}>
            <CursorsOverlay />
            <canvas
                ref={canvasRef}
                className="block w-full h-full bg-white"
                style={{ touchAction: 'none', cursor: tool === 'brush' ? 'crosshair' : 'default' }}
                onMouseDown={(e) => {
                    e.preventDefault();
                    startDrawing(e);
                }}
                onMouseMove={(e) => {
                    e.preventDefault();
                    draw(e);
                    handleMouseMove(e);
                }}
                onMouseUp={(e) => {
                    e.preventDefault();
                    endDrawing();
                }}
                onMouseLeave={(e) => {
                    e.preventDefault();
                    endDrawing();
                }}
                onTouchStart={(e) => {
                    e.preventDefault();
                    startDrawing(e);
                }}
                onTouchMove={(e) => {
                    e.preventDefault();
                    draw(e);
                }}
                onTouchEnd={(e) => {
                    e.preventDefault();
                    endDrawing();
                }}
            />
        </div>
    );
};
