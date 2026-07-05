// board.js — Board rendering and tile management

class BoardRenderer {
  constructor() {
    this.tileElements = {};
    this.tokenElements = {};
    this.tilePositions = this._calculateTilePositions();
  }

  _calculateTilePositions() {
    // Maps tile ID to grid position { row, col, side }
    const positions = {};
    // Bottom row: tiles 0-10, left to right (row 11, cols 1-11)
    for (let i = 0; i <= 10; i++) {
      positions[i] = { row: 10, col: 10 - i, side: 'bottom' };
    }
    // Left column: tiles 11-19, bottom to top (col 1, rows 10-2)
    for (let i = 11; i <= 19; i++) {
      positions[i] = { row: 10 - (i - 10), col: 0, side: 'left' };
    }
    // Top row: tiles 20-30, left to right (row 1, cols 1-11)
    for (let i = 20; i <= 30; i++) {
      positions[i] = { row: 0, col: i - 20, side: 'top' };
    }
    // Right column: tiles 31-39, top to bottom (col 11, rows 2-10)
    for (let i = 31; i <= 39; i++) {
      positions[i] = { row: i - 30, col: 10, side: 'right' };
    }
    return positions;
  }

  render(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const boardGrid = document.createElement('div');
    boardGrid.className = 'board-grid';
    boardGrid.id = 'board-grid';

    // Create all tiles
    BOARD_TILES.forEach(tile => {
      const pos = this.tilePositions[tile.id];
      const tileEl = this._createTileElement(tile, pos);
      boardGrid.appendChild(tileEl);
      this.tileElements[tile.id] = tileEl;
    });

    // Create center area
    const center = this._createCenterArea();
    boardGrid.appendChild(center);

    container.innerHTML = '';
    container.appendChild(boardGrid);
  }

  _createTileElement(tile, pos) {
    const el = document.createElement('div');
    el.className = `tile tile-${tile.type} tile-${pos.side}`;
    el.id = `tile-${tile.id}`;
    el.dataset.tileId = tile.id;

    // Grid position
    el.style.gridRow = pos.row + 1;
    el.style.gridColumn = pos.col + 1;

    if (tile.type === 'corner') {
      el.classList.add('tile-corner');
      el.innerHTML = this._renderCornerTile(tile);
    } else if (tile.type === 'property') {
      el.innerHTML = this._renderPropertyTile(tile, pos.side);
    } else if (tile.type === 'airport') {
      el.innerHTML = this._renderAirportTile(tile, pos.side);
    } else if (tile.type === 'utility') {
      el.innerHTML = this._renderUtilityTile(tile, pos.side);
    } else if (tile.type === 'tax') {
      el.innerHTML = this._renderTaxTile(tile, pos.side);
    } else if (tile.type === 'treasure' || tile.type === 'surprise') {
      el.innerHTML = this._renderCardTile(tile, pos.side);
    }

    // Token container
    const tokenContainer = document.createElement('div');
    tokenContainer.className = 'token-container';
    tokenContainer.id = `tokens-${tile.id}`;
    el.appendChild(tokenContainer);

    return el;
  }

  _renderCornerTile(tile) {
    const cornerClass = tile.id === 0 ? 'corner-go' :
                        tile.id === 10 ? 'corner-jail' :
                        tile.id === 20 ? 'corner-vacation' : 'corner-gotojail';
    
    let inner = '';
    if (tile.id === 0) {
      inner = `
        <div class="corner-content ${cornerClass}">
          <div class="corner-icon">GO</div>
          <div class="corner-arrows">▶▶</div>
          <div class="corner-sub">Collect $200</div>
        </div>`;
    } else if (tile.id === 10) {
      inner = `
        <div class="corner-content ${cornerClass}">
          <div class="corner-icon">${tile.icon}</div>
          <div class="corner-label">Just</div>
          <div class="corner-label">Visiting</div>
          <div class="jail-cell"><div class="jail-bars"></div></div>
        </div>`;
    } else if (tile.id === 20) {
      inner = `
        <div class="corner-content ${cornerClass}">
          <div class="corner-icon">${tile.icon}</div>
          <div class="corner-label">Vacation</div>
        </div>`;
    } else if (tile.id === 30) {
      inner = `
        <div class="corner-content ${cornerClass}">
          <div class="corner-icon">${tile.icon}</div>
          <div class="corner-label">Go to</div>
          <div class="corner-label">Jail</div>
        </div>`;
    }
    return inner;
  }

