// game.js — Core game engine (turns, dice, movement, rules)

class MonopolyGame {
  constructor(isOnline = false) {
    this.isOnline = isOnline;
    this.playerManager = new PlayerManager();
    this.board = new BoardRenderer();
    this.ui = new UIController();
    this.treasureDeck = new CardDeck(TREASURE_CARDS);
    this.surpriseDeck = new CardDeck(SURPRISE_CARDS);
    this.ai = new AIBot();

    this.isRunning = false;
    this.turnInProgress = false;
    this.lastDiceRoll = { die1: 1, die2: 1 };
    this.moveCount = 0;
  }

  // === GAME SETUP ===
  start(playerConfigs, initialState = null) {
    // playerConfigs: [{ name, isBot }]
    playerConfigs.forEach(cfg => {
      const p = this.playerManager.addPlayer(cfg.name, cfg.isBot);
      if (p) {
         p.emoji = cfg.emoji || p.emoji;
         p.color = cfg.color || p.color;
         p.tokenColor = cfg.tokenColor || p.tokenColor;
      }
    });

    if (initialState) {
       this.setState(initialState);
    } else {
       // Initialize houses on all property tiles
       BOARD_TILES.forEach(tile => {
         if (tile.type === 'property') {
           tile.houses = 0;
           tile.mortgaged = false;
         }
       });
    }

    this.board.render('board-container');
    this.board.updateTokens(this.playerManager.players);
    this.ui.updatePlayerPanel(this.playerManager.players, 0);

    this.isRunning = true;
    this.ui.addLog('🎲 Game started! Good luck everyone!');

    // Set up roll button
    const rollBtn = document.getElementById('roll-dice-btn');
    if (rollBtn) {
      rollBtn.addEventListener('click', () => this.onRollDice());
    }

    // Set up build button
    const buildBtn = document.getElementById('build-btn');
    if (buildBtn) {
      buildBtn.addEventListener('click', () => this.onBuildHouses());
    }

    this.setupNetwork();
    
    if (!initialState) {
       this.startTurn();
    } else {
       // Resume from state
       this.ui.updatePlayerPanel(this.playerManager.players, this.playerManager.currentPlayerIndex);
       this.board.updateTokens(this.playerManager.players);
       this.board.render('board-container'); // Re-render to show houses
       
       const cp = this.playerManager.getCurrentPlayer();
       if (cp.id === window.network.playerId || cp.isBot) {
         this.startTurn(); // Resume loop if it's our turn
       } else {
         this.ui.showCenterMessage(`${cp.name} is playing...`, cp.color);
       }
    }
  }

  setupNetwork() {
    if (this.isOnline && window.network) {
      window.network.on('GAME_ACTION', (data) => {
        const { action, data: actionData } = data.payload;
        if (action === 'ROLL') {
           this.performDiceRoll(actionData.die1, actionData.die2);
        } else if (action === 'BUY') {
           this.purchaseProperty(this.playerManager.getCurrentPlayer(), BOARD_TILES[actionData.tileId]);
        } else if (action === 'PASS') {
           this.endTurn();
        }
      });
    }
  }

  getState() {
    return {
       players: this.playerManager.players.map(p => ({ ...p })), // clone
       currentPlayerIndex: this.playerManager.currentPlayerIndex,
       tiles: BOARD_TILES.map(t => ({ houses: t.houses, mortgaged: t.mortgaged, ownerId: t.ownerId }))
    };
  }

  setState(state) {
    this.playerManager.players = state.players.map(p => Object.assign(new Player(p.id, p.name, p.isBot), p));
    this.playerManager.currentPlayerIndex = state.currentPlayerIndex;
    
    state.tiles.forEach((t, i) => {
       BOARD_TILES[i].houses = t.houses;
       BOARD_TILES[i].mortgaged = t.mortgaged;
       BOARD_TILES[i].ownerId = t.ownerId;
    });
  }

