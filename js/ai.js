// ai.js — Simple AI bot logic

class AIBot {
  constructor() {
    this.thinkDelay = 800; // ms delay to simulate "thinking"
  }

  // Decide whether to buy a property
  decidePurchase(player, tile, game) {
    // Strategy: Buy if we can afford it and still have at least $200 reserve
    const reserve = 200;
    const shouldBuy = player.canAfford(tile.price) && (player.money - tile.price >= reserve);

    // Always buy if it completes a set
    let completesSet = false;
    if (tile.group) {
      const groupTiles = BOARD_TILES.filter(t => t.group === tile.group);
      const ownedInGroup = groupTiles.filter(t => player.properties.includes(t.id)).length;
      completesSet = (ownedInGroup === groupTiles.length - 1);
    }

    // Always buy airports (they're always good)
    const isAirport = tile.type === 'airport';

    if (shouldBuy || completesSet || (isAirport && player.canAfford(tile.price))) {
      game.purchaseProperty(player, tile);
    } else {
      game.ui.addLog(
        `${game.ui.formatPlayerName(player)} passed on ${tile.name}`,
        player.color
      );
    }
  }

  // Decide what to do in jail
  decideJail(player, game) {
    // Use card if available
    if (player.hasJailCard) {
      game.jailUseCard(player);
      return;
    }

    // Pay fine if rich enough (> $500) or if it's been 2 turns
    if ((player.money > 500 && player.jailTurns >= 2) || player.jailTurns >= 3) {
      if (player.canAfford(50)) {
        game.jailPayFine(player);
        return;
      }
    }

    // Otherwise try rolling doubles
    game.jailRollDoubles(player);
  }

  // Decide whether to build houses
  decideBuild(player, game) {
    // Find buildable properties
    const buildable = player.properties
      .map(id => BOARD_TILES[id])
      .filter(tile => {
        if (tile.type !== 'property') return false;
        if (!player.ownsAllInGroup(tile.group)) return false;
        if ((tile.houses || 0) >= 5) return false;
        if (!player.canAfford(tile.buildCost)) return false;

        // Even build check
        const groupTiles = BOARD_TILES.filter(t => t.group === tile.group && t.type === 'property');
        const minHouses = Math.min(...groupTiles.map(t => t.houses || 0));
        return (tile.houses || 0) <= minHouses;
      });

    // Build on properties if we have enough reserve ($300+)
    for (const tile of buildable) {
      if (player.money - tile.buildCost >= 300) {
        game.buildHouse(player, tile.id);
      }
    }
  }
}

window.AIBot = AIBot;
