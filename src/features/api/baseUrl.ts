import { Capacitor } from '@capacitor/core';

export const baseUrl = Capacitor.isNativePlatform()
  ? 'http://10.0.2.2:3000'
  : import.meta.env.VITE_API_URL;

export const CLEAN_URL = baseUrl.replace(/^https?:\/\//, '');
