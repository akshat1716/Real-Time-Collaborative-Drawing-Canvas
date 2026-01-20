import { create } from 'zustand';
import type { DrawOperation } from '../types/types';

interface DrawingState {
    tool: 'brush' | 'eraser' | 'rectangle';
    color: string;
    width: number;
    opacity: number;
    operations: DrawOperation[];
    redoStack: DrawOperation[];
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
    redoOperation: () => void;
}

export const useDrawingStore = create<DrawingState>((set) => ({
    tool: 'brush',
    color: '#000000',
    width: 5,
    opacity: 1,
    operations: [],
    previewOperation: null,
    redoStack: [],
    remotePreviews: new Map(),
    setTool: (tool) => set({ tool }),
    setColor: (color) => set({ color }),
    setWidth: (width) => set({ width }),
    setOpacity: (opacity) => set({ opacity }),
    addOperation: (operation) => set((state) => ({
        operations: [...state.operations, operation],
        redoStack: [] // Clear redo stack on new operation
    })),
    setOperations: (operations) => set({ operations, redoStack: [] }),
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
    undoOperation: () => set((state) => {
        if (state.operations.length === 0) return {};
        const lastOp = state.operations[state.operations.length - 1];
        return {
            operations: state.operations.slice(0, -1),
            redoStack: [...state.redoStack, lastOp]
        };
    }),
    redoOperation: () => set((state) => {
        if (state.redoStack.length === 0) return {};
        const opToRedo = state.redoStack[state.redoStack.length - 1];
        return {
            operations: [...state.operations, opToRedo],
            redoStack: state.redoStack.slice(0, -1)
        };
    }),
}));
