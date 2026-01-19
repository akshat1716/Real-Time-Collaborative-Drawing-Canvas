import { Server, Socket } from 'socket.io';
import { roomManager } from './roomManager';
import { ClientToServerEvents, ServerToClientEvents, DrawOperation } from './types/types';

export const setupSocketHandlers = (io: Server<ClientToServerEvents, ServerToClientEvents>) => {
    io.on('connection', (socket) => {
        console.log('Client connected:', socket.id);

        socket.on('join-room', ({ roomId, userId, userName }) => {
            socket.join(roomId);
            // Store userId and roomId on socket for easy access
            (socket as any).userId = userId;
            (socket as any).roomId = roomId;
            
            const user = roomManager.joinRoom(roomId, userId, userName);

            // Notify others
            socket.to(roomId).emit('user-joined', { userId: user.id, userName: user.name, color: user.color });

            // Send active users to the new joiner (optional, simplified for now)
            // Send existing state
            const operations = roomManager.getOperations(roomId);
            socket.emit('full-sync', { operations, version: operations.length });

            console.log(`User ${userName} (${userId}) joined room ${roomId}`);
        });

        socket.on('draw-start', (data) => {
            const roomId = (socket as any).roomId || getSocketRoom(socket).roomId;
            if (roomId) {
                socket.to(roomId).emit('draw-start', data);
            }
        });

        socket.on('draw-move', (data) => {
            const roomId = (socket as any).roomId || getSocketRoom(socket).roomId;
            if (roomId) {
                socket.to(roomId).emit('draw-move', data);
            }
        });

        socket.on('draw-end', (data) => {
            const roomId = (socket as any).roomId || getSocketRoom(socket).roomId;
            if (roomId) {
                socket.to(roomId).emit('draw-end', data);
            }
        });

        // New listener for completed operations to save to history
        socket.on('operation', (op: DrawOperation) => {
            const roomId = (socket as any).roomId || getSocketRoom(socket).roomId;
            if (roomId) {
                roomManager.addOperation(roomId, op);
                socket.to(roomId).emit('operation', op); // Broadcast to ensure consistency if live drawing missed something, or for those not watching live
            }
        });

        socket.on('cursor-move', (data) => {
            const roomId = (socket as any).roomId || getSocketRoom(socket).roomId;
            const userId = (socket as any).userId;
            
            if (roomId && userId) {
                const room = roomManager.getRoom(roomId);
                const user = room.users.get(userId);
                
                socket.to(roomId).emit('cursor-update', {
                    userId,
                    userName: user?.name,
                    color: user?.color,
                    x: data.x,
                    y: data.y,
                    timestamp: Date.now()
                });
            }
        });

        socket.on('clear-canvas', () => {
            const roomId = (socket as any).roomId || getSocketRoom(socket).roomId;
            if (roomId) {
                roomManager.clearCanvas(roomId);
                io.to(roomId).emit('clear-canvas');
            }
        });

        socket.on('undo', () => {
            const roomId = (socket as any).roomId || getSocketRoom(socket).roomId;
            if (roomId) {
                const undoneOpId = roomManager.undoLastOperation(roomId);
                if (undoneOpId) {
                    // Broadcast 'undo' to all clients in the room
                    io.to(roomId).emit('undo');
                }
            }
        });

        socket.on('redo', () => {
            const roomId = (socket as any).roomId || getSocketRoom(socket).roomId;
            if (roomId) {
                const redoneOp = roomManager.redoLastOperation(roomId);
                if (redoneOp) {
                    // Broadcast the redone operation to all clients
                    io.to(roomId).emit('operation', redoneOp);
                    io.to(roomId).emit('redo');
                }
            }
        });

        socket.on('disconnecting', () => {
            const roomId = (socket as any).roomId;
            const userId = (socket as any).userId;
            
            if (roomId && userId) {
                roomManager.leaveRoom(roomId, userId);
                socket.to(roomId).emit('user-left', { userId });
            }
        });
    });
};

function getSocketRoom(socket: Socket): { roomId: string | undefined } {
    // Naive: first room that is not the socket id
    const roomId = Array.from(socket.rooms).find(r => r !== socket.id);
    return { roomId };
}
