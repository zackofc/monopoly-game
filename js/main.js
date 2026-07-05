// main.js — App initialization and screen transitions

document.addEventListener('DOMContentLoaded', () => {
  const app = new MonopolyApp();
  app.init();
});

class MonopolyApp {
  constructor() {
    this.game = null;
  }

  init() {
    this.setupLobby();
    this.setupParticles();
    this.checkAutoJoin();
    
    // Proactively connect to WebSocket server in the background to eliminate initial button lag
    window.network.connect();
  }

  setupLobby() {
    const startBtn = document.getElementById('start-game-btn');
    const joinBtn = document.getElementById('join-room-btn');
    const playerCountBtns = document.querySelectorAll('.player-count-btn');
    const modeBtns = {
      local: document.getElementById('btn-mode-local'),
      host: document.getElementById('btn-mode-host'),
      join: document.getElementById('btn-mode-join')
    };
    
    let selectedCount = 2;
    let mode = 'local'; // local, host, join

    // Play Mode selection
    Object.keys(modeBtns).forEach(key => {
      const btn = modeBtns[key];
      btn.addEventListener('click', () => {
        Object.values(modeBtns).forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        mode = key;
        
        const countSection = document.getElementById('lobby-player-count');
        const inputsSection = document.getElementById('player-inputs').parentElement;
        const codeSection = document.getElementById('lobby-room-code-section');
        const hostInfo = document.getElementById('lobby-host-info');
        
        if (mode === 'local') {
          countSection.style.display = 'block';
          inputsSection.style.display = 'block';
          codeSection.style.display = 'none';
          hostInfo.style.display = 'none';
          startBtn.style.display = 'block';
          joinBtn.style.display = 'none';
          startBtn.textContent = '🎲 Start Game';
        } else if (mode === 'host') {
          countSection.style.display = 'none';
          inputsSection.style.display = 'block';
          codeSection.style.display = 'none';
          hostInfo.style.display = 'block';
          startBtn.style.display = 'block';
          joinBtn.style.display = 'none';
          startBtn.textContent = '🔌 Create Online Game';
          this.updatePlayerInputs(1); // Host is player 1
          
          if (!window.network.ws) {
             window.network.connect();
          }
        } else if (mode === 'join') {
          countSection.style.display = 'none';
          inputsSection.style.display = 'block'; // Just for your own name
          codeSection.style.display = 'block';
          hostInfo.style.display = 'none';
          startBtn.style.display = 'none';
          joinBtn.style.display = 'block';
          this.updatePlayerInputs(1); // Just need 1 name
          
          if (!window.network.ws) {
             window.network.connect();
          }
        }
      });
    });

    // Player count selection
    const countBtnsList = document.getElementById('lobby-player-count').querySelectorAll('.player-count-btn');
    countBtnsList.forEach(btn => {
      btn.addEventListener('click', () => {
        countBtnsList.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        selectedCount = parseInt(btn.dataset.count);
        this.updatePlayerInputs(selectedCount);
      });
    });

    // Initialize with 2 players local
    this.updatePlayerInputs(2);
    
    // Network Events
    window.network.on('ROOM_CREATED', (data) => {
      document.getElementById('host-room-code').textContent = data.roomId;
      startBtn.textContent = '🎲 Start Game (Wait for players)';
      document.getElementById('lobby-waiting-players-section').style.display = 'block';
      const config = this.getPlayerConfigs(1)[0];
      window.network.joinRoom(data.roomId, config.name, config);
    });
    
    window.network.on('JOIN_SUCCESS', (data) => {
      if (mode === 'join') {
        joinBtn.textContent = 'Waiting for host to start...';
        joinBtn.disabled = true;
        document.getElementById('lobby-waiting-players-section').style.display = 'block';
      }
    });

    window.network.on('PLAYER_JOINED', (data) => {
      this.updateWaitingPlayersList(data.players);
    });

    window.network.on('KICKED', () => {
      alert('You have been kicked from the room by the host.');
      window.location.href = window.location.origin;
    });

    window.network.on('ERROR', (data) => {
      alert(`Network Error: ${data.message || 'Unknown error'}`);
      window.location.href = window.location.origin;
    });

    window.network.on('REJOIN_SUCCESS', (data) => {
       this.launchGame(data.players, data.gameState, mode !== 'local');
    });
    
    window.network.on('GAME_STARTED', (data) => {
      if (mode === 'join') {
        this.launchGame(window.network.players, data.gameState, true);
      }
    });

    // Copy invite link button
    const copyInviteBtn = document.getElementById('btn-copy-invite');
    if (copyInviteBtn) {
      copyInviteBtn.addEventListener('click', () => {
        const roomId = window.network.roomId;
        if (!roomId) return;
        const inviteUrl = `${window.location.origin}/?room=${roomId}`;
        navigator.clipboard.writeText(inviteUrl).then(() => {
          copyInviteBtn.textContent = '✅ Invite Link Copied!';
          setTimeout(() => {
            copyInviteBtn.textContent = '📋 Copy Invite Link';
          }, 2000);
        }).catch(err => {
          console.error('Failed to copy link: ', err);
          alert(`Copy this link to invite players: ${inviteUrl}`);
        });
      });
    }

    // Start game button
    startBtn.addEventListener('click', () => {
      if (mode === 'local') {
        const configs = this.getPlayerConfigs(selectedCount);
        if (configs.length < 2) return;
        this.launchGame(configs, null, false);
      } else if (mode === 'host') {
        if (!window.network.roomId) {
          window.network.createRoom();
        } else {
          // Actually start
          if (window.network.players.length < 2) {
             alert('Need at least 2 players to start!');
             return;
          }
          this.launchGame(window.network.players, null, true);
          // Broadcast start after local init
          setTimeout(() => {
             window.network.startGame(this.game.getState());
          }, 1000);
        }
      }
    });
    
    // Join room button
    joinBtn.addEventListener('click', () => {
      const code = document.getElementById('room-code-input').value.trim().toUpperCase();
      const config = this.getPlayerConfigs(1)[0];
      if (code.length === 5) {
        window.network.joinRoom(code, config.name, config);
      } else {
        alert('Please enter a valid 5-letter room code.');
      }
    });
  }