  _renderPropertyTile(tile, side) {
    const groupColor = COLOR_GROUPS[tile.group]?.color || '#666';
    const isVertical = (side === 'left' || side === 'right');
    
    return `
      <div class="tile-color-bar" style="background: ${groupColor}"></div>
      <div class="tile-content">
        <div class="tile-flag">${tile.flag || ''}</div>
        <div class="tile-name">${tile.name}</div>
        <div class="tile-price">${tile.price}$</div>
        <div class="tile-houses" id="houses-${tile.id}"></div>
      </div>
    `;
  }

  _renderAirportTile(tile, side) {
    return `
      <div class="tile-content tile-airport-content">
        <div class="tile-icon">${tile.icon}</div>
        <div class="tile-flag">${tile.flag || ''}</div>
        <div class="tile-name">${tile.name}</div>
        <div class="tile-price">${tile.price}$</div>
      </div>
    `;
  }

  _renderUtilityTile(tile, side) {
    return `
      <div class="tile-content tile-utility-content">
        <div class="tile-icon utility-icon">${tile.icon}</div>
        <div class="tile-name">${tile.name}</div>
        <div class="tile-price">${tile.price}$</div>
      </div>
    `;
  }

  _renderTaxTile(tile, side) {
    return `
      <div class="tile-content tile-tax-content">
        <div class="tile-icon">${tile.icon}</div>
        <div class="tile-name">${tile.name}</div>
        <div class="tile-price">${tile.amount}$</div>
      </div>
    `;
  }

  _renderCardTile(tile, side) {
    const cls = tile.type === 'treasure' ? 'tile-treasure-content' : 'tile-surprise-content';
    return `
      <div class="tile-content ${cls}">
        <div class="tile-icon">${tile.icon}</div>
        <div class="tile-name">${tile.name}</div>
      </div>
    `;
  }

  _createCenterArea() {
    const center = document.createElement('div');
    center.className = 'board-center';
    center.id = 'board-center';
    center.style.gridRow = '2 / 11';
    center.style.gridColumn = '2 / 11';

    center.innerHTML = `
      <div class="center-content">
        <div class="dice-area" id="dice-area">
          <div class="dice-container">
            <div class="die-scene" id="die-1">
              <div class="cube">
                <div class="cube-face face-1"><div class="pip pip-center"></div></div>
                <div class="cube-face face-6">
                  <div class="pip pip-top-left"></div><div class="pip pip-top-right"></div>
                  <div class="pip pip-mid-left"></div><div class="pip pip-mid-right"></div>
                  <div class="pip pip-bottom-left"></div><div class="pip pip-bottom-right"></div>
                </div>
                <div class="cube-face face-3">
                  <div class="pip pip-top-left"></div><div class="pip pip-center"></div><div class="pip pip-bottom-right"></div>
                </div>
                <div class="cube-face face-4">
                  <div class="pip pip-top-left"></div><div class="pip pip-top-right"></div>
                  <div class="pip pip-bottom-left"></div><div class="pip pip-bottom-right"></div>
                </div>
                <div class="cube-face face-2">
                  <div class="pip pip-top-left"></div><div class="pip pip-bottom-right"></div>
                </div>
                <div class="cube-face face-5">
                  <div class="pip pip-top-left"></div><div class="pip pip-top-right"></div><div class="pip pip-center"></div>
                  <div class="pip pip-bottom-left"></div><div class="pip pip-bottom-right"></div>
                </div>
              </div>
            </div>
            <div class="die-scene" id="die-2">
              <div class="cube">
                <div class="cube-face face-1"><div class="pip pip-center"></div></div>
                <div class="cube-face face-6">
                  <div class="pip pip-top-left"></div><div class="pip pip-top-right"></div>
                  <div class="pip pip-mid-left"></div><div class="pip pip-mid-right"></div>
                  <div class="pip pip-bottom-left"></div><div class="pip pip-bottom-right"></div>
                </div>
                <div class="cube-face face-3">
                  <div class="pip pip-top-left"></div><div class="pip pip-center"></div><div class="pip pip-bottom-right"></div>
                </div>
                <div class="cube-face face-4">
                  <div class="pip pip-top-left"></div><div class="pip pip-top-right"></div>
                  <div class="pip pip-bottom-left"></div><div class="pip pip-bottom-right"></div>
                </div>
                <div class="cube-face face-2">
                  <div class="pip pip-top-left"></div><div class="pip pip-bottom-right"></div>
                </div>
                <div class="cube-face face-5">
                  <div class="pip pip-top-left"></div><div class="pip pip-top-right"></div><div class="pip pip-center"></div>
                  <div class="pip pip-bottom-left"></div><div class="pip pip-bottom-right"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="turn-indicator" id="turn-indicator">
          <span class="turn-emoji"></span>
          <span class="turn-text">Roll the dice to start!</span>
        </div>
        <div class="action-log" id="action-log"></div>
      </div>
    `;

    return center;
  }

