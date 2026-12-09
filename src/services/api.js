import axios from 'axios';

export const HOSTED_BACKEND_URL = 'https://billing-backend-xhih.onrender.com/api';

const envUrl = import.meta.env.VITE_API_URL;
const baseURL =
  envUrl && envUrl !== '/api'
    ? envUrl
    : import.meta.env.PROD
      ? HOSTED_BACKEND_URL
      : envUrl || '/api';

const api = axios.create({
  baseURL,
  timeout: 25000,
});

export default api;