  launchGame(configs, initialState, isOnline) {
    document.getElementById('lobby-screen').style.display = 'none';
    document.getElementById('game-screen').style.display = 'flex';

    this.game = new MonopolyGame(isOnline);
    window.game = this.game;
    
    // Format configs if coming from network
    const formattedConfigs = configs.map((c, i) => ({
       name: c.name,
       isBot: c.isBot || false,
       emoji: c.emoji || PLAYER_CONFIGS[i].emoji,
       color: c.color || PLAYER_CONFIGS[i].color,
       tokenColor: c.tokenColor || PLAYER_CONFIGS[i].tokenColor
    }));

    this.game.start(formattedConfigs, initialState);
  }

  updatePlayerInputs(count) {
    const container = document.getElementById('player-inputs');
    container.innerHTML = '';

    for (let i = 0; i < count; i++) {
      const config = PLAYER_CONFIGS[i];
      const div = document.createElement('div');
      div.className = 'player-input-row';
      div.innerHTML = `
        <div class="player-input-avatar" style="background: ${config.color}">
          <span>${config.emoji}</span>
        </div>
        <input type="text" class="player-name-input" id="player-name-${i}" 
          placeholder="Player ${i + 1}" maxlength="15" value="${i === 0 ? '' : ''}">
        <label class="bot-toggle" title="Make this player a bot">
          <input type="checkbox" class="bot-checkbox" id="bot-${i}" ${i >= 2 ? 'checked' : ''}>
          <span class="bot-toggle-slider">🤖</span>
        </label>
      `;
      container.appendChild(div);
    }
  }

  getPlayerConfigs(count) {
    const configs = [];
    for (let i = 0; i < count; i++) {
      const nameInput = document.getElementById(`player-name-${i}`);
      const botCheck = document.getElementById(`bot-${i}`);

      const name = nameInput?.value.trim() || `Player ${i + 1}`;
      const isBot = botCheck?.checked || false;

      configs.push({ name, isBot });
    }
    return configs;
  }

