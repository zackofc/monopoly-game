class NetworkManager {
  constructor() {
    this.ws = null;
    this.roomId = null;
    this.playerId = null;
    this.players = [];
    this.callbacks = {};
  }

  connect(onConnect) {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (onConnect && this.ws.readyState === WebSocket.OPEN) onConnect();
      return;
    }
    const protocol = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    this.ws = new WebSocket(protocol + window.location.host);
    
    this.ws.onopen = () => {
      console.log('Connected to server');
      if (onConnect) onConnect();
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      this.handleMessage(data);
    };

    this.ws.onclose = () => {
      console.log('Disconnected from server');
    };
  }

  on(type, callback) {
    this.callbacks[type] = callback;
  }

  handleMessage(data) {
    const { type, payload } = data;
    
    if (type === 'ROOM_CREATED') {
      this.roomId = data.roomId;
    } else if (type === 'JOIN_SUCCESS') {
      this.roomId = data.roomId;
      this.playerId = data.playerId;
    } else if (type === 'PLAYER_JOINED') {
      this.players = data.players;
    } else if (type === 'REJOIN_SUCCESS') {
      this.players = data.players;
    }

    if (this.callbacks[type]) {
      this.callbacks[type](data);
    }
  }

  send(type, payload = {}) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type,
        roomId: this.roomId,
        payload
      }));
    }
  }

  createRoom() {
    this.send('CREATE_ROOM');
  }

  joinRoom(roomId, name, config) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'JOIN_ROOM',
        roomId: roomId,
        payload: { name, config }
      }));
    }
  }

  startGame(gameState) {
    this.send('START_GAME', { gameState });
  }

  sendAction(action, data = {}, fullState = null) {
    this.send('GAME_ACTION', { action, data, fullState });
  }

  syncState(gameState) {
    this.send('SYNC_STATE', { gameState });
  }

  sendChat(author, message, color) {
    this.send('CHAT_MESSAGE', { author, message, color });
  }
}

window.network = new NetworkManager();
