import { useRef, useEffect, useState } from 'react';

export const useCanvas = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const contextRef = useRef<CanvasRenderingContext2D | null>(null);
    const [scale, setScale] = useState(1);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const context = canvas.getContext('2d', { alpha: false }); // Optimization: alpha false
        if (!context) return;
        contextRef.current = context;

        const handleResize = () => {
            const { innerWidth, innerHeight } = window;
            const dpr = window.devicePixelRatio || 1;

            canvas.width = innerWidth * dpr;
            canvas.height = innerHeight * dpr;
            canvas.style.width = `${innerWidth}px`;
            canvas.style.height = `${innerHeight}px`;

            context.scale(dpr, dpr);
            context.lineCap = 'round';
            context.lineJoin = 'round';
            setScale(dpr);

            // Re-render would happen here if we had state to redraw
            context.fillStyle = '#ffffff';
            context.fillRect(0, 0, innerWidth, innerHeight);
        };

        handleResize();
        window.addEventListener('resize', handleResize);

        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    return { canvasRef, contextRef, scale };
};
