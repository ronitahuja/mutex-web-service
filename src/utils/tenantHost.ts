const configuredRootDomains = (
  import.meta.env.VITE_TENANT_ROOT_DOMAINS || 'mutex.com,localhost'
)
  .split(',')
  .map((value: string) => value.trim().toLowerCase().replace(/^\./, ''))
  .filter(Boolean);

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
  for (const rootDomain of configuredRootDomains) {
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
