type ExternalLink = {
  label: string;
  url: string;
};

function configuredUrl(
  value: string | undefined,
  fallback: string,
  allowedHosts: string[],
) {
  const candidate = value?.trim() || fallback;

  try {
    const url = new URL(candidate);
    const allowed = url.protocol === 'https:'
      && allowedHosts.some(host => (
        url.hostname === host || url.hostname.endsWith(`.${host}`)
      ));
    return allowed ? url.toString() : fallback;
  } catch {
    return fallback;
  }
}

export const DEMO_VIDEO_URL = configuredUrl(
  import.meta.env.VITE_DEMO_VIDEO_URL,
  'https://www.youtube.com/',
  ['youtube.com', 'youtu.be'],
);

export const SOCIAL_LINKS: ExternalLink[] = [
  {
    label: 'X / Twitter',
    url: configuredUrl(
      import.meta.env.VITE_SOCIAL_X_URL,
      'https://x.com/',
      ['x.com', 'twitter.com'],
    ),
  },
  {
    label: 'YouTube',
    url: configuredUrl(
      import.meta.env.VITE_SOCIAL_YOUTUBE_URL,
      'https://www.youtube.com/',
      ['youtube.com'],
    ),
  },
  {
    label: 'LinkedIn',
    url: configuredUrl(
      import.meta.env.VITE_SOCIAL_LINKEDIN_URL,
      'https://www.linkedin.com/',
      ['linkedin.com'],
    ),
  },
];
