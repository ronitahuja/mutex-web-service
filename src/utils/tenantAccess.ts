import { useAuthStore } from '../store/authStore';

export const TENANT_INACTIVE_CODE = 'TENANT_INACTIVE';
export const TENANT_INACTIVE_WS_CLOSE_CODE = 4008;
export const TENANT_INACTIVE_MESSAGE =
  'This organization has been deactivated. Please contact the administrator.';

const MESSAGE_KEY = 'mutex:tenant-inactive-message';
let redirecting = false;

export function forceTenantLogout(message?: string): void {
  useAuthStore.getState().logout();

  try {
    window.sessionStorage.setItem(
      MESSAGE_KEY,
      message?.trim() || TENANT_INACTIVE_MESSAGE,
    );
  } catch {
    // The default copy remains available when browser storage is restricted.
  }

  if (
    redirecting
    || window.location.pathname === '/access-unavailable'
  ) {
    return;
  }

  redirecting = true;
  window.location.replace('/access-unavailable');
}

export function getTenantInactiveMessage(): string {
  try {
    return window.sessionStorage.getItem(MESSAGE_KEY)
      || TENANT_INACTIVE_MESSAGE;
  } catch {
    return TENANT_INACTIVE_MESSAGE;
  }
}
