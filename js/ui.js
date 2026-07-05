// ui.js — UI Controllers (modals, panels, action log, sidebar)

class UIController {
  constructor() {
    this.logMessages = [];
    this.maxLogMessages = 50;
    this.setupChat();
    this.setupMobileTabs();
  }

  setupChat() {
    setTimeout(() => {
      const input = document.getElementById('chat-input');
      const sendBtn = document.getElementById('chat-send-btn');
      
      if (!input || !sendBtn) return;
      
      const sendMessage = () => {
        const text = input.value.trim();
        if (!text) return;

        const isOnline = window.network && window.network.ws && 
                         window.network.ws.readyState === WebSocket.OPEN && 
                         window.network.playerId !== null;

        if (isOnline) {
          // Online mode: Send to server
          let name = "Player";
          let color = "#2196F3";
          
          if (window.network.players) {
            const me = window.network.players.find(p => p.id === window.network.playerId);
            if (me) {
              name = me.name;
              color = me.color;
            }
          }
          window.network.sendChat(name, text, color);
          input.value = '';
        } else {
          // Local/offline mode: Render locally immediately
          let name = "Player";
          let color = "#F44336";

          if (window.game && window.game.playerManager) {
            const cp = window.game.playerManager.getCurrentPlayer();
            if (cp) {
              name = cp.name;
              color = cp.color;
            }
          }
          
          this.addChatMessage(name, text, color);
          input.value = '';
        }
      };

      sendBtn.addEventListener('click', sendMessage);
      input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
      });

      if (window.network) {
        window.network.on('CHAT_MESSAGE', (data) => {
          this.addChatMessage(data.payload.author, data.payload.message, data.payload.color);
        });
      }
    }, 100);
  }

  setupMobileTabs() {
    setTimeout(() => {
      const gameScreen = document.getElementById('game-screen');
      const btnBoard = document.getElementById('btn-nav-board');
      const btnPlayers = document.getElementById('btn-nav-players');
      const btnChat = document.getElementById('btn-nav-chat');
      
      if (!gameScreen || !btnBoard || !btnPlayers || !btnChat) return;

      // Set default class
      gameScreen.classList.add('show-board');

      const setActiveTab = (tabName, activeBtn) => {
        gameScreen.classList.remove('show-board', 'show-players', 'show-chat');
        gameScreen.classList.add(`show-${tabName}`);

        [btnBoard, btnPlayers, btnChat].forEach(btn => btn.classList.remove('active'));
        activeBtn.classList.add('active');
        
        window.scrollTo(0, 0);
      };

      btnBoard.addEventListener('click', () => setActiveTab('board', btnBoard));
      btnPlayers.addEventListener('click', () => setActiveTab('players', btnPlayers));
      btnChat.addEventListener('click', () => setActiveTab('chat', btnChat));
    }, 100);
  }

  addChatMessage(author, text, color) {
    const container = document.getElementById('chat-messages');
    if (!container) return;
    
    const msg = document.createElement('div');
    msg.className = 'chat-message';
    msg.innerHTML = `<span class="chat-author" style="color: ${color}">${author}:</span> <span class="chat-text">${text}</span>`;
    
    container.appendChild(msg);
    container.scrollTop = container.scrollHeight;
  }

  // === LOBBY SCREEN ===
  showLobby() {
    document.getElementById('lobby-screen').style.display = 'flex';
    document.getElementById('game-screen').style.display = 'none';
    document.getElementById('game-over-screen').style.display = 'none';
  }

  hideLobby() {
    document.getElementById('lobby-screen').style.display = 'none';
    document.getElementById('game-screen').style.display = 'flex';
  }

  // === PLAYER SIDEBAR ===
  updatePlayerPanel(players, currentPlayerId) {
    const panel = document.getElementById('player-list');
    if (!panel) return;

    panel.innerHTML = '';
    players.forEach((player, index) => {
      const card = document.createElement('div');
      card.className = `player-card ${player.id === currentPlayerId ? 'player-active' : ''} ${player.isBankrupt ? 'player-bankrupt' : ''}`;
      card.id = `player-card-${player.id}`;

      const isOrganizer = index === 0;
      const propertyIcons = this._getPropertyIcons(player);

      card.innerHTML = `
        <div class="player-card-inner">
          <div class="player-avatar" style="background: ${player.color}">
            <span class="player-emoji">${player.emoji}</span>
          </div>
          <div class="player-props-mini">${propertyIcons}</div>
          <div class="player-info">
            ${isOrganizer ? '<span class="organizer-badge">👑 Organizer</span>' : ''}
            <span class="player-name-text" style="color: ${player.lightColor}">${player.name}</span>
            ${player.isBot ? '<span class="bot-badge">🤖</span>' : ''}
          </div>
          <div class="player-balance ${player.money < 100 ? 'low-balance' : ''}">
            $${player.money.toLocaleString()}
          </div>
        </div>
      `;

      if (player.isBankrupt) {
        const bankrupt = document.createElement('div');
        bankrupt.className = 'bankrupt-overlay';
        bankrupt.textContent = '💀 BANKRUPT';
        card.appendChild(bankrupt);
      }

      card.addEventListener('click', () => this.showPlayerProperties(player));
      panel.appendChild(card);
    });
  }

  _getPropertyIcons(player) {
    if (player.properties.length === 0) return '';
    
    const groups = {};
    player.properties.forEach(id => {
      const tile = BOARD_TILES[id];
      if (tile.group) {
        if (!groups[tile.group]) groups[tile.group] = 0;
        groups[tile.group]++;
      }
    });

    let html = '';
    Object.entries(groups).forEach(([group, count]) => {
      const color = COLOR_GROUPS[group]?.color || '#666';
      for (let i = 0; i < count; i++) {
        html += `<div class="prop-dot" style="background:${color}" title="${group}"></div>`;
      }
    });

    // Add airports
    const airports = player.properties.filter(id => BOARD_TILES[id].type === 'airport').length;
    for (let i = 0; i < airports; i++) {
      html += `<div class="prop-dot prop-airport" title="Airport">✈️</div>`;
    }

    // Add utilities
    const utilities = player.properties.filter(id => BOARD_TILES[id].type === 'utility').length;
    for (let i = 0; i < utilities; i++) {
      const tile = BOARD_TILES[player.properties.find(id => BOARD_TILES[id].type === 'utility')];
      html += `<div class="prop-dot prop-utility" title="${tile?.name || 'Utility'}">${tile?.icon || '⚡'}</div>`;
    }

    return html;
  }

  // === ACTION LOG ===
  addLog(message, playerColor = null) {
    const log = document.getElementById('action-log');
    if (!log) return;

    const entry = document.createElement('div');
    entry.className = 'log-entry log-entry-new';
    entry.innerHTML = message;
    if (playerColor) {
      entry.style.borderLeft = `3px solid ${playerColor}`;
    }

    log.insertBefore(entry, log.firstChild);
    this.logMessages.unshift(message);

    // Trim old messages
    while (log.children.length > this.maxLogMessages) {
      log.removeChild(log.lastChild);
    }

    // Remove animation class after animation
    setTimeout(() => entry.classList.remove('log-entry-new'), 500);
  }

  formatPlayerName(player) {
    return `<span class="log-player" style="color:${player.lightColor}">● ${player.name}</span>`;
  }

  // === TURN INDICATOR ===
  updateTurnIndicator(player, message = null) {
    const indicator = document.getElementById('turn-indicator');
    if (!indicator) return;

    const text = message || `${player.name} is playing...`;
    indicator.innerHTML = `
      <span class="turn-emoji" style="background:${player.color}">${player.emoji}</span>
      <span class="turn-text">${text}</span>
    `;
    indicator.style.borderColor = player.color;
  }

  // === DICE BUTTON ===
  showRollButton(show = true, player = null) {
    const btn = document.getElementById('roll-dice-btn');
    if (!btn) return;

    btn.style.display = show ? 'flex' : 'none';
    if (player) {
      btn.style.background = `linear-gradient(135deg, ${player.color}, ${player.color}88)`;
    }
  }

  // === PROPERTY PURCHASE MODAL ===
  showPurchaseModal(tile, player, onBuy, onAuction) {
    const modal = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    if (!modal || !content) return;

    const groupColor = tile.group ? COLOR_GROUPS[tile.group]?.color : '#666';
    const playerMoney = typeof player === 'object' ? player.money : player;
    const canAfford = typeof player === 'object' ? player.canAfford(tile.price) : (player >= tile.price);
    
    let rentTable = '';
    if (tile.type === 'property') {
      rentTable = `
        <div class="deed-rent-table">
          <div class="rent-row"><span>Rent</span><span>$${tile.rent[0]}</span></div>
          <div class="rent-row"><span>With 1 House</span><span>$${tile.rent[1]}</span></div>
          <div class="rent-row"><span>With 2 Houses</span><span>$${tile.rent[2]}</span></div>
          <div class="rent-row"><span>With 3 Houses</span><span>$${tile.rent[3]}</span></div>
          <div class="rent-row"><span>With 4 Houses</span><span>$${tile.rent[4]}</span></div>
          <div class="rent-row"><span>With Hotel</span><span>$${tile.rent[5]}</span></div>
          <div class="rent-row"><span>House Cost</span><span>$${tile.buildCost}</span></div>
        </div>
      `;
    } else if (tile.type === 'airport') {
      rentTable = `
        <div class="deed-rent-table">
          <div class="rent-row"><span>1 Airport</span><span>$25</span></div>
          <div class="rent-row"><span>2 Airports</span><span>$50</span></div>
          <div class="rent-row"><span>3 Airports</span><span>$100</span></div>
          <div class="rent-row"><span>4 Airports</span><span>$200</span></div>
        </div>
      `;
    } else if (tile.type === 'utility') {
      rentTable = `
        <div class="deed-rent-table">
          <div class="rent-row"><span>1 Utility</span><span>4× dice roll</span></div>
          <div class="rent-row"><span>2 Utilities</span><span>10× dice roll</span></div>
        </div>
      `;
    }

    content.innerHTML = `
      <div class="title-deed">
        <div class="deed-header" style="background: ${groupColor}">
          <div class="deed-flag">${tile.flag || tile.icon || ''}</div>
          <div class="deed-title">${tile.name}</div>
          <div class="deed-price">Price: $${tile.price}</div>
        </div>
        ${rentTable}
        <div class="deed-actions">
          <button class="btn btn-buy" id="btn-buy">
            <span>🏠 Buy — $${tile.price}</span>
          </button>
          <button class="btn btn-auction" id="btn-auction">
            <span>🔨 Pass</span>
          </button>
        </div>
        <div class="deed-balance">Your balance: $${playerMoney.toLocaleString()}</div>
      </div>
    `;

    const buyBtn = document.getElementById('btn-buy');
    const auctionBtn = document.getElementById('btn-auction');

    if (!canAfford) {
      buyBtn.disabled = true;
      buyBtn.classList.add('btn-disabled');
    }

    buyBtn.addEventListener('click', () => {
      this.hideModal();
      onBuy();
    });
    auctionBtn.addEventListener('click', () => {
      this.hideModal();
      onAuction();
    });

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('modal-visible'), 10);
  }

  // === CARD MODAL ===
  showCardModal(card, type, onClose) {
    const modal = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    if (!modal || !content) return;

    const bgColor = type === 'treasure' ? '#FF6B00' : '#7B1FA2';
    const icon = type === 'treasure' ? '📦' : '❓';

    content.innerHTML = `
      <div class="card-reveal">
        <div class="card-header" style="background: ${bgColor}">
          <div class="card-type-icon">${icon}</div>
          <div class="card-type-name">${type === 'treasure' ? 'Treasure' : 'Surprise'}</div>
        </div>
        <div class="card-body">
          <p class="card-text">${card.text}</p>
        </div>
        <button class="btn btn-ok" id="btn-card-ok">OK</button>
      </div>
    `;

    document.getElementById('btn-card-ok').addEventListener('click', () => {
      this.hideModal();
      onClose();
    });

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('modal-visible'), 10);
  }

  // === JAIL MODAL ===
  showJailModal(player, canPayFine, hasCard, onRollDoubles, onPayFine, onUseCard) {
    const modal = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    if (!modal || !content) return;

    content.innerHTML = `
      <div class="jail-modal">
        <div class="jail-header">
          <div class="jail-icon">🔒</div>
          <div class="jail-title">You're in Jail!</div>
          <div class="jail-sub">Turn ${player.jailTurns + 1} of 3</div>
        </div>
        <div class="jail-actions">
          <button class="btn btn-jail-roll" id="btn-jail-roll">
            🎲 Roll for Doubles
          </button>
          <button class="btn btn-jail-pay" id="btn-jail-pay" ${!canPayFine ? 'disabled' : ''}>
            💰 Pay $50 Fine
          </button>
          ${hasCard ? `<button class="btn btn-jail-card" id="btn-jail-card">
            🃏 Use Get Out of Jail Free Card
          </button>` : ''}
        </div>
      </div>
    `;

    document.getElementById('btn-jail-roll').addEventListener('click', () => {
      this.hideModal();
      onRollDoubles();
    });
    document.getElementById('btn-jail-pay').addEventListener('click', () => {
      this.hideModal();
      onPayFine();
    });
    if (hasCard) {
      document.getElementById('btn-jail-card').addEventListener('click', () => {
        this.hideModal();
        onUseCard();
      });
    }

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('modal-visible'), 10);
  }

  // === BUILD HOUSES MODAL ===
  showBuildModal(player, buildableProperties, onBuild) {
    const modal = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    if (!modal || !content) return;

    if (buildableProperties.length === 0) {
      content.innerHTML = `
        <div class="build-modal">
          <div class="build-header">🏗️ Build Houses</div>
          <p class="build-empty">You don't have any complete color sets to build on.</p>
          <button class="btn btn-ok" id="btn-build-close">OK</button>
        </div>
      `;
      document.getElementById('btn-build-close')?.addEventListener('click', () => this.hideModal());
    } else {
      let propHtml = '';
      buildableProperties.forEach(tile => {
        const groupColor = COLOR_GROUPS[tile.group]?.color || '#666';
        const houses = tile.houses || 0;
        const maxed = houses >= 5;
        const cost = tile.buildCost;
        const canAfford = player.canAfford(cost);

        propHtml += `
          <div class="build-property">
            <div class="build-prop-color" style="background:${groupColor}"></div>
            <div class="build-prop-info">
              <div class="build-prop-name">${tile.flag || ''} ${tile.name}</div>
              <div class="build-prop-houses">${houses === 5 ? '🏨 Hotel' : '🏠'.repeat(houses) || 'No houses'}</div>
            </div>
            <button class="btn btn-build-house" data-tile-id="${tile.id}" 
              ${maxed || !canAfford ? 'disabled' : ''}>
              ${maxed ? 'Maxed' : `Build $${cost}`}
            </button>
          </div>
        `;
      });

      content.innerHTML = `
        <div class="build-modal">
          <div class="build-header">🏗️ Build Houses & Hotels</div>
          <div class="build-balance">Balance: $${player.money.toLocaleString()}</div>
          <div class="build-properties">${propHtml}</div>
          <button class="btn btn-ok" id="btn-build-close">Done</button>
        </div>
      `;

      document.querySelectorAll('.btn-build-house').forEach(btn => {
        btn.addEventListener('click', () => {
          const tileId = parseInt(btn.dataset.tileId);
          onBuild(tileId);
          // Refresh the modal
          const updatedBuildable = this._getUpdatedBuildable(player);
          this.showBuildModal(player, updatedBuildable, onBuild);
        });
      });

      document.getElementById('btn-build-close')?.addEventListener('click', () => this.hideModal());
    }

    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('modal-visible'), 10);
  }

  _getUpdatedBuildable(player) {
    return player.properties
      .map(id => BOARD_TILES[id])
      .filter(tile => tile.type === 'property' && player.ownsAllInGroup(tile.group) && (tile.houses || 0) < 5);
  }

  // === RENT PAYMENT NOTIFICATION ===
  showRentNotification(payer, owner, amount, propertyName) {
    const notif = document.createElement('div');
    notif.className = 'rent-notification';
    notif.innerHTML = `
      <div class="rent-notif-content">
        <span style="color:${payer.lightColor}">${payer.name}</span> 
        paid <strong>$${amount}</strong> rent to 
        <span style="color:${owner.lightColor}">${owner.name}</span>
        <div class="rent-notif-property">for ${propertyName}</div>
      </div>
    `;
    document.body.appendChild(notif);
    setTimeout(() => notif.classList.add('rent-notif-show'), 10);
    setTimeout(() => {
      notif.classList.remove('rent-notif-show');
      setTimeout(() => notif.remove(), 500);
    }, 2500);
  }

  // === PLAYER PROPERTIES VIEW ===
  showPlayerProperties(player) {
    if (player.properties.length === 0) return;

    const modal = document.getElementById('modal-overlay');
    const content = document.getElementById('modal-content');
    if (!modal || !content) return;

    let html = `<div class="player-props-modal">
      <div class="props-header" style="border-color: ${player.color}">
        <span class="props-avatar" style="background:${player.color}">${player.emoji}</span>
        <span>${player.name}'s Properties</span>
      </div>
      <div class="props-list">`;

    player.properties.forEach(id => {
      const tile = BOARD_TILES[id];
      const color = tile.group ? COLOR_GROUPS[tile.group]?.color : '#666';
      html += `
        <div class="props-item">
          <div class="props-color" style="background:${color}"></div>
          <div class="props-detail">
            <div>${tile.flag || tile.icon || ''} ${tile.name}</div>
            <div class="props-sub">${tile.houses ? (tile.houses === 5 ? '🏨' : '🏠'.repeat(tile.houses)) : ''}</div>
          </div>
        </div>`;
    });

    html += `</div>
      <button class="btn btn-ok" id="btn-props-close">Close</button>
    </div>`;

    content.innerHTML = html;
    document.getElementById('btn-props-close')?.addEventListener('click', () => this.hideModal());
    modal.style.display = 'flex';
    setTimeout(() => modal.classList.add('modal-visible'), 10);
  }

  // === GAME OVER SCREEN ===
  showGameOver(winner, players) {
    const screen = document.getElementById('game-over-screen');
    if (!screen) return;

    const sorted = [...players].sort((a, b) => b.getTotalWorth() - a.getTotalWorth());

    let rankings = '';
    sorted.forEach((p, i) => {
      const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '  ';
      rankings += `
        <div class="ranking-row ${i === 0 ? 'ranking-winner' : ''}">
          <span class="ranking-medal">${medal}</span>
          <span class="ranking-avatar" style="background:${p.color}">${p.emoji}</span>
          <span class="ranking-name">${p.name}</span>
          <span class="ranking-worth">$${p.getTotalWorth().toLocaleString()}</span>
        </div>`;
    });

    screen.innerHTML = `
      <div class="game-over-content">
        <div class="game-over-crown">👑</div>
        <h1 class="game-over-title">${winner.name} Wins!</h1>
        <div class="game-over-subtitle">Total Net Worth: $${winner.getTotalWorth().toLocaleString()}</div>
        <div class="rankings">${rankings}</div>
        <button class="btn btn-play-again" id="btn-play-again">
          🎲 Play Again
        </button>
      </div>
    `;

    screen.style.display = 'flex';

    document.getElementById('btn-play-again')?.addEventListener('click', () => {
      location.reload();
    });
  }

  // === MODAL HELPERS ===
  hideModal() {
    const modal = document.getElementById('modal-overlay');
    if (modal) {
      modal.classList.remove('modal-visible');
      setTimeout(() => {
        modal.style.display = 'none';
      }, 300);
    }
  }

  // === CENTER MESSAGE ===
  showCenterMessage(text, color = null) {
    const indicator = document.getElementById('turn-indicator');
    if (!indicator) return;
    indicator.innerHTML = `<span class="turn-text" ${color ? `style="color:${color}"` : ''}>${text}</span>`;
  }

  // === BOTTOM HUD ===
  updateBottomHud(player) {
    const hud = document.getElementById('bottom-hud');
    if (!hud) return;

    if (!player || player.properties.length === 0) {
      hud.innerHTML = '<div class="hud-empty">No properties owned yet</div>';
      return;
    }

    let html = '';
    player.properties.forEach(id => {
      const tile = BOARD_TILES[id];
      const color = tile.group ? COLOR_GROUPS[tile.group]?.color : '#888';
      const houses = tile.houses || 0;

      html += `
        <div class="hud-card" style="border-top: 3px solid ${color}">
          <div class="hud-card-name">${tile.name}</div>
          <div class="hud-card-houses">${houses === 5 ? '🏨' : '🏠'.repeat(houses)}</div>
          ${tile.price ? `<div class="hud-card-price">${tile.price}$</div>` : ''}
        </div>
      `;
    });

    hud.innerHTML = html;
  }
}

window.UIController = UIController;
