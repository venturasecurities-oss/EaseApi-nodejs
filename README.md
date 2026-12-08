# 🚀 EaseAPI Node.js SDK

[![npm version](https://badge.fury.io/js/easeapi.svg)](https://badge.fury.io/js/easeapi)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> The official Node.js client for communicating with [EaseAPI](https://easeapi.venturasecurities.com) - Your gateway to complete investment and trading solutions.

## ✨ Features

- 🔐 Secure authentication flow
- 📊 Real-time order execution
- 💼 Portfolio management
- 📈 Market data access
- ⚡ WebSocket client for real-time market data & order status updates
- 🔄 Order modification and cancellation
- 📱 User profile management

## 📦 Installation

```bash
npm install ventura-easeapi
# or
yarn add ventura-easeapi
```

## 🚀 Quick Start

1. **Register for API Keys**
   - Visit [EaseAPI Portal](https://easeapi.venturasecurities.com/portal)
   - Create an account and obtain your `app_key` and `secret_key`

2. **Initialize the SDK**

```javascript
const { EaseApiGateway } = require("ventura-easeapi");

const easeapi = new EaseApiGateway({
  app_key: "YOUR_APP_KEY",
});
```

## 🌐 IPv4 / IPv6 Connections

Connections are **IPv4 only by default**, so the SDK behaves the same on
dual-stack and IPv4-only machines. To let the operating system pick IPv4 or
IPv6 (dual stack), pass `enable_ipv6: true`:

```javascript
// HTTP APIs (default: IPv4 only)
const easeapi = new EaseApiGateway({
  app_key: "YOUR_APP_KEY",
  enable_ipv6: true,
});

// WebSocket / ticker (default: IPv4 only)
const { EaseApiTicker } = require("ventura-easeapi");

const ticker = new EaseApiTicker({
  app_key: APP_KEY,
  client_id: CLIENT_ID,
  auth_token: AUTH_TOKEN,
  enable_ipv6: true,
});
```

You only need this if your machine or network reaches the API over IPv6 (for
example an IPv6-only/NAT64 network, or DNS that returns only AAAA records).

## 🔑 Authentication Flow

```javascript
// Step 1: Generate SSO URL
const sso_url = easeapi.getSsoUrl("STATE_VARIABLE");

// Step 2: Generate auth token
await easeapi.generate_auth_token("YOUR_REQUEST_TOKEN", "YOUR_SECRET_KEY");

// Step 3: Set credentials
easeapi.setClientId("YOUR_CLIENT_ID");
easeapi.setAuthToken("GENERATED_AUTH_TOKEN");
easeapi.setRefreshToken("GENERATED_REFRESH_TOKEN");
```

## ⚡ WebSocket Ticker Usage

Subscribe to real-time market data ticks and order status updates via `EaseApiTicker`.

```javascript
const { EaseApiTicker } = require("ventura-easeapi");

const ticker = new EaseApiTicker("YOUR_APP_KEY", "YOUR_CLIENT_ID", "YOUR_AUTH_TOKEN");

// Callback event handlers
ticker.on_connect = (client, data) => {
  console.log("WebSocket connected!");
  // Subscribe to NSE instruments
  ticker.subscribe(["2885", "15"], EaseApiTicker.EXCHANGE_NSE);
};

ticker.on_ticks = (client, ticks) => {
  console.log("Tick data:", ticks);
};

ticker.on_error = (client, code, error) => {
  console.error("Error:", error);
};

ticker.on_close = (client, code, reason) => {
  console.log(`Closed (${code}): ${reason}`);
};

// Connect to Market Data endpoint
ticker.connect();

// To connect to Order Status endpoint instead:
// ticker.connect(true);
```

## 💡 Usage Examples

### 👤 Get User Profile
```javascript
const profile = await easeapi.get_user_profile();
console.log(profile);
```

### 📈 Place Delivery Order
```javascript
const orderResponse = await easeapi.place_delivery_order({
  instrument_id: 2885,
  exchange: "NSE",
  segment: "E",
  transaction_type: "B",
  order_type: "MKT",
  quantity: 1,
  price: 1224.0,
  product: "C",
  validity: "DAY"
});
```

## 📚 Documentation

For detailed API documentation and more examples:
- [EaseAPI Documentation](https://easeapi.venturasecurities.com/docs)
- [Sample Code](run_apis.js)
- [WebSocket Sample Code](run_websocket.js)

## 🧪 Running Examples

```bash
npm install
npm run start
node run_websocket.js
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

⭐️ If you find this SDK helpful, please consider giving it a star on GitHub!

_Built with ❤️ by Engineering at [Ventura Securities Ltd.](https://www.ventura1.com)_
