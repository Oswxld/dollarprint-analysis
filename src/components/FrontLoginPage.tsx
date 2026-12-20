import React from 'react';
import { UserConnection, ThemeColor } from '../types';
import { DollarPrintPortal } from './DollarPrintPortal';

interface FrontLoginPageProps {
  theme: ThemeColor;
  connection: UserConnection;
  setConnection: React.Dispatch<React.SetStateAction<UserConnection>>;
  onLogin: () => void;
}

export const FrontLoginPage: React.FC<FrontLoginPageProps> = ({ onLogin }) => <DollarPrintPortal onAuthenticated={onLogin} />;
