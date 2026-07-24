import { useEffect } from 'react';

const FAVICON_PATH = '/mutex-favicon-32x32.png';
const FAVICON_VERSION = 'mutex-logo-20260724-4';
const PAGE_TITLE = 'Mutex — Real-world coding, proven talent';

export function BrowserIdentity() {
  useEffect(() => {
    document.title = PAGE_TITLE;
    const faviconHref = `${FAVICON_PATH}?v=${FAVICON_VERSION}`;

    document.head
      .querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]')
      .forEach(link => link.remove());

    const favicon = document.createElement('link');
    favicon.id = 'mutex-favicon';
    favicon.rel = 'icon';
    favicon.type = 'image/png';
    favicon.sizes = '32x32';
    favicon.href = faviconHref;
    document.head.appendChild(favicon);
  }, []);

  return null;
}
