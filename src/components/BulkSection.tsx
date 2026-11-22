import React from 'react';
import { EntrySection } from './EntrySection';
import { VolatilityMarket, ThemeColor, UserConnection } from '../types';

interface BulkSectionProps {
  theme: ThemeColor;
  markets: VolatilityMarket[];
  selectedMarket: VolatilityMarket;
  onSelectMarket: (market: VolatilityMarket) => void;
  connection?: UserConnection;
  setConnection?: React.Dispatch<React.SetStateAction<UserConnection>>;
  isFullPage?: boolean;
  onBackToMatches?: () => void;
  onGoToOtherMarkets?: () => void;
}

/**
 * Bulk Section replaced by Entry Section:
 * Quantitative market analyzer providing Entry Numbers and Prediction Numbers
 * derived from Deriv WebSockets and D-Circles frequency distribution.
 */
export const BulkSection: React.FC<BulkSectionProps> = (props) => {
  return <EntrySection {...props} />;
};

export default BulkSection;
