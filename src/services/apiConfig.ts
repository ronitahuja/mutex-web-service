import { API_BASE_URL } from './deploymentConfig';

export { API_BASE_URL };

export const WS_BASE_URL = API_BASE_URL.replace(/^http/i, 'ws');
