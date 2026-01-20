import { io, Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents, DrawOperation } from '../types/types';

/**
 * Singleton service for managing WebSocket connections.
 * Handles event batching, reconnection, and offline queueing.
 */
class WebSocketService {
    private socket: Socket<ServerToClientEvents, ClientToServerEvents> | null = null;
    private eventQueue: { type: string, data: any }[] = [];
    private batchInterval: number = 50;
    private batchTimer: ReturnType<typeof setInterval> | null = null;

    /**
     * Connects to the WebSocket server.
     * @param userId The ID of the current user
     */
    public connect(userId: string) {
        if (this.socket?.connected) return;

        this.socket = io('http://localhost:3000', {
            transports: ['websocket'],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            reconnectionAttempts: 10,
            auth: { userId }
        });

        this.setupEventHandlers();
        this.startBatchProcessor();
    }

    public disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
        this.stopBatchProcessor();
    }

    public getSocket() {
        return this.socket;
    }

    private setupEventHandlers() {
        if (!this.socket) return;

        this.socket.on('connect', () => {
            console.log('Connected to WebSocket server');

            // Join a default room to enable broadcasting
            const userId = this.socket?.auth?.userId || 'anonymous';
            this.socket?.emit('join-room', {
                roomId: 'main-room',
                userId: userId,
                userName: 'User ' + userId.slice(0, 4)
            });
        });

        this.socket.on('disconnect', (reason) => {
            console.warn('Disconnected:', reason);
        });

        this.socket.on('reconnect_attempt', (attempt) => {
            console.log(`Reconnection attempt ${attempt}`);
        });
    }

    private startBatchProcessor() {
        if (this.batchTimer) return;

        this.batchTimer = setInterval(() => {
            this.processBatch();
        }, this.batchInterval);
    }

    private stopBatchProcessor() {
        if (this.batchTimer) {
            clearInterval(this.batchTimer);
            this.batchTimer = null;
        }
    }

    private processBatch() {
        if (this.eventQueue.length === 0 || !this.socket?.connected) return;

        const queue = [...this.eventQueue];
        this.eventQueue = [];

        if (queue.length > 0) {
            this.socket.emit('batch-events', queue);
        }
    }

    /**
     * Emits an event to the server.
     * Automatically batches high-frequency events and queues events when offline.
     * @param event The event name
     * @param data The event payload
     */
    public emit(event: string, data: any) {
        // Queue drawing related events for order preservation or batching
        // We only batch high-frequency moves. Critical state changes must be emitted immediately.
        const batchableEvents = ['draw-move', 'cursor-move'];

        if (batchableEvents.includes(event)) {
            // Drop cursor moves if offline
            if (!this.socket?.connected && event === 'cursor-move') {
                return;
            }
            this.eventQueue.push({ type: event, data });
        } else {
            // Immediate emit for others
            // @ts-ignore
            this.socket?.emit(event, data);
        }
    }
}

export const webSocketService = new WebSocketService();
