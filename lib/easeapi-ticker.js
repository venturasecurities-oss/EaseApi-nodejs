'use strict';

const WebSocket = require('ws');
const { lookupOptions } = require('./network');

/**
 * EaseAPI WebSocket client for subscribing to real-time market data and order status.
 */
class EaseApiTicker {
  // Base WebSocket URL
  static BASE_WS_URL = 'wss://easeapi-ws.venturasecurities.com';

  // WebSocket endpoint paths
  static MARKET_DATA_PATH = '/v1/easeapi_mktdata';
  static ORDER_STATUS_PATH = '/v1/easeapi_ob';

  // Constants for supported exchanges
  static EXCHANGE_NSE = 'nse';
  static EXCHANGE_BSE = 'bse';
  static EXCHANGE_FNO = 'fno'; // NSE Futures & Options
  static EXCHANGE_BFO = 'bfo'; // BSE Futures & Options

  /**
   * Initialize the EaseApiTicker.
   *
   * @param {Object|String} params - Object with {app_key, client_id, auth_token, enable_ipv6} or app_key string
   * @param {String} [clientId] - Client ID if params is string
   * @param {String} [authToken] - Authorization token if params is string
   * @param {Boolean} [enableIpv6] - Allow IPv6 connections (default false: IPv4 only)
   */
  constructor(params, clientId, authToken, enableIpv6) {
    if (typeof params === 'object' && params !== null) {
      this.app_key = params.app_key;
      this.client_id = params.client_id;
      this.auth_token = params.auth_token || params.authorization;
      this.enable_ipv6 = params.enable_ipv6 === true;
    } else {
      this.app_key = params;
      this.client_id = clientId;
      this.auth_token = authToken;
      this.enable_ipv6 = enableIpv6 === true;
    }

    this.ws = null;

    // Build URL query string with URL encoding
    const queryParams = new URLSearchParams({
      app_key: this.app_key || '',
      client_id: this.client_id || '',
      authorization: this.auth_token || ''
    }).toString();

    // URLs for endpoints
    this.market_data_url = `${EaseApiTicker.BASE_WS_URL}${EaseApiTicker.MARKET_DATA_PATH}?${queryParams}`;
    this.order_status_url = `${EaseApiTicker.BASE_WS_URL}${EaseApiTicker.ORDER_STATUS_PATH}?${queryParams}`;

    // Default to market data URL
    this.ws_url = this.market_data_url;

    // Connection state
    this.connected = false;
    this.connecting = false;

    // Reconnection settings
    this.auto_reconnect = true;
    this.reconnect_attempts = 0;
    this.max_reconnect_attempts = 5;
    this.reconnect_interval = 1000; // 1 second
    this.reconnect_timer = null;

    // Subscriptions: map of exchange -> Set of tokens
    this.subscriptions = {};

    // Event callbacks
    this.on_ticks = null;
    this.on_connect = null;
    this.on_close = null;
    this.on_error = null;
    this.on_reconnect = null;
    this.on_noreconnect = null;
  }

  /**
   * Configure auto-reconnect behavior.
   *
   * @param {Boolean} enable - Enable or disable auto-reconnect
   * @param {Number} [maxAttempts=5] - Maximum reconnect attempts
   * @param {Number} [intervalMs=1000] - Interval between attempts in ms
   */
  setEnableAutoReconnect(enable, maxAttempts = 5, intervalMs = 1000) {
    this.auto_reconnect = Boolean(enable);
    this.max_reconnect_attempts = maxAttempts;
    this.reconnect_interval = intervalMs;
  }

  /**
   * Establish connection to the WebSocket server.
   *
   * @param {Boolean} [useOrderStatus=false] - If true, connect to order status endpoint, else market data endpoint.
   */
  connect(useOrderStatus = false) {
    if (this.connecting || this.connected) {
      return;
    }

    this.ws_url = useOrderStatus ? this.order_status_url : this.market_data_url;
    this.connecting = true;

    try {
      this.ws = new WebSocket(this.ws_url, lookupOptions(this.enable_ipv6));

      this.ws.on('open', () => this._onOpen());
      this.ws.on('message', (data) => this._onMessage(data));
      this.ws.on('error', (error) => this._onError(error));
      this.ws.on('close', (code, reason) => this._onClose(code, reason));
    } catch (err) {
      this.connecting = false;
      if (this.on_error) {
        this.on_error(this, null, err);
      }
    }
  }

  /** WebSocket open handler */
  _onOpen() {
    this.connecting = false;
    this.connected = true;
    this.reconnect_attempts = 0;

    // Resubscribe to previously subscribed instruments
    this._resubscribe();

    if (this.on_connect) {
      this.on_connect(this, {});
    }
  }

  /** WebSocket message handler */
  _onMessage(message) {
    try {
      const data = JSON.parse(message.toString());
      if (this.on_ticks) {
        this.on_ticks(this, data);
      }
    } catch (err) {
      // Non-JSON message handler if needed
    }
  }

  /** WebSocket error handler */
  _onError(error) {
    this.connecting = false;

    if (this.on_error) {
      this.on_error(this, null, error);
    }
  }

  /** WebSocket close handler */
  _onClose(code, reason) {
    this.connecting = false;
    this.connected = false;

    if (this.on_close) {
      this.on_close(this, code, reason ? reason.toString() : '');
    }

    if (this.auto_reconnect) {
      this._handleReconnect();
    }
  }

