import React from 'react';
import { useDrawingStore } from '../../services/store';
import { webSocketService } from '../../services/websocket.service';
import clsx from 'clsx';

export const Toolbar: React.FC = () => {
    const { tool, setTool, color, setColor, width, setWidth, opacity, setOpacity } = useDrawingStore();

    return (
        <div className="flex items-center gap-4">
            <div className="flex gap-1 bg-gray-100 p-1 rounded-md">
                <button
                    onClick={() => setTool('brush')}
                    className={clsx(
                        "px-3 py-1 rounded text-sm font-medium transition-colors",
                        tool === 'brush' ? "bg-white shadow text-blue-600" : "text-gray-600 hover:bg-gray-200"
                    )}
                >
                    Brush
                </button>
                <button
                    onClick={() => setTool('eraser')}
                    className={`p-2 rounded ${tool === 'eraser' ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100 text-gray-700'}`}
                    title="Eraser"
                >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 19H5V8l7-7 7 7V19z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
                <button
                    onClick={() => setTool('rectangle')}
                    className={`p-2 rounded ${tool === 'rectangle' ? 'bg-blue-100 text-blue-600' : 'hover:bg-gray-100 text-gray-700'}`}
                    title="Rectangle"
                >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" strokeWidth={2} />
                    </svg>
                </button>
            </div>

            <div className="h-6 w-px bg-gray-300" />

            <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-gray-500 uppercase">Color</label>
                <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-8 h-8 rounded cursor-pointer border-0 p-0 overflow-hidden"
                />
            </div>

            <div className="h-6 w-px bg-gray-300 mx-2" />

            <div className="flex flex-col w-32">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Size</span>
                    <span>{width}px</span>
                </div>
                <input
                    type="range"
                    min="1"
                    max="50"
                    value={width}
                    onChange={(e) => setWidth(parseInt(e.target.value))}
                    className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
            </div>

            <div className="flex flex-col w-32">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>Opacity</span>
                    <span>{Math.round(opacity * 100)}%</span>
                </div>
                <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.1"
                    value={opacity}
                    onChange={(e) => setOpacity(parseFloat(e.target.value))}
                    className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
            </div>

            <div className="h-8 w-px bg-gray-200" />

            <div className="flex gap-2">
                <button
                    onClick={() => {
                        useDrawingStore.getState().undoOperation();
                        webSocketService.emit('undo', {});
                    }}
                    className="p-2 rounded hover:bg-gray-100 text-gray-700"
                    title="Undo (Global)"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 10h10a5 5 0 0 1 5 5v2" />
                        <path d="M3 10l6-6" />
                        <path d="M3 10l6 6" />
                    </svg>
                </button>
                <button
                    onClick={() => {
                        useDrawingStore.getState().redoOperation();
                        webSocketService.emit('redo', {});
                    }}
                    className="p-2 rounded hover:bg-gray-100 text-gray-700"
                    title="Redo (Global)"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 10h-10a5 5 0 0 0-5 5v2" />
                        <path d="M21 10l-6-6" />
                        <path d="M21 10l-6 6" />
                    </svg>
                </button>
                <button
                    onClick={() => {
                        useDrawingStore.getState().setOperations([]);
                        webSocketService.emit('clear-canvas', {});
                    }}
                    className="p-2 rounded hover:bg-red-100 text-red-600"
                    title="Clear Canvas"
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M19 6L5 19M6 6l13 13" />
                    </svg>
                </button>
            </div>
        </div>
    );
};