  setupParticles() {
    const canvas = document.getElementById('particles-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let particles = [];
    const particleCount = 50;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    class Particle {
      constructor() {
        this.reset();
      }
      reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 3 + 1;
        this.speedX = (Math.random() - 0.5) * 0.5;
        this.speedY = (Math.random() - 0.5) * 0.5;
        this.opacity = Math.random() * 0.5 + 0.1;
        this.color = `hsla(${Math.random() * 60 + 200}, 70%, 60%, ${this.opacity})`;
      }
      update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
        if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
      }
      draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.update();
        p.draw();
      });

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.strokeStyle = `rgba(100, 150, 255, ${0.1 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      requestAnimationFrame(animate);
    };
    animate();
  }

  checkAutoJoin() {
    const params = new URLSearchParams(window.location.search);
    const roomCode = params.get('room');
    if (roomCode && roomCode.length === 5) {
      setTimeout(() => {
        const joinModeBtn = document.getElementById('btn-mode-join');
        if (joinModeBtn) {
          joinModeBtn.click();
        }

        const roomInput = document.getElementById('room-code-input');
        if (roomInput) {
          roomInput.value = roomCode.toUpperCase();
        }
        
        const nameInput = document.getElementById('player-name-0');
        if (nameInput) {
          nameInput.focus();
          nameInput.style.borderColor = 'var(--accent-blue)';
          nameInput.style.boxShadow = '0 0 10px rgba(74, 144, 217, 0.3)';
          setTimeout(() => {
            nameInput.style.borderColor = '';
            nameInput.style.boxShadow = '';
          }, 3000);
        }
      }, 300);
    }
  }

  updateWaitingPlayersList(players) {
    const listContainer = document.getElementById('lobby-waiting-players-list');
    const titleEl = document.getElementById('waiting-title');
    if (!listContainer || !titleEl) return;

    titleEl.textContent = `Connected Players (${players.length})`;
    listContainer.innerHTML = '';

    const isHost = document.getElementById('btn-mode-host').classList.contains('active');
    const myId = window.network.playerId;

    players.forEach(p => {
      const row = document.createElement('div');
      row.style.display = 'flex';
      row.style.alignItems = 'center';
      row.style.justifyContent = 'space-between';
      row.style.padding = '8px 12px';
      row.style.background = 'var(--bg-tile)';
      row.style.borderRadius = '6px';
      row.style.border = '1px solid var(--border-subtle)';

      const pColor = p.color || (PLAYER_CONFIGS[p.id] ? PLAYER_CONFIGS[p.id].color : '#ccc');
      const pEmoji = p.emoji || (PLAYER_CONFIGS[p.id] ? PLAYER_CONFIGS[p.id].emoji : '👤');

      const info = document.createElement('div');
      info.style.display = 'flex';
      info.style.alignItems = 'center';
      info.style.gap = '8px';
      info.innerHTML = `
        <div style="background: ${pColor}; width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px;">
          ${pEmoji}
        </div>
        <span style="font-weight: 600; font-size: 14px; color: var(--text-primary);">${p.name} ${p.id === 0 ? '👑' : ''} ${p.id === myId ? '(You)' : ''}</span>
      `;

      row.appendChild(info);

      if (isHost && p.id !== 0) {
        const kickBtn = document.createElement('button');
        kickBtn.textContent = 'Kick';
        kickBtn.style.background = 'rgba(244, 67, 54, 0.15)';
        kickBtn.style.color = '#F44336';
        kickBtn.style.border = '1px solid rgba(244, 67, 54, 0.3)';
        kickBtn.style.padding = '4px 8px';
        kickBtn.style.borderRadius = '4px';
        kickBtn.style.fontSize = '12px';
        kickBtn.style.fontWeight = 'bold';
        kickBtn.style.cursor = 'pointer';
        kickBtn.style.transition = 'all 0.2s';
        
        kickBtn.addEventListener('mouseover', () => {
          kickBtn.style.background = '#F44336';
          kickBtn.style.color = '#fff';
        });
        kickBtn.addEventListener('mouseout', () => {
          kickBtn.style.background = 'rgba(244, 67, 54, 0.15)';
          kickBtn.style.color = '#F44336';
        });

        kickBtn.addEventListener('click', () => {
          if (confirm(`Are you sure you want to kick ${p.name}?`)) {
            window.network.send('KICK_PLAYER', { playerId: p.id });
          }
        });

        row.appendChild(kickBtn);
      }

      listContainer.appendChild(row);
    });

    if (isHost) {
      const startBtn = document.getElementById('start-game-btn');
      if (players.length < 2) {
        startBtn.textContent = '🎲 Start Game (Wait for players)';
        startBtn.style.opacity = '0.6';
      } else {
        startBtn.textContent = `🎲 Start Game (${players.length} Players)`;
        startBtn.style.opacity = '1';
      }
    }
  }
}

window.MonopolyApp = MonopolyApp;
