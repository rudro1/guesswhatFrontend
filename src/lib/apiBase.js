/** Single source for API origin (axios, EventSource refresh, etc.). */
export const getApiBaseUrl = () =>
  import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
