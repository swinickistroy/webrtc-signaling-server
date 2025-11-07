/**
 * WebRTC Signaling Server
 * Obsługuje połączenia WebSocket dla WebRTC peer-to-peer
 */

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');

// Konfiguracja
const PORT = process.env.PORT || 3000;
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/', (req, res) => {
    res.json({
        status: 'ok',
        message: 'WebRTC Signaling Server is running',
        rooms: rooms.size,
        connections: wss.clients.size
    });
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

// Stwórz HTTP server
const server = http.createServer(app);

// Stwórz WebSocket server
const wss = new WebSocket.Server({ server });

// Przechowywanie pokoi i użytkowników
const rooms = new Map();

/**
 * Struktura pokoju:
 * {
 *   roomId: string,
 *   users: Map<userId, { ws, userId, username, isAdmin, stream }>
 * }
 */

// Obsługa połączeń WebSocket
wss.on('connection', (ws) => {
    console.log('New WebSocket connection');
    
    let currentUser = null;
    let currentRoom = null;
    
    // Obsługa wiadomości
    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            console.log('Received:', data.type, data);
            
            switch (data.type) {
                case 'join':
                    handleJoin(ws, data);
                    break;
                    
                case 'offer':
                    handleOffer(ws, data);
                    break;
                    
                case 'answer':
                    handleAnswer(ws, data);
                    break;
                    
                case 'ice-candidate':
                    handleIceCandidate(ws, data);
                    break;
                    
                case 'leave':
                    handleLeave(ws, data);
                    break;
                    
                case 'chat':
                    handleChat(ws, data);
                    break;
                    
                default:
                    console.log('Unknown message type:', data.type);
            }
        } catch (error) {
            console.error('Error parsing message:', error);
        }
    });
    
    // Obsługa rozłączenia
    ws.on('close', () => {
        console.log('WebSocket connection closed');
        if (currentUser && currentRoom) {
            handleLeave(ws, { roomId: currentRoom, userId: currentUser });
        }
    });
    
    // Obsługa błędów
    ws.on('error', (error) => {
        console.error('WebSocket error:', error);
    });
    
    /**
     * Obsługa dołączenia do pokoju
     */
    function handleJoin(ws, data) {
        const { roomId, userId, username, isAdmin } = data;
        
        currentUser = userId;
        currentRoom = roomId;
        
        // Stwórz pokój jeśli nie istnieje
        if (!rooms.has(roomId)) {
            rooms.set(roomId, new Map());
        }
        
        const room = rooms.get(roomId);
        
        // Dodaj użytkownika do pokoju
        room.set(userId, {
            ws,
            userId,
            username,
            isAdmin: isAdmin || false
        });
        
        console.log(`User ${username} (${userId}) joined room ${roomId}`);
        
        // Wyślij listę użytkowników do nowego użytkownika
        const users = Array.from(room.values()).map(u => ({
            userId: u.userId,
            username: u.username,
            isAdmin: u.isAdmin
        }));
        
        ws.send(JSON.stringify({
            type: 'users',
            users: users.filter(u => u.userId !== userId) // Bez siebie
        }));
        
        // Powiadom innych o nowym użytkowniku
        broadcastToRoom(roomId, {
            type: 'user-joined',
            userId,
            username,
            isAdmin: isAdmin || false
        }, userId);
    }
    
    /**
     * Obsługa oferty WebRTC
     */
    function handleOffer(ws, data) {
        const { roomId, targetUserId, offer } = data;
        
        if (!rooms.has(roomId)) {
            return;
        }
        
        const room = rooms.get(roomId);
        const targetUser = room.get(targetUserId);
        
        if (targetUser) {
            targetUser.ws.send(JSON.stringify({
                type: 'offer',
                fromUserId: currentUser,
                offer
            }));
        }
    }
    
    /**
     * Obsługa odpowiedzi WebRTC
     */
    function handleAnswer(ws, data) {
        const { roomId, targetUserId, answer } = data;
        
        if (!rooms.has(roomId)) {
            return;
        }
        
        const room = rooms.get(roomId);
        const targetUser = room.get(targetUserId);
        
        if (targetUser) {
            targetUser.ws.send(JSON.stringify({
                type: 'answer',
                fromUserId: currentUser,
                answer
            }));
        }
    }
    
    /**
     * Obsługa ICE candidate
     */
    function handleIceCandidate(ws, data) {
        const { roomId, targetUserId, candidate } = data;
        
        if (!rooms.has(roomId)) {
            return;
        }
        
        const room = rooms.get(roomId);
        const targetUser = room.get(targetUserId);
        
        if (targetUser) {
            targetUser.ws.send(JSON.stringify({
                type: 'ice-candidate',
                fromUserId: currentUser,
                candidate
            }));
        }
    }
    
    /**
     * Obsługa opuszczenia pokoju
     */
    function handleLeave(ws, data) {
        const { roomId, userId } = data;
        
        if (!rooms.has(roomId)) {
            return;
        }
        
        const room = rooms.get(roomId);
        room.delete(userId || currentUser);
        
        console.log(`User ${userId || currentUser} left room ${roomId}`);
        
        // Powiadom innych
        broadcastToRoom(roomId, {
            type: 'user-left',
            userId: userId || currentUser
        });
        
        // Usuń pokój jeśli pusty
        if (room.size === 0) {
            rooms.delete(roomId);
            console.log(`Room ${roomId} deleted (empty)`);
        }
        
        currentUser = null;
        currentRoom = null;
    }
    
    /**
     * Obsługa wiadomości chat
     */
    function handleChat(ws, data) {
        const { roomId, message } = data;
        
        broadcastToRoom(roomId, {
            type: 'chat',
            userId: currentUser,
            message,
            timestamp: Date.now()
        });
    }
    
    /**
     * Rozgłoś wiadomość do wszystkich w pokoju (opcjonalnie z wyjątkiem nadawcy)
     */
    function broadcastToRoom(roomId, message, excludeUserId = null) {
        if (!rooms.has(roomId)) {
            return;
        }
        
        const room = rooms.get(roomId);
        const messageStr = JSON.stringify(message);
        
        room.forEach((user, userId) => {
            if (userId !== excludeUserId && user.ws.readyState === WebSocket.OPEN) {
                user.ws.send(messageStr);
            }
        });
    }
});

// Uruchom server
server.listen(PORT, () => {
    console.log(`WebRTC Signaling Server running on port ${PORT}`);
    console.log(`WebSocket endpoint: ws://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('SIGTERM received, closing server...');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});
