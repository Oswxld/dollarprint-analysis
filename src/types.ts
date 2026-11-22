export type ThemeColor = 'black' | 'blue' | 'white' | 'green' | 'red' | 'yellow' | 'matte' | 'deriv';

export type ActivePage = 'front_login' | 'token_setup' | 'matches' | 'bulk_section' | 'other_markets';

export interface VolatilityMarket {
  id: string;
  name: string;
  code: string;
  category: '1s' | 'index';
  currentTick: number;
  change: number;
  direction: 'up' | 'down';
  predictionNumber: number;
  matchStrength: number;
  lastDigits: number[];
  evenPercentage: number;
  oddPercentage: number;
  overPercentage: number;
  underPercentage: number;
}

export interface ScanResult {
  bestPickVolatility: string;
  predictionNumber: number;
  confidenceLevel: number;
  tradeType: 'MATCHES' | 'DIFFERS';
  stakeMultiplier: string;
  analysisReasoning: string;
  botSignalCode: string;
  timeRemaining: number;
}

export interface UserConnection {
  loginId: string;
  apiToken: string;
  sixCode: string;
  isConnected: boolean;
  botSynced: boolean;
  accountBalance: number;
  rotSessionId?: string;
  rotSocketKey?: string;
  rotConnectedAt?: string;
}

export interface DigitStat {
  digit: number;
  count: number;
  percentage: number;
  isHot: boolean;
  isCold: boolean;
}
