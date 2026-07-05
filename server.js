const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

// MIME types for static file serving
const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

// Create HTTP server to serve static files
const server = http.createServer((req, res) => {
  const pathname = req.url.split('?')[0];
  let filePath = path.join(__dirname, pathname === '/' ? 'index.html' : pathname);
  
  // Security: prevent directory traversal
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404);
        res.end('Not Found');
      } else {
        res.writeHead(500);
        res.end('Server Error');
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content);
    }
  });
});

// Attach WebSocket server to the HTTP server
const wss = new WebSocket.Server({ server });
const SAVE_FILE = path.join(__dirname, 'save.json');

// Memory store
// rooms[roomId] = { host: ws, players: [{ ws, id, name, ... }], gameState: {} }
// Note: ws cannot be serialized, so we strip it for saving.
let rooms = {};

// Load saved state if exists
if (fs.existsSync(SAVE_FILE)) {
  try {
    const data = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf-8'));
    rooms = data.rooms || {};
    // Reset volatile connection objects
    Object.values(rooms).forEach(room => {
      room.host = null;
      if (room.players) {
        room.players.forEach(p => p.ws = null);
      }
    });
    console.log(`Loaded ${Object.keys(rooms).length} saved rooms.`);
  } catch (err) {
    console.error('Error loading save.json:', err);
  }
}

// Save periodically
setInterval(() => {
  const savableRooms = {};
  for (const [roomId, room] of Object.entries(rooms)) {
    savableRooms[roomId] = {
      gameState: room.gameState,
      players: (room.players || []).map(p => ({ id: p.id, name: p.name, emoji: p.emoji, tokenColor: p.tokenColor, color: p.color }))
    };
  }
  fs.writeFileSync(SAVE_FILE, JSON.stringify({ rooms: savableRooms }));
}, 10000); // Auto-save every 10 seconds

function generateRoomCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 5; i++) code += chars.charAt(Math.floor(Math.random() * chars.length));
  return rooms[code] ? generateRoomCode() : code;
}

function broadcastToRoom(roomId, message, excludeWs = null) {
  const room = rooms[roomId];
  if (!room) return;
  room.players.forEach(p => {
    if (p.ws && p.ws !== excludeWs && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(JSON.stringify(message));
    }
  });
}

wss.on('connection', (ws) => {
  let currentRoomId = null;
  let currentPlayerId = null;

  ws.on('message', (message) => {
    let data;
    try {
      data = JSON.parse(message);
    } catch (e) {
      return;
    }

    const { type, roomId, payload } = data;

    switch (type) {
      case 'CREATE_ROOM':
        const newCode = generateRoomCode();
        rooms[newCode] = { host: ws, players: [], gameState: null };
        currentRoomId = newCode;
        ws.send(JSON.stringify({ type: 'ROOM_CREATED', roomId: newCode }));
        break;

      case 'JOIN_ROOM':
        if (!rooms[roomId]) {
          ws.send(JSON.stringify({ type: 'ERROR', message: 'Room not found' }));
          return;
        }
        
        const room = rooms[roomId];
        let pIndex = room.players.findIndex(p => p.name === payload.name);
        
        if (pIndex !== -1) {
          // Reconnect
          room.players[pIndex].ws = ws;
          currentPlayerId = room.players[pIndex].id;
          currentRoomId = roomId;
          
          ws.send(JSON.stringify({ 
            type: 'REJOIN_SUCCESS', 
            gameState: room.gameState,
            players: room.players.map(p => ({ id: p.id, name: p.name, emoji: p.emoji, tokenColor: p.tokenColor, color: p.color }))
          }));
        } else {
          // New join (if game hasn't started)
          if (room.gameState) {
             ws.send(JSON.stringify({ type: 'ERROR', message: 'Game already in progress. Use exact name to reconnect.' }));
             return;
          }
          
          const newPlayerId = room.players.length;
          room.players.push({ ws, id: newPlayerId, name: payload.name, ...payload.config });
          currentPlayerId = newPlayerId;
          currentRoomId = roomId;

          // Tell everyone in room about new player
          broadcastToRoom(roomId, { 
            type: 'PLAYER_JOINED', 
            players: room.players.map(p => ({ id: p.id, name: p.name, emoji: p.emoji, tokenColor: p.tokenColor, color: p.color }))
          });
          
          ws.send(JSON.stringify({ type: 'JOIN_SUCCESS', roomId, playerId: newPlayerId }));
        }
        break;

      case 'START_GAME':
        if (rooms[roomId]) {
          rooms[roomId].gameState = payload.gameState;
          broadcastToRoom(roomId, { type: 'GAME_STARTED', gameState: payload.gameState });
        }
        break;

      case 'GAME_ACTION':
        if (rooms[roomId]) {
          // Broadcast action to all OTHER players
          broadcastToRoom(roomId, { type: 'GAME_ACTION', payload }, ws);
          // Sync state cache for reconnection
          if (payload.fullState) {
            rooms[roomId].gameState = payload.fullState;
          }
        }
        break;
        
      case 'SYNC_STATE':
        if (rooms[roomId]) {
          rooms[roomId].gameState = payload.gameState;
        }
        break;

      case 'CHAT_MESSAGE':
        if (rooms[roomId]) {
          broadcastToRoom(roomId, { type: 'CHAT_MESSAGE', payload });
        }
        break;

      case 'KICK_PLAYER':
        if (rooms[roomId] && rooms[roomId].host === ws) {
          const playerIdToKick = payload.playerId;
          const playerToKick = rooms[roomId].players.find(p => p.id === playerIdToKick);
          if (playerToKick) {
            if (playerToKick.ws) {
              try { playerToKick.ws.send(JSON.stringify({ type: 'KICKED' })); } catch(e){}
              try { playerToKick.ws.close(); } catch(e){}
            }
            rooms[roomId].players = rooms[roomId].players.filter(p => p.id !== playerIdToKick);
            rooms[roomId].players.forEach((p, idx) => p.id = idx);
            broadcastToRoom(roomId, { 
              type: 'PLAYER_JOINED', 
              players: rooms[roomId].players.map(p => ({ id: p.id, name: p.name, emoji: p.emoji, tokenColor: p.tokenColor, color: p.color }))
            });
          }
        }
        break;
    }
  });

  ws.on('close', () => {
    if (currentRoomId && rooms[currentRoomId]) {
      const room = rooms[currentRoomId];
      if (!room.gameState) {
        if (room.host === ws) {
          broadcastToRoom(currentRoomId, { type: 'ERROR', message: 'Host disconnected. Room closed.' });
          room.players.forEach(p => {
            if (p.ws && p.ws !== ws) {
              try { p.ws.send(JSON.stringify({ type: 'ERROR', message: 'Host disconnected. Room closed.' })); } catch(e){}
              try { p.ws.close(); } catch(e){}
            }
          });
          delete rooms[currentRoomId];
        } else {
          room.players = room.players.filter(p => p.id !== currentPlayerId);
          room.players.forEach((p, idx) => p.id = idx);
          broadcastToRoom(currentRoomId, { 
            type: 'PLAYER_JOINED', 
            players: room.players.map(p => ({ id: p.id, name: p.name, emoji: p.emoji, tokenColor: p.tokenColor, color: p.color }))
          });
        }
      }
    }
  });
});

server.listen(PORT, () => {
  console.log(`Monopoly Server running on http://localhost:${PORT}`);
  console.log(`WebSocket running on ws://localhost:${PORT}`);
  console.log('Auto-save feature is ENABLED. Data saves every 10 seconds.');
});