  // === TURN FLOW ===
  startTurn() {
    if (!this.isRunning) return;

    const player = this.playerManager.getCurrentPlayer();
    player.doublesCount = 0;

    this.ui.updateTurnIndicator(player);
    this.ui.updatePlayerPanel(this.playerManager.players, player.id);
    this.ui.updateBottomHud(player);
    
    // Disable buttons if online and not our turn
    const isOurTurn = !this.isOnline || (window.network.playerId === player.id);
    document.getElementById('roll-dice-btn').disabled = !isOurTurn || player.isBot;
    document.getElementById('build-btn').disabled = !isOurTurn || player.isBot;

    if (player.inJail) {
      this.handleJailTurn(player);
    } else if (player.isBot && isOurTurn) {
      this.ui.showRollButton(false);
      setTimeout(() => this.botTurn(player), 1200);
    } else {
      this.ui.showRollButton(isOurTurn, player);
    }
  }

  onRollDice() {
    const player = this.playerManager.getCurrentPlayer();
    if (this.turnInProgress || player.isBot) return;
    
    const isOurTurn = !this.isOnline || (window.network.playerId === player.id);
    if (!isOurTurn) return;

    this.turnInProgress = true;
    const { die1, die2 } = this.rollDice();
    
    if (this.isOnline) {
      window.network.sendAction('ROLL', { die1, die2 }, this.getState());
    }

    this.performDiceRoll(die1, die2);
  }

  performDiceRoll(die1, die2) {
    this.turnInProgress = true;
    const player = this.playerManager.getCurrentPlayer();
    this.lastDiceRoll = { die1, die2 };
    this.rollAndMove(player, die1, die2);
  }

  async rollAndMove(player, die1, die2) {
    const isDoubles = die1 === die2;
    const total = die1 + die2;

    // Animate dice
    await this.animateDiceRoll(die1, die2);

    this.ui.addLog(
      `${this.ui.formatPlayerName(player)} rolled ${die1} + ${die2} = ${total}${isDoubles ? ' <span class="log-doubles">DOUBLES!</span>' : ''}`,
      player.color
    );

    // Check for third doubles (go to jail)
    if (isDoubles) {
      player.doublesCount++;
      if (player.doublesCount >= 3) {
        this.ui.addLog(`${this.ui.formatPlayerName(player)} rolled doubles 3 times! Go to Jail! 🚔`, player.color);
        player.goToJail();
        this.board.updateTokens(this.playerManager.players);
        this.turnInProgress = false;
        this.endTurn();
        return;
      }
    }

    // Move player
    const oldPos = player.position;
    let newPos = (oldPos + total) % 40;

    // Check if passed GO
    if (newPos < oldPos) {
      player.receive(200);
      player.timesPassedGo++;
      this.ui.addLog(`${this.ui.formatPlayerName(player)} passed through GO and received $200 💰`, player.color);
    }

    // Animate movement
    await this.board.animateTokenMovement(player, oldPos, newPos);
    player.position = newPos;
    this.board.updateTokens(this.playerManager.players);

    // Handle landing
    await this.handleLanding(player, newPos);

    this.ui.updatePlayerPanel(this.playerManager.players, player.id);
    this.ui.updateBottomHud(player);
    this.turnInProgress = false;

    // Check for game over
    if (this.playerManager.isGameOver()) {
      this.endGame();
      return;
    }

    // Extra turn for doubles
    if (isDoubles && !player.isBankrupt && !player.inJail) {
      this.ui.addLog(`${this.ui.formatPlayerName(player)} gets another turn! 🎲`, player.color);
      if (player.isBot) {
        setTimeout(() => this.botTurn(player), 1200);
      } else {
        this.ui.showRollButton(true, player);
      }
    } else {
      this.endTurn();
    }
  }

  rollDice() {
    const forceCheckbox = document.getElementById('cheat-force-roll');
    if (forceCheckbox && forceCheckbox.checked) {
      const die1 = parseInt(document.getElementById('cheat-die-1').value) || 1;
      const die2 = parseInt(document.getElementById('cheat-die-2').value) || 1;
      forceCheckbox.checked = false;
      return { die1, die2 };
    }
    const die1 = Math.floor(Math.random() * 6) + 1;
    const die2 = Math.floor(Math.random() * 6) + 1;
    return { die1, die2 };
  }

