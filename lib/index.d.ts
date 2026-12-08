export interface EaseApiTickerParams {
  app_key: string;
  client_id: string;
  auth_token?: string;
  authorization?: string;
  /** Allow IPv6 connections. Defaults to false (IPv4 only). */
  enable_ipv6?: boolean;
}

export class EaseApiTicker {
  static BASE_WS_URL: string;
  static MARKET_DATA_PATH: string;
  static ORDER_STATUS_PATH: string;
  static EXCHANGE_NSE: string;
  static EXCHANGE_BSE: string;
  static EXCHANGE_FNO: string;
  static EXCHANGE_BFO: string;

  constructor(params: EaseApiTickerParams | string, clientId?: string, authToken?: string, enableIpv6?: boolean);

  on_connect: ((client: EaseApiTicker, response: any) => void) | null;
  on_ticks: ((client: EaseApiTicker, ticks: any) => void) | null;
  on_close: ((client: EaseApiTicker, code: number, reason: string) => void) | null;
  on_error: ((client: EaseApiTicker, code: any, error: any) => void) | null;
  on_reconnect: ((client: EaseApiTicker, attempt: number) => void) | null;
  on_noreconnect: ((client: EaseApiTicker) => void) | null;

  setEnableAutoReconnect(enable: boolean, maxAttempts?: number, intervalMs?: number): void;
  connect(useOrderStatus?: boolean): void;
  subscribe(tokens: string | number | (string | number)[], exchange?: string, skipAdd?: boolean): boolean;
  unsubscribe(tokens: string | number | (string | number)[], exchange?: string): boolean;
  send(data: any): boolean;
  close(): void;
  isConnected(): boolean;
}

export class EaseApiGateway {
  constructor(params: { app_key: string; debug?: boolean; disable_ssl?: boolean; enable_ipv6?: boolean });
  setClientId(clientId: string): void;
  setAuthToken(authToken: string): void;
  setRefreshToken(refreshToken: string): void;
  getSsoUrl(stateVariable: string): string;
  generate_auth_token(requestToken: string, secretKey: string): Promise<any>;
  generate_auth_token_with_totp(params: any): Promise<any>;
  get_user_profile(): Promise<any>;
  place_delivery_order(orderParams: any): Promise<any>;
  modify_order(orderParams: any): Promise<any>;
  cancel_order(orderParams: any): Promise<any>;
}
