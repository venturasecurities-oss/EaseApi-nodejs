const { EaseApiTicker } = require('./lib');

const appKey = 'YOUR_APP_KEY';
const clientId = 'YOUR_CLIENT_ID';
const authToken = 'YOUR_AUTH_TOKEN';

// Initialize Ticker
const ticker = new EaseApiTicker(appKey, clientId, authToken);

// Define event handlers
ticker.on_connect = (client, data) => {
  console.log('Connected to WebSocket server');
  
  // Subscribe to market data for NSE tokens
  ticker.subscribe(['2885', '15'], EaseApiTicker.EXCHANGE_NSE);
  
  // Subscribe to market data for BSE token
  ticker.subscribe('500570', EaseApiTicker.EXCHANGE_BSE);
};

ticker.on_ticks = (client, ticks) => {
  console.log('Received tick data:', JSON.stringify(ticks, null, 2));
};

ticker.on_error = (client, code, error) => {
  console.error('WebSocket Error:', error);
};

ticker.on_close = (client, code, reason) => {
  console.log(`WebSocket Connection Closed (${code}): ${reason}`);
};

ticker.on_reconnect = (client, attempt) => {
  console.log(`Reconnecting (Attempt ${attempt})...`);
};

ticker.on_noreconnect = (client) => {
  console.error('Max reconnection attempts reached.');
};

// Connect to Market Data WebSocket endpoint
ticker.connect();

// To connect to Order Status WebSocket endpoint instead:
// const orderTicker = new EaseApiTicker(appKey, clientId, authToken);
// orderTicker.on_ticks = (client, ticks) => console.log('Order Status Tick:', ticks);
// orderTicker.connect(true);