  async animateDiceRoll(die1, die2) {
    const d1El = document.getElementById('die-1');
    const d2El = document.getElementById('die-2');

    if (!d1El || !d2El) return;

    const cube1 = d1El.querySelector('.cube');
    const cube2 = d2El.querySelector('.cube');

    if (cube1 && cube2) {
      cube1.classList.add('cube-rolling');
      cube2.classList.add('cube-rolling');

      // Rapidly spin cubes on multiple axes to simulate 3D roll
      for (let i = 0; i < 10; i++) {
        const rx1 = Math.random() * 720 - 360;
        const ry1 = Math.random() * 720 - 360;
        const rz1 = Math.random() * 720 - 360;
        const rx2 = Math.random() * 720 - 360;
        const ry2 = Math.random() * 720 - 360;
        const rz2 = Math.random() * 720 - 360;
        cube1.style.transform = `rotateX(${rx1}deg) rotateY(${ry1}deg) rotateZ(${rz1}deg)`;
        cube2.style.transform = `rotateX(${rx2}deg) rotateY(${ry2}deg) rotateZ(${rz2}deg)`;
        await this._delay(80);
      }

      cube1.classList.remove('cube-rolling');
      cube2.classList.remove('cube-rolling');
    }

    d1El.classList.add('dice-landed');
    d2El.classList.add('dice-landed');

    this.board.updateDice(die1, die2);

    await this._delay(300);
    d1El.classList.remove('dice-landed');
    d2El.classList.remove('dice-landed');
  }

  // === LANDING HANDLERS ===
  async handleLanding(player, tileId) {
    const tile = BOARD_TILES[tileId];

    switch (tile.type) {
      case 'property':
      case 'airport':
      case 'utility':
        await this.handlePropertyLanding(player, tile);
        break;
      case 'tax':
        this.handleTaxLanding(player, tile);
        break;
      case 'treasure':
        await this.handleCardLanding(player, 'treasure');
        break;
      case 'surprise':
        await this.handleCardLanding(player, 'surprise');
        break;
      case 'corner':
        this.handleCornerLanding(player, tile);
        break;
    }
  }

  async handlePropertyLanding(player, tile) {
    const owner = this.playerManager.getPropertyOwner(tile.id);

    if (!owner) {
      await this.showPurchaseModal(player, tile);
    } else if (owner.id !== player.id) {
      // Pay rent
      const rent = this.calculateRent(tile, owner);
      this.payRent(player, owner, rent, tile.name);
    }
  }

  showPurchaseModal(player, tile) {
    const isOurTurn = !this.isOnline || (window.network.playerId === player.id);

    if (player.isBot) {
      this.ai.decidePurchase(player, tile, this);
      return;
    }
    
    if (!isOurTurn) {
      this.ui.showCenterMessage(`Waiting for ${player.name} to decide...`);
      return; // Remote player handles their own purchase UI
    }

    return new Promise(resolve => {
      this.ui.showPurchaseModal(tile, player,
        // On Buy
        () => {
          if (this.isOnline) window.network.sendAction('BUY', { tileId: tile.id }, this.getState());
          this.purchaseProperty(player, tile);
          resolve();
        },
        // On Pass
        () => {
          if (this.isOnline) window.network.sendAction('PASS', {}, this.getState());
          this.ui.addLog(`• ${player.name} passed on ${tile.name}`);
          resolve();
        }
      );
    });
  }

  purchaseProperty(player, tile) {
    if (!player.canAfford(tile.price)) {
      this.ui.addLog(`${this.ui.formatPlayerName(player)} can't afford ${tile.name}!`, player.color);
      return;
    }
    player.pay(tile.price);
    player.addProperty(tile.id);
    this.board.setTileOwner(tile.id, player.color);
    this.ui.addLog(`${this.ui.formatPlayerName(player)} bought ${tile.flag || ''} ${tile.name} for $${tile.price}`, player.color);
    this.ui.updatePlayerPanel(this.playerManager.players, player.id);
  }

