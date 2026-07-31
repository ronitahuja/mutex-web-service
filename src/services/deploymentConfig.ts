const DNS_NAME_PATTERN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function normalizeRootDomain(value: string | undefined): string | null {
  const normalized = value?.trim().toLowerCase().replace(/^\./, '').replace(/\.$/, '');
  if (!normalized) return null;
  if (!DNS_NAME_PATTERN.test(normalized)) {
    throw new Error('VITE_ROOT_DOMAIN must be a DNS name without a scheme or path');
  }
  return normalized;
}

export const ROOT_DOMAIN = normalizeRootDomain(
  import.meta.env.VITE_ROOT_DOMAIN,
);

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (
  configuredApiBaseUrl
    || (ROOT_DOMAIN ? `https://api.${ROOT_DOMAIN}` : 'http://localhost:8080')
).replace(/\/+$/, '');

const configuredTenantRootDomains = import.meta.env
  .VITE_TENANT_ROOT_DOMAINS?.trim();

export const TENANT_ROOT_DOMAINS: string[] = (
  configuredTenantRootDomains
    || (ROOT_DOMAIN ? `${ROOT_DOMAIN},localhost` : 'localhost')
)
  .split(',')
  .map((value: string) => value.trim().toLowerCase().replace(/^\./, ''))
  .filter(Boolean);

export const TENANT_ROOT_DOMAIN = ROOT_DOMAIN
  || TENANT_ROOT_DOMAINS.find(
    (rootDomain: string) => rootDomain !== 'localhost',
  )
  || 'localhost';
