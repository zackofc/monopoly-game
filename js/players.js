// players.js — Player management

const PLAYER_CONFIGS = [
  { color: '#F44336', lightColor: '#EF9A9A', name: 'Player 1', emoji: '😎', tokenColor: '#F44336' },
  { color: '#2196F3', lightColor: '#90CAF9', name: 'Player 2', emoji: '🤩', tokenColor: '#2196F3' },
  { color: '#4CAF50', lightColor: '#A5D6A7', name: 'Player 3', emoji: '😈', tokenColor: '#4CAF50' },
  { color: '#9C27B0', lightColor: '#CE93D8', name: 'Player 4', emoji: '🤠', tokenColor: '#9C27B0' },
  { color: '#00BCD4', lightColor: '#80DEEA', name: 'Player 5', emoji: '👽', tokenColor: '#00BCD4' },
  { color: '#FF9800', lightColor: '#FFCC80', name: 'Player 6', emoji: '🦊', tokenColor: '#FF9800' },
  { color: '#009688', lightColor: '#80CBC4', name: 'Player 7', emoji: '👻', tokenColor: '#009688' },
  { color: '#E91E63', lightColor: '#F48FB1', name: 'Player 8', emoji: '🦄', tokenColor: '#E91E63' },
];

class Player {
  constructor(index, name, isBot = false) {
    const config = PLAYER_CONFIGS[index];
    this.id = index;
    this.name = name || config.name;
    this.emoji = config.emoji;
    this.color = config.color;
    this.lightColor = config.lightColor;
    this.tokenColor = config.tokenColor;
    this.isBot = isBot;

    // Game state
    this.money = 1500;
    this.position = 0;
    this.properties = [];        // Array of tile IDs
    this.inJail = false;
    this.jailTurns = 0;
    this.hasJailCard = false;    // Get out of jail free
    this.isBankrupt = false;
    this.doublesCount = 0;

    // Stats
    this.totalRentPaid = 0;
    this.totalRentCollected = 0;
    this.timesPassedGo = 0;
    this.propertiesOwned = 0;
  }

  canAfford(amount) {
    return this.money >= amount;
  }

  pay(amount) {
    this.money -= amount;
    if (this.money < 0) {
      return false; // Bankrupt signal
    }
    return true;
  }

  receive(amount) {
    this.money += amount;
  }

  addProperty(tileId) {
    this.properties.push(tileId);
    this.propertiesOwned = this.properties.length;
  }

  removeProperty(tileId) {
    this.properties = this.properties.filter(id => id !== tileId);
    this.propertiesOwned = this.properties.length;
  }

  ownsAllInGroup(group) {
    const groupTiles = BOARD_TILES.filter(t => t.group === group);
    return groupTiles.every(t => this.properties.includes(t.id));
  }

  getAirportCount() {
    return this.properties.filter(id => BOARD_TILES[id].type === 'airport').length;
  }

  getUtilityCount() {
    return this.properties.filter(id => BOARD_TILES[id].type === 'utility').length;
  }

  getHouseCount() {
    let houses = 0;
    let hotels = 0;
    this.properties.forEach(id => {
      const tile = BOARD_TILES[id];
      if (tile.type === 'property' && tile.houses) {
        if (tile.houses === 5) hotels++;
        else houses += tile.houses;
      }
    });
    return { houses, hotels };
  }

  getTotalWorth() {
    let worth = this.money;
    this.properties.forEach(id => {
      const tile = BOARD_TILES[id];
      worth += tile.price || 0;
      if (tile.houses) {
        worth += tile.houses * (tile.buildCost || 0);
      }
    });
    return worth;
  }

  goToJail() {
    this.position = 10;
    this.inJail = true;
    this.jailTurns = 0;
    this.doublesCount = 0;
  }

  leaveJail() {
    this.inJail = false;
    this.jailTurns = 0;
  }
}

class PlayerManager {
  constructor() {
    this.players = [];
    this.currentPlayerIndex = 0;
  }

  addPlayer(name, isBot = false) {
    const index = this.players.length;
    if (index >= 8) return null;
    const player = new Player(index, name, isBot);
    this.players.push(player);
    return player;
  }

  getCurrentPlayer() {
    return this.players[this.currentPlayerIndex];
  }

  nextTurn() {
    let attempts = 0;
    do {
      this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
      attempts++;
    } while (this.players[this.currentPlayerIndex].isBankrupt && attempts < this.players.length);
    
    return this.getCurrentPlayer();
  }

  getActivePlayers() {
    return this.players.filter(p => !p.isBankrupt);
  }

  getPlayerById(id) {
    return this.players[id];
  }

  isGameOver() {
    return this.getActivePlayers().length <= 1;
  }

  getWinner() {
    const active = this.getActivePlayers();
    if (active.length === 1) return active[0];
    // If forced end, richest player wins
    return active.reduce((a, b) => a.getTotalWorth() > b.getTotalWorth() ? a : b);
  }

  getPropertyOwner(tileId) {
    for (const player of this.players) {
      if (player.properties.includes(tileId)) {
        return player;
      }
    }
    return null;
  }
}

window.Player = Player;
window.PlayerManager = PlayerManager;
window.PLAYER_CONFIGS = PLAYER_CONFIGS;