  calculateRent(tile, owner) {
    if (tile.mortgaged) return 0;

    if (tile.type === 'property') {
      const houses = tile.houses || 0;
      let rent = tile.rent[houses];
      // Double rent for complete set with no houses
      if (houses === 0 && owner.ownsAllInGroup(tile.group)) {
        rent *= 2;
      }
      return rent;
    }

    if (tile.type === 'airport') {
      const count = owner.getAirportCount();
      return 25 * Math.pow(2, count - 1); // 25, 50, 100, 200
    }

    if (tile.type === 'utility') {
      const count = owner.getUtilityCount();
      const diceTotal = this.lastDiceRoll.die1 + this.lastDiceRoll.die2;
      return count === 1 ? 4 * diceTotal : 10 * diceTotal;
    }

    return 0;
  }

  payRent(payer, owner, amount, propertyName) {
    if (amount === 0) return;

    const couldPay = payer.pay(amount);
    owner.receive(amount);
    payer.totalRentPaid += amount;
    owner.totalRentCollected += amount;

    this.ui.addLog(
      `${this.ui.formatPlayerName(payer)} paid $${amount} to ${this.ui.formatPlayerName(owner)} for ${propertyName}`,
      payer.color
    );
    this.ui.showRentNotification(payer, owner, amount, propertyName);

    if (!couldPay || payer.money < 0) {
      this.handleBankruptcy(payer, owner);
    }
  }

  handleTaxLanding(player, tile) {
    const amount = tile.amount;
    this.ui.addLog(`${this.ui.formatPlayerName(player)} paid a $${amount} tax 💸`, player.color);
    const couldPay = player.pay(amount);
    if (!couldPay || player.money < 0) {
      this.handleBankruptcy(player, null);
    }
  }

  async handleCardLanding(player, type) {
    const deck = type === 'treasure' ? this.treasureDeck : this.surpriseDeck;
    const card = deck.draw();

    if (player.isBot) {
      this.executeCard(player, card, type);
      return;
    }

    return new Promise(resolve => {
      this.ui.showCardModal(card, type, () => {
        this.executeCard(player, card, type);
        resolve();
      });
    });
  }

  executeCard(player, card, type) {
    this.ui.addLog(
      `${this.ui.formatPlayerName(player)} got a ${type} card: ${card.text}`,
      player.color
    );

    switch (card.action) {
      case 'collect':
        player.receive(card.amount);
        break;
      case 'pay':
        const couldPay = player.pay(card.amount);
        if (!couldPay || player.money < 0) this.handleBankruptcy(player, null);
        break;
      case 'moveTo':
        this.movePlayerTo(player, card.destination);
        break;
      case 'goToJail':
        player.goToJail();
        this.board.updateTokens(this.playerManager.players);
        this.ui.addLog(`${this.ui.formatPlayerName(player)} got into jail 🔒`, player.color);
        break;
      case 'jailCard':
        player.hasJailCard = true;
        this.ui.addLog(`${this.ui.formatPlayerName(player)} got a Get Out of Jail Free card 🃏`, player.color);
        break;
      case 'collectFromAll':
        const activePlayers = this.playerManager.getActivePlayers().filter(p => p.id !== player.id);
        activePlayers.forEach(p => {
          p.pay(card.amount);
          player.receive(card.amount);
        });
        break;
      case 'payToAll':
        const others = this.playerManager.getActivePlayers().filter(p => p.id !== player.id);
        others.forEach(p => {
          player.pay(card.amount);
          p.receive(card.amount);
        });
        if (player.money < 0) this.handleBankruptcy(player, null);
        break;
      case 'moveBack':
        const newPos = (player.position - card.spaces + 40) % 40;
        player.position = newPos;
        this.board.updateTokens(this.playerManager.players);
        break;
      case 'repairs':
        const { houses, hotels } = player.getHouseCount();
        const repairCost = houses * card.houseCost + hotels * card.hotelCost;
        if (repairCost > 0) {
          player.pay(repairCost);
          this.ui.addLog(`${this.ui.formatPlayerName(player)} paid $${repairCost} for repairs`, player.color);
          if (player.money < 0) this.handleBankruptcy(player, null);
        }
        break;
      case 'nearestAirport':
        const airportPositions = [5, 15, 25, 35];
        let nearest = airportPositions.find(pos => pos > player.position);
        if (!nearest) nearest = airportPositions[0]; // wrap around
        this.movePlayerTo(player, nearest);
        break;
    }
  }

