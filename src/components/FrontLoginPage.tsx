import React from 'react';
import { UserConnection, ThemeColor } from '../types';
import { DollarPrintPortal } from './DollarPrintPortal';

interface FrontLoginPageProps {
  theme: ThemeColor;
  connection: UserConnection;
  setConnection: React.Dispatch<React.SetStateAction<UserConnection>>;
  onLogin: () => void;
}

// The portal is a UI preview until the authentication phases are connected.
export const FrontLoginPage: React.FC<FrontLoginPageProps> = () => <DollarPrintPortal />;
