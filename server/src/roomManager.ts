import { DrawOperation, CanvasState, CursorPosition } from './types/types';

interface Room {
    id: string;
    users: Map<string, { id: string; name: string; color: string }>;
    operations: DrawOperation[];
    undoneOperations: DrawOperation[]; // Stack for redo
    cursors: Map<string, CursorPosition>;
}

class RoomManager {
    private rooms: Map<string, Room> = new Map();

    getRoom(roomId: string): Room {
        if (!this.rooms.has(roomId)) {
            this.rooms.set(roomId, {
                id: roomId,
                users: new Map(),
                operations: [],
                undoneOperations: [],
                cursors: new Map()
            });
        }
        return this.rooms.get(roomId)!;
    }

    joinRoom(roomId: string, userId: string, userName: string): { id: string; name: string; color: string } {
        const room = this.getRoom(roomId);

        // Assign a random color to the user
        // Simple palette
        const colors = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899'];
        const color = colors[Math.floor(Math.random() * colors.length)];

        const user = { id: userId, name: userName, color };
        room.users.set(userId, user);
        return user;
    }

    leaveRoom(roomId: string, userId: string) {
        const room = this.rooms.get(roomId);
        if (room) {
            room.users.delete(userId);
            room.cursors.delete(userId);
            if (room.users.size === 0) {
                // Optional: cleanup room after some time
                // this.rooms.delete(roomId);
            }
        }
    }

    addOperation(roomId: string, operation: DrawOperation) {
        const room = this.getRoom(roomId);
        room.operations.push(operation);
        // In a real app, we'd trim history or snapshot here
    }

    getOperations(roomId: string): DrawOperation[] {
        const room = this.getRoom(roomId);
        return room.operations;
    }

    undoLastOperation(roomId: string): string | null {
        const room = this.getRoom(roomId);
        if (room.operations.length === 0) return null;

        const op = room.operations.pop();
        if (op) {
            room.undoneOperations.push(op);
            return op.id;
        }
        return null;
    }

    redoLastOperation(roomId: string): DrawOperation | null {
        const room = this.getRoom(roomId);
        if (room.undoneOperations.length === 0) return null;

        const op = room.undoneOperations.pop();
        if (op) {
            room.operations.push(op);
            return op;
        }
        return null;
    }

    updateCursor(roomId: string, cursor: CursorPosition) {
        const room = this.getRoom(roomId);
        room.cursors.set(cursor.userId, cursor);
    }

    clearCanvas(roomId: string) {
        const room = this.getRoom(roomId);
        room.operations = [];
        room.undoneOperations = []; // Also clear redo stack
    }
}

export const roomManager = new RoomManager();
