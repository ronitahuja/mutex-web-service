import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import faviconUrl from '../assets/mutex-favicon-32x32.png?no-inline';

const PAGE_TITLE = 'Mutex — Real-world coding, proven talent';
const LOGIN_FAVICON_REVISION = '2026-07-28-login';

function getLoginFaviconUrl() {
  const separator = faviconUrl.includes('?') ? '&' : '?';
  return `${faviconUrl}${separator}revision=${LOGIN_FAVICON_REVISION}`;
}

export function BrowserIdentity() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = PAGE_TITLE;

    document.head
      .querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="shortcut icon"]')
      .forEach(link => link.remove());

    const favicon = document.createElement('link');
    favicon.id = 'mutex-favicon';
    favicon.rel = 'icon';
    favicon.type = 'image/png';
    favicon.sizes = '32x32';
    favicon.href = pathname === '/login'
      ? getLoginFaviconUrl()
      : faviconUrl;
    document.head.appendChild(favicon);
  }, [pathname]);

  return null;
}
