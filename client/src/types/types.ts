export interface DrawOperation {
  id: string;
  userId: string;
  type: 'path' | 'erase' | 'clear';
  timestamp: number;
  data: PathData;
  roomId: string;
}

export interface PathData {
  points: { x: number; y: number; pressure?: number }[];
  color: string;
  width: number;
  opacity: number;
  tool: 'brush' | 'eraser' | 'rectangle';
}

export type Point = { x: number; y: number; pressure?: number };

export interface CursorPosition {
  userId: string;
  userName?: string;
  color?: string;
  x: number;
  y: number;
  timestamp: number;
}

export interface CanvasState {
  operations: DrawOperation[];
  version: number;
}

// WebSocket Events
export interface ClientToServerEvents {
  'join-room': (data: { roomId: string; userId: string; userName: string }) => void;
  'draw-start': (data: { operationId: string; tool: 'brush' | 'eraser' | 'rectangle'; x: number; y: number; color: string; width: number; opacity: number }) => void;
  'draw-move': (data: { operationId: string; points: { x: number; y: number }[] }) => void;
  'draw-end': (data: { operationId: string }) => void;
  'cursor-move': (data: { x: number; y: number }) => void;
  'operation': (data: DrawOperation) => void;
  'undo': () => void;
  'redo': () => void;
  'clear-canvas': () => void;
  'batch-events': (events: { type: string, data: any }[]) => void;
}

export interface ServerToClientEvents {
  'user-joined': (data: { userId: string; userName: string; color: string }) => void;
  'user-left': (data: { userId: string }) => void;
  'operation': (data: DrawOperation) => void;
  'cursor-update': (data: CursorPosition) => void;
  'full-sync': (data: CanvasState) => void;
  'draw-start': (data: { operationId: string; tool: 'brush' | 'eraser' | 'rectangle'; x: number; y: number; color: string; width: number; opacity: number }) => void;
  'draw-move': (data: { operationId: string; points: { x: number; y: number }[] }) => void;
  'draw-end': (data: { operationId: string }) => void;
  'undo': () => void;
  'redo': () => void;
  'clear-canvas': () => void;
}
