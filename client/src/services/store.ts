import { create } from 'zustand';
import type { DrawOperation } from '../types/types';

interface DrawingState {
    tool: 'brush' | 'eraser' | 'rectangle';
    color: string;
    width: number;
    opacity: number;
    operations: DrawOperation[];
    previewOperation: DrawOperation | null;
    remotePreviews: Map<string, DrawOperation>; // operationId -> operation
    setTool: (tool: 'brush' | 'eraser' | 'rectangle') => void;
    setColor: (color: string) => void;
    setWidth: (width: number) => void;
    setOpacity: (opacity: number) => void;
    addOperation: (operation: DrawOperation) => void;
    setOperations: (operations: DrawOperation[]) => void;
    setPreviewOperation: (operation: DrawOperation | null) => void;
    setRemotePreview: (operationId: string, operation: DrawOperation | null) => void;
    undoOperation: () => void;
    redoOperation: (operation: DrawOperation) => void;
}

export const useDrawingStore = create<DrawingState>((set) => ({
    tool: 'brush',
    color: '#000000',
    width: 5,
    opacity: 1,
    operations: [],
    previewOperation: null,
    remotePreviews: new Map(),
    setTool: (tool) => set({ tool }),
    setColor: (color) => set({ color }),
    setWidth: (width) => set({ width }),
    setOpacity: (opacity) => set({ opacity }),
    addOperation: (operation) => set((state) => ({ operations: [...state.operations, operation] })),
    setOperations: (operations) => set({ operations }),
    setPreviewOperation: (previewOperation) => set({ previewOperation }),
    setRemotePreview: (operationId, operation) => set((state) => {
        const next = new Map(state.remotePreviews);
        if (operation) {
            next.set(operationId, operation);
        } else {
            next.delete(operationId);
        }
        return { remotePreviews: next };
    }),
    undoOperation: () => set((state) => ({ operations: state.operations.slice(0, -1) })),
    redoOperation: (operation) => set((state) => ({ operations: [...state.operations, operation] })),
}));
