
export const baseUrl = import.meta.env.VITE_API_URL;

export const frontendUrl = (
  import.meta.env.VITE_FRONTEND_URL || 'https://www.kasoa.pl'
).replace(/\/+$/, '');

export const CLEAN_URL = baseUrl.replace(/^https?:\/\//, '');