  /** Handle reconnection logic */
  _handleReconnect() {
    if (!this.auto_reconnect) {
      return;
    }

    if (this.reconnect_attempts >= this.max_reconnect_attempts) {
      if (this.on_noreconnect) {
        this.on_noreconnect(this);
      }
      return;
    }

    this.reconnect_attempts += 1;

    if (this.on_reconnect) {
      this.on_reconnect(this, this.reconnect_attempts);
    }

    if (this.reconnect_timer) {
      clearTimeout(this.reconnect_timer);
    }

    this.reconnect_timer = setTimeout(() => {
      this._reconnect();
    }, this.reconnect_interval);
  }

  /** Reconnect to the same endpoint */
  _reconnect() {
    const useOrderStatus = (this.ws_url === this.order_status_url);
    this.connect(useOrderStatus);
  }

  /** Resubscribe active subscriptions */
  _resubscribe() {
    if (Object.keys(this.subscriptions).length === 0) {
      return;
    }

    for (const [exchange, tokensSet] of Object.entries(this.subscriptions)) {
      if (tokensSet && tokensSet.size > 0) {
        this.subscribe(Array.from(tokensSet), exchange, true);
      }
    }
  }

  /** Generate action key for LTP */
  _getActionKey(exchange) {
    const validExchanges = [
      EaseApiTicker.EXCHANGE_NSE,
      EaseApiTicker.EXCHANGE_BSE,
      EaseApiTicker.EXCHANGE_FNO,
      EaseApiTicker.EXCHANGE_BFO
    ];
    if (!validExchanges.includes(exchange)) {
      exchange = EaseApiTicker.EXCHANGE_NSE;
    }
    return `${exchange}:ltp`;
  }

  /**
   * Subscribe to LTP market data for specified tokens.
   *
   * @param {String|Array} tokens - Token ID or array of token IDs
   * @param {String} [exchange="nse"] - Exchange name
   * @param {Boolean} [skipAdd=false] - Skip adding to internal subscriptions list
   * @returns {Boolean}
   */
  subscribe(tokens, exchange = 'nse', skipAdd = false) {
    if (!this.connected) {
      return false;
    }

    const validExchanges = [
      EaseApiTicker.EXCHANGE_NSE,
      EaseApiTicker.EXCHANGE_BSE,
      EaseApiTicker.EXCHANGE_FNO,
      EaseApiTicker.EXCHANGE_BFO
    ];
    if (!validExchanges.includes(exchange)) {
      exchange = EaseApiTicker.EXCHANGE_NSE;
    }

    const tokenList = Array.isArray(tokens) ? tokens.map(String) : [String(tokens)];
    const actionKey = this._getActionKey(exchange);

    if (!skipAdd) {
      if (!this.subscriptions[exchange]) {
        this.subscriptions[exchange] = new Set();
      }
      tokenList.forEach((token) => this.subscriptions[exchange].add(token));
    }

    const subscribeMsg = {
      actions: [actionKey],
      token: tokenList,
      mode: 'sub'
    };

    return this.send(subscribeMsg);
  }

  /**
   * Unsubscribe from LTP market data for specified tokens.
   *
   * @param {String|Array} tokens - Token ID or array of token IDs
   * @param {String} [exchange="nse"] - Exchange name
   * @returns {Boolean}
   */
  unsubscribe(tokens, exchange = 'nse') {
    if (!this.connected) {
      return false;
    }

    const validExchanges = [
      EaseApiTicker.EXCHANGE_NSE,
      EaseApiTicker.EXCHANGE_BSE,
      EaseApiTicker.EXCHANGE_FNO,
      EaseApiTicker.EXCHANGE_BFO
    ];
    if (!validExchanges.includes(exchange)) {
      exchange = EaseApiTicker.EXCHANGE_NSE;
    }

    const tokenList = Array.isArray(tokens) ? tokens.map(String) : [String(tokens)];
    const actionKey = this._getActionKey(exchange);

    if (this.subscriptions[exchange]) {
      tokenList.forEach((token) => this.subscriptions[exchange].delete(token));
      if (this.subscriptions[exchange].size === 0) {
        delete this.subscriptions[exchange];
      }
    }

    const unsubscribeMsg = {
      actions: [actionKey],
      token: tokenList,
      mode: 'unsub'
    };

    return this.send(unsubscribeMsg);
  }

  /**
   * Send data over WebSocket connection.
   *
   * @param {Object|String} data
   * @returns {Boolean}
   */
  send(data) {
    if (!this.connected || !this.ws) {
      return false;
    }

    try {
      const payload = typeof data === 'object' ? JSON.stringify(data) : data;
      this.ws.send(payload);
      return true;
    } catch (err) {
      return false;
    }
  }

  /** Close the WebSocket connection */
  close() {
    if (this.reconnect_timer) {
      clearTimeout(this.reconnect_timer);
      this.reconnect_timer = null;
    }

    if (this.ws) {
      this.ws.close();
    }

    this.connected = false;
    this.connecting = false;
  }

  /** Check if WebSocket is connected */
  isConnected() {
    return this.connected;
  }
}

module.exports = EaseApiTicker;