  // Place/move player tokens on tiles
  updateTokens(players) {
    // Clear all token containers
    document.querySelectorAll('.token-container').forEach(tc => tc.innerHTML = '');

    // Group players by position
    const positionMap = {};
    players.forEach(player => {
      if (player.isBankrupt) return;
      if (!positionMap[player.position]) positionMap[player.position] = [];
      positionMap[player.position].push(player);
    });

    // Render tokens
    Object.entries(positionMap).forEach(([pos, playersAtPos]) => {
      const container = document.getElementById(`tokens-${pos}`);
      if (!container) return;

      playersAtPos.forEach((player, index) => {
        const token = document.createElement('div');
        token.className = 'player-token';
        token.id = `token-${player.id}`;
        token.style.backgroundColor = player.tokenColor;
        token.style.setProperty('--token-offset', index);
        token.textContent = player.emoji;
        token.title = player.name;
        container.appendChild(token);
      });
    });
  }

  // Update house display on a property
  updateHouses(tileId, houseCount) {
    const container = document.getElementById(`houses-${tileId}`);
    if (!container) return;

    container.innerHTML = '';
    if (houseCount === 5) {
      // Hotel
      const hotel = document.createElement('span');
      hotel.className = 'hotel-icon';
      hotel.textContent = '🏨';
      container.appendChild(hotel);
    } else {
      for (let i = 0; i < houseCount; i++) {
        const house = document.createElement('span');
        house.className = 'house-icon';
        house.textContent = '🏠';
        container.appendChild(house);
      }
    }
  }

  // Highlight a tile (e.g. current player position)
  highlightTile(tileId, highlight = true) {
    const el = this.tileElements[tileId];
    if (el) {
      el.classList.toggle('tile-highlighted', highlight);
    }
  }

  // Show ownership indicator on tile
  setTileOwner(tileId, playerColor) {
    const el = this.tileElements[tileId];
    if (!el) return;

    let ownerIndicator = el.querySelector('.owner-indicator');
    if (!ownerIndicator) {
      ownerIndicator = document.createElement('div');
      ownerIndicator.className = 'owner-indicator';
      el.appendChild(ownerIndicator);
    }
    ownerIndicator.style.backgroundColor = playerColor;
    ownerIndicator.style.display = 'block';
  }

  clearTileOwner(tileId) {
    const el = this.tileElements[tileId];
    if (!el) return;
    const ownerIndicator = el.querySelector('.owner-indicator');
    if (ownerIndicator) ownerIndicator.style.display = 'none';
  }

  // Animate token movement
  async animateTokenMovement(player, fromPos, toPos) {
    const token = document.getElementById(`token-${player.id}`);
    if (!token) return;

    const steps = [];
    let current = fromPos;
    
    if (toPos > fromPos) {
      for (let i = fromPos + 1; i <= toPos; i++) steps.push(i);
    } else if (toPos < fromPos) {
      // Wrapping around the board
      for (let i = fromPos + 1; i <= 39; i++) steps.push(i);
      for (let i = 0; i <= toPos; i++) steps.push(i);
    }

    for (const step of steps) {
      player.position = step;
      this.updateTokens(window.game?.playerManager?.players || []);
      await this._delay(80);
    }
  }

  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Update dice display
  updateDice(die1, die2, rolling = false) {
    const d1El = document.getElementById('die-1');
    const d2El = document.getElementById('die-2');

    if (d1El && d2El) {
      const cube1 = d1El.querySelector('.cube');
      const cube2 = d2El.querySelector('.cube');

      if (cube1 && cube2) {
        if (rolling) {
          cube1.classList.add('cube-rolling');
          cube2.classList.add('cube-rolling');
        } else {
          cube1.classList.remove('cube-rolling');
          cube2.classList.remove('cube-rolling');
          this.applyCubeRotation(cube1, die1);
          this.applyCubeRotation(cube2, die2);
        }
      }
    }
  }

  applyCubeRotation(cube, value) {
    const xRots = 2;
    const yRots = 2;

    let rotX = xRots * 360;
    let rotY = yRots * 360;

    switch (value) {
      case 1:
        break;
      case 6:
        rotY += 180;
        break;
      case 3:
        rotY -= 90;
        break;
      case 4:
        rotY += 90;
        break;
      case 2:
        rotX -= 90;
        break;
      case 5:
        rotX += 90;
        break;
    }
    cube.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
  }
}

window.BoardRenderer = BoardRenderer;
