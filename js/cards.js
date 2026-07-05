// cards.js — Treasure (Community Chest) and Surprise (Chance) card decks

const TREASURE_CARDS = [
  { id: 't1',  text: 'Bank error in your favor. Collect $200.',           action: 'collect', amount: 200 },
  { id: 't2',  text: 'Doctor\'s fees. Pay $50.',                          action: 'pay',     amount: 50 },
  { id: 't3',  text: 'Tax refund. Collect $100.',                         action: 'collect', amount: 100 },
  { id: 't4',  text: 'Holiday bonus! Collect $150.',                      action: 'collect', amount: 150 },
  { id: 't5',  text: 'Insurance premium. Pay $50.',                       action: 'pay',     amount: 50 },
  { id: 't6',  text: 'You host a party. Collect $50 from every player.',  action: 'collectFromAll', amount: 50 },
  { id: 't7',  text: 'Sale of stock. Collect $50.',                       action: 'collect', amount: 50 },
  { id: 't8',  text: 'School fees. Pay $100.',                            action: 'pay',     amount: 100 },
  { id: 't9',  text: 'Consultancy fee received. Collect $25.',            action: 'collect', amount: 25 },
  { id: 't10', text: 'Life insurance matures. Collect $100.',             action: 'collect', amount: 100 },
  { id: 't11', text: 'Hospital fees. Pay $100.',                          action: 'pay',     amount: 100 },
  { id: 't12', text: 'Inheritance. Collect $100.',                        action: 'collect', amount: 100 },
  { id: 't13', text: 'You won a crossword competition! Collect $100.',    action: 'collect', amount: 100 },
  { id: 't14', text: 'Go to Jail. Go directly to jail.',                  action: 'goToJail' },
  { id: 't15', text: 'Advance to GO. Collect $200.',                      action: 'moveTo',  destination: 0 },
  { id: 't16', text: 'Get out of Jail free card.',                        action: 'jailCard' },
];

const SURPRISE_CARDS = [
  { id: 's1',  text: 'Advance to GO. Collect $200.',                      action: 'moveTo',  destination: 0 },
  { id: 's2',  text: 'Go to Jail. Go directly to jail.',                  action: 'goToJail' },
  { id: 's3',  text: 'Advance to Paris. If you pass GO, collect $200.',   action: 'moveTo',  destination: 29 },
  { id: 's4',  text: 'Advance to London. If you pass GO, collect $200.',  action: 'moveTo',  destination: 21 },
  { id: 's5',  text: 'Advance to Venice. If you pass GO, collect $200.',  action: 'moveTo',  destination: 11 },
  { id: 's6',  text: 'Advance to Tel Aviv. If you pass GO, collect $200.',action: 'moveTo',  destination: 6 },
  { id: 's7',  text: 'Bank pays you dividend of $50.',                    action: 'collect', amount: 50 },
  { id: 's8',  text: 'You have a new investment. Receive $150.',          action: 'collect', amount: 150 },
  { id: 's9',  text: 'Speeding fine. Pay $15.',                           action: 'pay',     amount: 15 },
  { id: 's10', text: 'Pay poor tax of $15.',                              action: 'pay',     amount: 15 },
  { id: 's11', text: 'Building loan matures. Collect $150.',              action: 'collect', amount: 150 },
  { id: 's12', text: 'Go back 3 spaces.',                                 action: 'moveBack', spaces: 3 },
  { id: 's13', text: 'Make general repairs. Pay $25 per house, $100 per hotel.', action: 'repairs', houseCost: 25, hotelCost: 100 },
  { id: 's14', text: 'Pay each player $50.',                              action: 'payToAll', amount: 50 },
  { id: 's15', text: 'Get out of Jail free card.',                        action: 'jailCard' },
  { id: 's16', text: 'Advance to nearest Airport. Pay owner double.',     action: 'nearestAirport' },
];

class CardDeck {
  constructor(cards) {
    this.originalCards = [...cards];
    this.cards = [];
    this.jailCardsOut = { treasure: false, surprise: false };
    this.shuffle();
  }

  shuffle() {
    this.cards = [...this.originalCards];
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  draw() {
    if (this.cards.length === 0) {
      this.shuffle();
    }
    return this.cards.pop();
  }

  returnCard(card) {
    this.cards.unshift(card);
  }
}

window.TREASURE_CARDS = TREASURE_CARDS;
window.SURPRISE_CARDS = SURPRISE_CARDS;
window.CardDeck = CardDeck;
