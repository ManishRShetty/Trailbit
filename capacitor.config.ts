import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.trailbit.game',
  appName: 'Trailbit',
  webDir: 'out',
  server: {
    androidScheme: 'https',
  },
};

export default config;
