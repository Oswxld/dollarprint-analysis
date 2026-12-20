import type { VolatilityMarket } from '../types';
export interface MarketEntryAnalysis {
  marketId: string;
  marketName: string;
  currentTick: number;
  direction: 'up' | 'down';
  change: number;
  entryNumber: number; // Trigger digit to enter on
  entrySequence: number[]; // [entryNumber ➔ predictionNumber] sequence
  predictionNumber: number; // Highest probability digit touched NEXT after entry (GUARANTEED !== entryNumber)
  nextTouchProbability: number; // Statistical probability of landing on predictionNumber immediately after entryNumber
  secondaryPrediction: number; // Backup prediction digit (also !== entryNumber && !== predictionNumber)
  confidenceLevel: number;
  dCirclesFrequency: number; // e.g. 50%
  dCirclesOccurrences: number; // e.g. 5 of 10
  overPrediction: { barrier: number; probability: number; multiplier: string };
  evenOddPrediction: { call: 'EVEN' | 'ODD'; probability: number };
  entryTimingWindow: string; // e.g. "Immediate Next Tick (1-2 Ticks)"
  signalCode: string;
  status: 'READY' | 'TRIGGERED' | 'WAITING';
}

export type SwitchStrategy = 'BEST_DCIRCLES' | 'OVER_1' | 'OVER_2' | 'OVER_4' | 'PARITY_BIAS' | 'SEQUENTIAL';
export interface ComputedMarket extends VolatilityMarket {
  digits: number[]; total: number; over1Count: number; over1Pct: number;
  over2Count: number; over2Pct: number; over4Count: number; over4Pct: number;
  parityBias: number; hottestDigit: number; hottestCount: number; hottestPct: number;
  coldestDigit: number; strategyScore: number; strategyDescription: string;
}
export interface CircleStat {
  digit: number; count: number; rawPct: number; percentage: number;
  isHot: boolean; isCold: boolean; isGaining: boolean; isUnstable: boolean;
}