  movePlayerTo(player, destination) {
    const oldPos = player.position;
    // Check if passing GO
    if (destination < oldPos && destination !== 10) { // not going to jail
      player.receive(200);
      player.timesPassedGo++;
      this.ui.addLog(`${this.ui.formatPlayerName(player)} passed through GO and received $200 💰`, player.color);
    }
    player.position = destination;
    this.board.updateTokens(this.playerManager.players);
  }

  handleCornerLanding(player, tile) {
    if (tile.id === 30) {
      // Go to Jail
      player.goToJail();
      this.board.updateTokens(this.playerManager.players);
      this.ui.addLog(`${this.ui.formatPlayerName(player)} got sent to Jail! 🚔`, player.color);
    } else if (tile.id === 0) {
      // GO - bonus already handled during movement
      this.ui.addLog(`${this.ui.formatPlayerName(player)} landed on GO! 🏁`, player.color);
    } else if (tile.id === 20) {
      this.ui.addLog(`${this.ui.formatPlayerName(player)} is on Vacation! 🏖️`, player.color);
    }
    // Just Visiting (10) - nothing happens
  }

  // === JAIL LOGIC ===
  handleJailTurn(player) {
    player.jailTurns++;

    if (player.isBot) {
      this.ai.decideJail(player, this);
      return;
    }

    this.ui.showJailModal(
      player,
      player.canAfford(50),
      player.hasJailCard,
      () => this.jailRollDoubles(player),
      () => this.jailPayFine(player),
      () => this.jailUseCard(player)
    );
  }

  async jailRollDoubles(player) {
    const { die1, die2 } = this.rollDice();
    await this.animateDiceRoll(die1, die2);
    this.lastDiceRoll = { die1, die2 };

    if (die1 === die2) {
      player.leaveJail();
      this.ui.addLog(`${this.ui.formatPlayerName(player)} rolled doubles and escaped Jail! 🎉`, player.color);
      const total = die1 + die2;
      const oldPos = player.position;
      const newPos = (oldPos + total) % 40;
      await this.board.animateTokenMovement(player, oldPos, newPos);
      player.position = newPos;
      this.board.updateTokens(this.playerManager.players);
      await this.handleLanding(player, newPos);
      this.ui.updatePlayerPanel(this.playerManager.players, player.id);
      this.endTurn();
    } else {
      this.ui.addLog(
        `${this.ui.formatPlayerName(player)} failed to throw doubles to get out of jail (${die1}+${die2})`,
        player.color
      );
      if (player.jailTurns >= 3) {
        // Must pay after 3 turns
        player.pay(50);
        player.leaveJail();
        this.ui.addLog(`${this.ui.formatPlayerName(player)} paid $50 fine after 3 turns in jail`, player.color);
      }
      this.endTurn();
    }
  }

  jailPayFine(player) {
    player.pay(50);
    player.leaveJail();
    this.ui.addLog(`${this.ui.formatPlayerName(player)} paid $50 to get out of jail 💸`, player.color);
    this.ui.updatePlayerPanel(this.playerManager.players, player.id);
    // Player can now roll normally
    if (player.isBot) {
      setTimeout(() => this.botTurn(player), 800);
    } else {
      this.ui.showRollButton(true, player);
    }
  }

