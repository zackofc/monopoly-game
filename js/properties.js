// properties.js — All 40 board tile definitions
// Color groups use world cities theme similar to RichUp.io

const COLOR_GROUPS = {
  brown:     { name: 'South America', color: '#8B4513', lightColor: '#A0522D', count: 2 },
  lightblue: { name: 'Middle East',   color: '#4FC3F7', lightColor: '#81D4FA', count: 3 },
  pink:      { name: 'East Asia',     color: '#E91E90', lightColor: '#F06292', count: 3 },
  orange:    { name: 'North America', color: '#FF9800', lightColor: '#FFB74D', count: 3 },
  red:       { name: 'Europe West',   color: '#F44336', lightColor: '#E57373', count: 3 },
  yellow:    { name: 'Europe South',  color: '#FFEB3B', lightColor: '#FFF176', count: 3 },
  green:     { name: 'Europe Central',color: '#4CAF50', lightColor: '#81C784', count: 3 },
  darkblue:  { name: 'Oceania',       color: '#3F51B5', lightColor: '#7986CB', count: 2 },
};

// Rent multipliers for houses: [base, 1house, 2house, 3house, 4house, hotel]
const BOARD_TILES = [
  // Bottom row (index 0-10, right to left visually but stored left-to-right in path order)
  { id: 0,  type: 'corner',    name: 'GO',              icon: '🏁', description: 'Collect $200 as you pass' },
  { id: 1,  type: 'property',  name: 'Salvador',        group: 'brown',     price: 60,  rent: [2, 10, 30, 90, 160, 250],   buildCost: 50, flag: '🌴' },
  { id: 2,  type: 'treasure',  name: 'Treasure',        icon: '📦' },
  { id: 3,  type: 'property',  name: 'Rio',             group: 'brown',     price: 60,  rent: [4, 20, 60, 180, 320, 450],  buildCost: 50, flag: '🌴' },
  { id: 4,  type: 'tax',       name: 'Income Tax',      amount: 200, icon: '💰', description: 'Pay 10% or $200' },
  { id: 5,  type: 'airport',   name: 'TLV Airport',     price: 200, flag: '✡️', icon: '✈️' },
  { id: 6,  type: 'property',  name: 'Tel Aviv',        group: 'lightblue', price: 100, rent: [6, 30, 90, 270, 400, 550],  buildCost: 50, flag: '✡️' },
  { id: 7,  type: 'surprise',  name: 'Surprise',        icon: '❓' },
  { id: 8,  type: 'property',  name: 'Haifa',           group: 'lightblue', price: 100, rent: [6, 30, 90, 270, 400, 550],  buildCost: 50, flag: '✡️' },
  { id: 9,  type: 'property',  name: 'Jerusalem',       group: 'lightblue', price: 120, rent: [8, 40, 100, 300, 450, 600], buildCost: 50, flag: '✡️' },
  { id: 10, type: 'corner',    name: 'Just Visiting',   icon: '🔒', description: 'Jail / Just Visiting' },

  // Left column (index 11-19, bottom to top)
  { id: 11, type: 'property',  name: 'Venice',          group: 'pink',      price: 140, rent: [10, 50, 150, 450, 625, 750],  buildCost: 100, flag: '🏛️' },
  { id: 12, type: 'utility',   name: 'Electric Company',price: 150, icon: '⚡' },
  { id: 13, type: 'property',  name: 'Milan',           group: 'pink',      price: 140, rent: [10, 50, 150, 450, 625, 750],  buildCost: 100, flag: '🏛️' },
  { id: 14, type: 'property',  name: 'Rome',            group: 'pink',      price: 160, rent: [12, 60, 180, 500, 700, 900],  buildCost: 100, flag: '🏛️' },
  { id: 15, type: 'airport',   name: 'MLC Airport',     price: 200, flag: '🏛️', icon: '✈️' },
  { id: 16, type: 'property',  name: 'Frankfurt',       group: 'orange',    price: 180, rent: [14, 70, 200, 550, 750, 950],  buildCost: 100, flag: '🏰' },
  { id: 17, type: 'treasure',  name: 'Treasure',        icon: '📦' },
  { id: 18, type: 'property',  name: 'Munich',          group: 'orange',    price: 180, rent: [14, 70, 200, 550, 750, 950],  buildCost: 100, flag: '🏰' },
  { id: 19, type: 'property',  name: 'Berlin',          group: 'orange',    price: 200, rent: [16, 80, 220, 600, 800, 1000], buildCost: 100, flag: '🏰' },

  // Top row (index 20-30, left to right)
  { id: 20, type: 'corner',    name: 'Vacation',        icon: '🏖️', description: 'Free Parking' },
  { id: 21, type: 'property',  name: 'London',          group: 'red',       price: 220, rent: [18, 90, 250, 700, 875, 1050], buildCost: 150, flag: '💂' },
  { id: 22, type: 'surprise',  name: 'Surprise',        icon: '❓' },
  { id: 23, type: 'property',  name: 'Manchester',      group: 'red',       price: 220, rent: [18, 90, 250, 700, 875, 1050], buildCost: 150, flag: '💂' },
  { id: 24, type: 'property',  name: 'Liverpool',       group: 'red',       price: 240, rent: [20, 100, 300, 750, 925, 1100],buildCost: 150, flag: '💂' },
  { id: 25, type: 'airport',   name: 'CDG Airport',     price: 200, flag: '🗼', icon: '✈️' },
  { id: 26, type: 'property',  name: 'Toulouse',        group: 'yellow',    price: 260, rent: [22, 110, 330, 800, 975, 1150],buildCost: 150, flag: '🗼' },
  { id: 27, type: 'property',  name: 'Lyon',            group: 'yellow',    price: 260, rent: [22, 110, 330, 800, 975, 1150],buildCost: 150, flag: '🗼' },
  { id: 28, type: 'utility',   name: 'Water Company',   price: 150, icon: '💧' },
  { id: 29, type: 'property',  name: 'Paris',           group: 'yellow',    price: 280, rent: [24, 120, 360, 850, 1025, 1200],buildCost: 150, flag: '🗼' },

  // Right column (index 30-39, top to bottom)
  { id: 30, type: 'corner',    name: 'Go to Jail',      icon: '🚔', description: 'Go directly to Jail' },
  { id: 31, type: 'property',  name: 'Shanghai',        group: 'green',     price: 300, rent: [26, 130, 390, 900, 1100, 1275],buildCost: 200, flag: '🏯' },
  { id: 32, type: 'property',  name: 'Beijing',         group: 'green',     price: 300, rent: [26, 130, 390, 900, 1100, 1275],buildCost: 200, flag: '🏯' },
  { id: 33, type: 'surprise',  name: 'Surprise',        icon: '❓' },
  { id: 34, type: 'property',  name: 'Shenzhen',        group: 'green',     price: 320, rent: [28, 150, 450, 1000, 1200, 1400],buildCost: 200, flag: '🏯' },
  { id: 35, type: 'airport',   name: 'JFK Airport',     price: 200, flag: '🗽', icon: '✈️' },
  { id: 36, type: 'property',  name: 'San Francisco',   group: 'darkblue',  price: 350, rent: [35, 175, 500, 1100, 1300, 1500],buildCost: 200, flag: '🗽' },
  { id: 37, type: 'tax',       name: 'Luxury Tax',      amount: 75, icon: '💎', description: 'Pay $75' },
  { id: 38, type: 'treasure',  name: 'Treasure',        icon: '📦' },
  { id: 39, type: 'property',  name: 'New York',        group: 'darkblue',  price: 400, rent: [50, 200, 600, 1400, 1700, 2000],buildCost: 200, flag: '🗽' },
];

// Export for use
window.COLOR_GROUPS = COLOR_GROUPS;
window.BOARD_TILES = BOARD_TILES;
