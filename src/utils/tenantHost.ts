import {
  TENANT_ROOT_DOMAIN,
  TENANT_ROOT_DOMAINS,
} from '../services/deploymentConfig';

export { TENANT_ROOT_DOMAIN };

export function getTenantHostname(subdomain: string): string {
  return `${subdomain}.${TENANT_ROOT_DOMAIN}`;
}

const reservedSubdomains = new Set([
  'admin',
  'api',
  'app',
  'mail',
  'status',
  'support',
  'www',
]);

export function getTenantSubdomain(
  hostname = window.location.hostname,
): string | null {
  const normalized = hostname.trim().toLowerCase();
  for (const rootDomain of TENANT_ROOT_DOMAINS) {
    const suffix = `.${rootDomain}`;
    if (!normalized.endsWith(suffix)) continue;

    const label = normalized.slice(0, -suffix.length);
    if (label && !label.includes('.') && !reservedSubdomains.has(label)) {
      return label;
    }
  }
  return null;
}

export function isTenantHost(): boolean {
  return getTenantSubdomain() !== null;
}
