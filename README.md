# Monopoly Online — Premium Board Game

A web-based multiplayer Monopoly board game with rich aesthetics, real-time WebSockets, AI bots, mobile-responsive layout, and lobby waiting rooms.

## Tech Stack
* **Frontend**: HTML5, Vanilla JS (ES6), Vanilla CSS
* **Backend**: Node.js, WebSocket Server (`ws`)

## Running Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the server:
   ```bash
   npm start
   ```
3. Open `http://localhost:3000` in your web browser.

## Cloud Deployment (Render)
This project is configured for one-click hosting on Render:
1. Push this repository to your GitHub account.
2. Log in to [Render.com](https://render.com) and create a new **Web Service**.
3. Select this repository and use the default settings:
   * **Runtime**: `Node`
   * **Build Command**: `npm install`
   * **Start Command**: `node server.js`
4. Click **Create Web Service**.
