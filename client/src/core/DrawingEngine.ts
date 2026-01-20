import type { DrawOperation, Point } from '../types/types';
import { PathSimplifier } from './PathSimplifier';

interface DirtyRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * Handles all canvas rendering operations including optimization techniques.
 * Uses OffscreenCanvas for performance and dirty rectangle tracking for efficient updates.
 */
export class DrawingEngine {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private offscreenCanvas: OffscreenCanvas;
    private offscreenCtx: OffscreenCanvasRenderingContext2D;

    // Track modified regions to minimize redraw area
    private dirtyRegions: Set<DirtyRect> = new Set();
    private animationFrameId: number | null = null;

    private scalingFactor: number = 1;
    private previews: DrawOperation[] = [];

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
        if (!ctx) throw new Error('Could not get canvas context');
        this.ctx = ctx;

        // Initialize offscreen canvas
        this.offscreenCanvas = new OffscreenCanvas(canvas.width, canvas.height);
        const offCtx = this.offscreenCanvas.getContext('2d');
        if (!offCtx) throw new Error('Could not get offscreen context');
        this.offscreenCtx = offCtx;

        this.startRenderLoop();
    }

    /**
     * Updates the canvas size and handles high-DPI scaling.
     * @param width New width in CSS pixels
     * @param height New height in CSS pixels
     * @param dpr Device Pixel Ratio
     */
    public setSize(width: number, height: number, dpr: number) {
        this.scalingFactor = dpr;

        this.canvas.width = width * dpr;
        this.canvas.height = height * dpr;
        this.canvas.style.width = `${width}px`;
        this.canvas.style.height = `${height}px`;

        this.ctx.scale(dpr, dpr);
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';

        this.offscreenCanvas.width = width * dpr;
        this.offscreenCanvas.height = height * dpr;

        this.offscreenCtx.scale(dpr, dpr);
        this.offscreenCtx.lineCap = 'round';
        this.offscreenCtx.lineJoin = 'round';

        this.clear();
    }

    private startRenderLoop() {
        if (this.animationFrameId) return;

        const loop = () => {
            if (this.dirtyRegions.size > 0) {
                this.redrawDirtyRegions();
                // Draw previews after restoring background
                this.drawPreviews();

                this.dirtyRegions.clear();
            }
            this.animationFrameId = requestAnimationFrame(loop);
        };
        loop();
    }

    public stopRenderLoop() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    public clear() {
        const width = this.canvas.width / this.scalingFactor;
        const height = this.canvas.height / this.scalingFactor;

        this.offscreenCtx.fillStyle = '#ffffff';
        this.offscreenCtx.fillRect(0, 0, width, height);

        this.addDirtyRect({ x: 0, y: 0, width, height });
    }

    public executeOperation(operation: DrawOperation) {
        const { tool, points, width } = operation.data;
        if (!points || points.length === 0) return;

        const simplifiedPoints = (tool === 'brush' || tool === 'eraser')
            ? PathSimplifier.simplify(points, 0.5)
            : points;

        this.drawToContext(this.offscreenCtx, { ...operation.data, points: simplifiedPoints });

        const rect = this.calculateBoundingBox(simplifiedPoints, width);
        this.addDirtyRect(rect);
    }

    public setPreviews(flushedPreviews: DrawOperation[]) {
        // 1. Mark old previews area as dirty (to clear them)
        this.previews.forEach(op => {
            const rect = this.calculateBoundingBox(op.data.points, op.data.width);
            this.addDirtyRect(rect);
        });

        // 2. Set new previews
        this.previews = flushedPreviews;

        // 3. Mark new previews area as dirty (to draw them)
        this.previews.forEach(op => {
            const rect = this.calculateBoundingBox(op.data.points, op.data.width);
            this.addDirtyRect(rect);
        });
    }

    private drawPreviews() {
        this.previews.forEach(op => {
            // For previews we interpret points directly
            // We don't simplify excessively to maintain responsiveness? 
            // Or we do simplify to match final look?
            // Let's just draw raw for responsiveness.
            this.drawToContext(this.ctx, op.data);
        });
    }

    private drawToContext(ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D, data: any) {
        const { points, color, width, opacity, tool } = data;

        ctx.save();
        ctx.beginPath();
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalAlpha = opacity;

        if (tool === 'eraser') {
            // If drawing on main context (screen) for preview, destination-out works 
            // but it would punch through to transparent (showing CSS background if any, or white if canvas is transparent).
            // Canvas has CSS bg-white but strictly it is transparent by default.
            // But we filled offscreen with white.
            // Screen canvas, we rely on offscreen copy.

            // If we use destination-out on screen canvas, we erase pixels. 
            // If canvas DOM element is over white background, it looks white.

            ctx.globalCompositeOperation = 'destination-out';
            ctx.strokeStyle = 'rgba(0,0,0,1)';
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = color;
        }

        if (tool === 'rectangle') {
            if (points.length >= 2) {
                const start = points[0];
                const end = points[points.length - 1];
                const w = end.x - start.x;
                const h = end.y - start.y;
                ctx.strokeRect(start.x, start.y, w, h);
            }
        } else {
            if (points.length > 0) {
                ctx.moveTo(points[0].x, points[0].y);
                for (let i = 1; i < points.length; i++) {
                    ctx.lineTo(points[i].x, points[i].y);
                }
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    private calculateBoundingBox(points: Point[], lineWidth: number): DirtyRect {
        if (!points || points.length === 0) return { x: 0, y: 0, width: 0, height: 0 };

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

        for (const p of points) {
            minX = Math.min(minX, p.x);
            minY = Math.min(minY, p.y);
            maxX = Math.max(maxX, p.x);
            maxY = Math.max(maxY, p.y);
        }

        const padding = lineWidth + 5; // Extra padding for caps/joins
        return {
            x: minX - padding,
            y: minY - padding,
            width: (maxX - minX) + (padding * 2),
            height: (maxY - minY) + (padding * 2)
        };
    }

    private addDirtyRect(rect: DirtyRect) {
        if (rect.width <= 0 || rect.height <= 0) return;
        this.dirtyRegions.add(rect);
        // Optimization: if too many dirty regions, merge them?
        // Or if one is huge, just clear all?
    }

    private redrawDirtyRegions() {
        const dpr = this.scalingFactor;

        this.dirtyRegions.forEach(rect => {
            const sx = Math.floor(rect.x * dpr);
            const sy = Math.floor(rect.y * dpr);
            const sWidth = Math.ceil(rect.width * dpr);
            const sHeight = Math.ceil(rect.height * dpr);

            try {
                // Bounds check
                if (sx + sWidth > this.offscreenCanvas.width || sy + sHeight > this.offscreenCanvas.height || sx < 0 || sy < 0) {
                    // Safer fallback
                    this.ctx.drawImage(this.offscreenCanvas, 0, 0);
                    return;
                }

                this.ctx.drawImage(
                    this.offscreenCanvas,
                    sx, sy, sWidth, sHeight,
                    rect.x, rect.y, rect.width, rect.height
                );
            } catch (e) {
                // ignore
            }
        });
    }

    public getContext() {
        return this.ctx;
    }
}