  jailUseCard(player) {
    player.hasJailCard = false;
    player.leaveJail();
    this.ui.addLog(`${this.ui.formatPlayerName(player)} used Get Out of Jail Free card 🃏`, player.color);
    if (player.isBot) {
      setTimeout(() => this.botTurn(player), 800);
    } else {
      this.ui.showRollButton(true, player);
    }
  }

  // === BUILDING ===
  onBuildHouses() {
    const player = this.playerManager.getCurrentPlayer();
    if (player.isBot) return;

    const buildable = player.properties
      .map(id => BOARD_TILES[id])
      .filter(tile => tile.type === 'property' && player.ownsAllInGroup(tile.group) && (tile.houses || 0) < 5);

    this.ui.showBuildModal(player, buildable, (tileId) => {
      this.buildHouse(player, tileId);
    });
  }

  buildHouse(player, tileId) {
    const tile = BOARD_TILES[tileId];
    if (!tile || tile.type !== 'property') return;

    const houses = tile.houses || 0;
    if (houses >= 5) return;
    if (!player.canAfford(tile.buildCost)) return;
    if (!player.ownsAllInGroup(tile.group)) return;

    // Even build rule (simplified): can't be more than 1 ahead of others in group
    const groupTiles = BOARD_TILES.filter(t => t.group === tile.group && t.type === 'property');
    const minHouses = Math.min(...groupTiles.map(t => t.houses || 0));
    if (houses > minHouses) return;

    player.pay(tile.buildCost);
    tile.houses = houses + 1;
    this.board.updateHouses(tileId, tile.houses);

    const buildType = tile.houses === 5 ? 'a Hotel 🏨' : `House ${tile.houses} 🏠`;
    this.ui.addLog(
      `${this.ui.formatPlayerName(player)} built ${buildType} on ${tile.name}`,
      player.color
    );
    this.ui.updatePlayerPanel(this.playerManager.players, player.id);
    this.ui.updateBottomHud(player);
  }

  // === BANKRUPTCY ===
  handleBankruptcy(player, creditor) {
    player.isBankrupt = true;
    this.ui.addLog(`💀 ${this.ui.formatPlayerName(player)} went BANKRUPT!`, player.color);

    // Transfer properties
    if (creditor) {
      player.properties.forEach(id => {
        creditor.addProperty(id);
        this.board.setTileOwner(id, creditor.color);
      });
      // Transfer any remaining money
      if (player.money > 0) creditor.receive(player.money);
    } else {
      // Properties return to bank
      player.properties.forEach(id => {
        this.board.clearTileOwner(id);
        const tile = BOARD_TILES[id];
        if (tile) tile.houses = 0;
      });
    }

    player.properties = [];
    player.money = 0;
    this.board.updateTokens(this.playerManager.players);
    this.ui.updatePlayerPanel(this.playerManager.players, this.playerManager.getCurrentPlayer().id);

    if (this.playerManager.isGameOver()) {
      this.endGame();
    }
  }

  // === TURN END ===
  endTurn() {
    if (!this.isRunning) return;

    const nextPlayer = this.playerManager.nextTurn();
    this.moveCount++;

    setTimeout(() => this.startTurn(), 600);
  }

  // === GAME END ===
  endGame() {
    this.isRunning = false;
    const winner = this.playerManager.getWinner();
    this.ui.addLog(`🏆 ${this.ui.formatPlayerName(winner)} wins the game!`, winner.color);

    setTimeout(() => {
      this.ui.showGameOver(winner, this.playerManager.players);
    }, 1500);
  }

  // === BOT TURN ===
  async botTurn(player) {
    if (!this.isRunning || player.isBankrupt) return;

    // AI might build first
    this.ai.decideBuild(player, this);

    // Then roll
    const die1 = Math.floor(Math.random() * 6) + 1;
    const die2 = Math.floor(Math.random() * 6) + 1;
    this.lastDiceRoll = { die1, die2 };

    if (this.isOnline) {
      window.network.sendAction('ROLL', { die1, die2 }, this.getState());
    }

    await this.rollAndMove(player, die1, die2);
  }

  // === HELPERS ===
  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

window.MonopolyGame = MonopolyGame;
