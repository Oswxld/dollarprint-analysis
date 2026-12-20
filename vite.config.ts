import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const publicValue = (key: string) => process.env[key] || env[key] || '';
  // Only these intentionally public payment details are included in the browser bundle.
  const portalConfig = {
    providerName: publicValue('PROVIDER_NAME') || 'Mash Traders',
    contactNumber: publicValue('PROVIDER_CONTACT_NUMBER'),
    mpesaNumber: publicValue('MPESA_NUMBER'),
    airtelNumber: publicValue('AIRTEL_NUMBER'),
    binanceAddress: publicValue('BINANCE_USDT_TRC20_ADDRESS'),
  };
  return {
    plugins: [react(), tailwindcss()],
    define: { __PORTAL_PUBLIC_CONFIG__: JSON.stringify(portalConfig) },
    resolve: { alias: { '@': path.resolve(__dirname, '.') } },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
