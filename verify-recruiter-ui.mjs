import { writeFileSync } from 'node:fs';

const chromeOrigin = process.env.MUTEX_VERIFY_CHROME_ORIGIN ?? 'http://127.0.0.1:9334';
const appOrigin = process.env.MUTEX_VERIFY_APP_ORIGIN ?? 'http://127.0.0.1:4175';
const recruiterId = 'verify-recruiter';

const projects = {
  'project-a': {
    id: 'project-a',
    name: 'Project Alpha',
    description: 'Alpha verification project',
    readme: '# Alpha',
    difficulty: 'MEDIUM',
    category: 'backend',
    tags: ['verification'],
    languages: ['TypeScript'],
    estimatedMinutes: 60,
    testCases: {},
    llmOptions: [],
    status: 'DRAFT',
    indexingStatus: 'NONE',
    createdAt: '2026-07-24T00:00:00.000Z',
  },
  'project-b': {
    id: 'project-b',
    name: 'Project Beta',
    description: 'Beta verification project',
    readme: '# Beta',
    difficulty: 'MEDIUM',
    category: 'backend',
    tags: ['verification'],
    languages: ['TypeScript'],
    estimatedMinutes: 60,
    testCases: {},
    llmOptions: [],
    status: 'DRAFT',
    indexingStatus: 'NONE',
    createdAt: '2026-07-24T00:00:00.000Z',
  },
};

const page = await fetch(`${chromeOrigin}/json/new?${encodeURIComponent(appOrigin)}`, {
  method: 'PUT',
}).then((response) => response.json());

const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 0;
const pending = new Map();
const command = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});

const jsonResponse = (data) => ({
  responseCode: 200,
  responseHeaders: [
    { name: 'Content-Type', value: 'application/json' },
    { name: 'Access-Control-Allow-Origin', value: appOrigin },
    { name: 'Access-Control-Allow-Headers', value: 'Authorization, Content-Type' },
    { name: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
  ],
  body: Buffer.from(JSON.stringify({ data })).toString('base64'),
});

const fulfillRecruiterRequest = async (params) => {
  const requestUrl = new URL(params.request.url);
  const path = requestUrl.pathname;

  if (params.request.method === 'OPTIONS') {
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      responseCode: 204,
      responseHeaders: [
        { name: 'Access-Control-Allow-Origin', value: appOrigin },
        { name: 'Access-Control-Allow-Headers', value: 'Authorization, Content-Type' },
        { name: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
      ],
    });
    return;
  }

  if (path === '/api/recruiter/projects') {
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse(Object.values(projects)),
    });
    return;
  }

  const projectMatch = path.match(/^\/api\/recruiter\/projects\/([^/]+)$/);
  if (projectMatch && projects[projectMatch[1]]) {
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse(projects[projectMatch[1]]),
    });
    return;
  }

  if (/\/api\/recruiter\/projects\/[^/]+\/(files-tree|access)$/.test(path)) {
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse([]),
    });
    return;
  }

  await command('Fetch.fulfillRequest', {
    requestId: params.requestId,
    ...jsonResponse({}),
  });
};

socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.method === 'Fetch.requestPaused') {
    void fulfillRecruiterRequest(message.params);
    return;
  }
  if (!message.id) return;
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  if (message.error) request.reject(new Error(message.error.message));
  else request.resolve(message.result);
});

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const evaluate = async (expression) => {
  const result = await command('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text);
  }
  return result.result.value;
};
const navigate = async (path, waitMs = 900) => {
  await command('Page.navigate', { url: `${appOrigin}${path}` });
  await wait(waitMs);
};
const clickByText = async (selector, text) => evaluate(`(() => {
  const element = [...document.querySelectorAll(${JSON.stringify(selector)})]
    .find((node) => node.textContent.includes(${JSON.stringify(text)}));
  element?.click();
  return Boolean(element);
})()`);
const fillResourceForm = async (name, description) => {
  await evaluate(`(() => {
    const setValue = (element, value) => {
      const descriptor = Object.getOwnPropertyDescriptor(
        element instanceof HTMLTextAreaElement
          ? HTMLTextAreaElement.prototype
          : HTMLInputElement.prototype,
        'value'
      );
      descriptor.set.call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
    };
    setValue(document.querySelector('.rr-form input'), ${JSON.stringify(name)});
    setValue(document.querySelector('.rr-form textarea'), ${JSON.stringify(description)});
  })()`);
  await evaluate(`document.querySelector('.rr-form')?.requestSubmit()`);
  await wait(250);
};
const openResourcesTab = async () => {
  await evaluate(`(() => {
    const tab = [...document.querySelectorAll('.ps-tab')]
      .find((node) => node.textContent.includes('Skills & MCP'));
    tab?.scrollIntoView({ block: 'nearest', inline: 'center' });
    tab?.click();
  })()`);
  await wait(200);
};
const assert = (condition, message) => {
  if (!condition) throw new Error(`Verification failed: ${message}`);
};

await command('Page.enable');
await command('Runtime.enable');
await command('Fetch.enable', {
  patterns: [{ urlPattern: 'http://localhost:8080/api/recruiter/*' }],
});
await command('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 1000,
  deviceScaleFactor: 1,
  mobile: false,
});
await wait(500);

await evaluate(`(() => {
  const expiresAt = Date.now() + 86_400_000;
  const token = 'verify.header.signature';
  const user = {
    id: ${JSON.stringify(recruiterId)},
    name: 'Verification Recruiter',
    companyEmail: 'verify@example.test',
    companyName: 'Mutex Verification',
    companyWebsite: 'https://example.test',
    role: 'RECRUITER',
    emailVerified: true
  };
  localStorage.clear();
  localStorage.setItem('mutex_token', token);
  localStorage.setItem('mutex-auth', JSON.stringify({
    state: { user, token, expiresAt, isAuthenticated: true },
    version: 0
  }));
  location.href = '${appOrigin}/recruiter';
})()`);
await wait(1100);

const desktopDashboard = await evaluate(`({
  path: location.pathname,
  title: document.title,
  navigation: [...document.querySelectorAll('.mw-nav-item span')].map((node) => node.textContent),
  favicon: document.querySelector('link[rel="icon"]')?.getAttribute('href'),
  faviconCount: document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').length,
  logo: document.querySelector('.mw-brand .mutex-brand-logo')?.getAttribute('src'),
  logoNaturalSize: [
    document.querySelector('.mw-brand .mutex-brand-logo')?.naturalWidth,
    document.querySelector('.mw-brand .mutex-brand-logo')?.naturalHeight
  ],
  logoBackground: getComputedStyle(document.querySelector('.mw-brand-mark')).backgroundColor,
  sidebarNavOverflowY: getComputedStyle(document.querySelector('.mw-nav')).overflowY
})`);

await clickByText('.mw-nav-item', 'Manage Skills');
await wait(350);
await clickByText('button', 'Add skill');
await fillResourceForm('Spring Boot review', 'Reusable backend review instructions.');

await clickByText('.mw-nav-item', 'Manage MCP Tools');
await wait(350);
await clickByText('button', 'Add MCP tool');
await fillResourceForm('GitHub issue search', 'Reusable issue-search tool metadata.');

await navigate('/recruiter/projects/project-a/settings');
await openResourcesTab();
await evaluate(`(() => {
  const groups = document.querySelectorAll('.ps-resource-group');
  groups[0]?.querySelector('input[type="checkbox"]')?.click();
  groups[1]?.querySelector('input[type="checkbox"]')?.click();
})()`);
await wait(250);
const projectASelected = await evaluate(`({
  heading: document.querySelector('.ps-section-title')?.textContent,
  counts: [...document.querySelectorAll('.ps-resource-selected-count')].map((node) => node.textContent),
  checked: [...document.querySelectorAll('.ps-resource-option input')].map((node) => node.checked),
  totalTabCount: [...document.querySelectorAll('.ps-tab')]
    .find((node) => node.textContent.includes('Skills & MCP'))
    ?.querySelector('.ps-tab-count')?.textContent
})`);

await navigate('/recruiter/projects/project-b/settings');
await openResourcesTab();
const projectBUnselected = await evaluate(`({
  counts: [...document.querySelectorAll('.ps-resource-selected-count')].map((node) => node.textContent),
  checked: [...document.querySelectorAll('.ps-resource-option input')].map((node) => node.checked)
})`);

await navigate('/recruiter/projects/project-a/settings');
await openResourcesTab();
const projectARestored = await evaluate(
  `[...document.querySelectorAll('.ps-resource-option input')].map((node) => node.checked)`,
);

await navigate('/recruiter/skills');
await evaluate(`document.querySelector('.rr-remove')?.click()`);
await wait(100);
const removalDialog = await evaluate(`({
  title: document.querySelector('.rr-confirm h2')?.textContent,
  message: document.querySelector('.rr-confirm p')?.textContent
})`);
await evaluate(`document.querySelector('.rr-danger-btn')?.click()`);
await wait(250);
const cascadeState = await evaluate(`(() => {
  const persisted = JSON.parse(localStorage.getItem('mutex-recruiter-resource-libraries'));
  return {
    skillCards: document.querySelectorAll('.rr-card').length,
    projectA: persisted.state.libraries[${JSON.stringify(recruiterId)}].assignments['project-a']
  };
})()`);

const desktopScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync('/private/tmp/mutex-recruiter-resources-desktop.png', Buffer.from(desktopScreenshot.data, 'base64'));

await command('Emulation.setDeviceMetricsOverride', {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
await navigate('/recruiter');
await evaluate(`document.querySelector('.mw-menu-button')?.click()`);
await wait(150);
const mobileSidebar = await evaluate(`(() => {
  const nav = document.querySelector('.mw-nav');
  const items = [...document.querySelectorAll('.mw-nav-item')];
  return {
    viewport: [innerWidth, innerHeight],
    labels: items.map((node) => node.textContent.trim()),
    overflowY: getComputedStyle(nav).overflowY,
    navHeight: nav.clientHeight,
    navScrollHeight: nav.scrollHeight,
    itemsWithinViewport: items.every((node) => {
      const rect = node.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= innerHeight;
    }),
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth
  };
})()`);
await clickByText('.mw-nav-item', 'Manage MCP Tools');
await wait(300);
const mobileLibrary = await evaluate(`({
  path: location.pathname,
  heading: document.querySelector('.rr-heading h1')?.textContent,
  gridColumns: getComputedStyle(document.querySelector('.rr-grid')).gridTemplateColumns,
  horizontalOverflow: document.documentElement.scrollWidth > innerWidth
})`);

await navigate('/recruiter/projects/project-a/settings');
await openResourcesTab();
const mobileSettings = await evaluate(`(() => {
  const tabs = document.querySelector('.ps-tabs > div:first-child');
  return {
    heading: document.querySelector('.ps-section-title')?.textContent,
    tabOverflowX: getComputedStyle(tabs).overflowX,
    tabsScrollable: tabs.scrollWidth > tabs.clientWidth,
    resourceColumns: getComputedStyle(document.querySelector('.ps-resource-grid')).gridTemplateColumns,
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth
  };
})()`);
const mobileScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync('/private/tmp/mutex-recruiter-resources-mobile.png', Buffer.from(mobileScreenshot.data, 'base64'));

assert(
  JSON.stringify(desktopDashboard.navigation) === JSON.stringify([
    'Projects',
    'Manage Skills',
    'Manage MCP Tools',
  ]),
  'desktop sidebar order',
);
assert(desktopDashboard.faviconCount === 1, 'exactly one favicon candidate');
assert(desktopDashboard.favicon?.includes('/mutex-favicon-32x32.png'), 'favicon metadata path');
assert(desktopDashboard.logo?.includes('/assets/logo-'), 'in-app logo uses the bundled assets/logo.png');
assert(!desktopDashboard.logo?.includes('favicon'), 'in-app logo is separate from favicon');
assert(desktopDashboard.logoNaturalSize?.[0] === 1024, 'in-app logo retains canonical natural width');
assert(desktopDashboard.logoBackground === 'rgb(255, 255, 255)', 'in-app logo white backing');
assert(desktopDashboard.sidebarNavOverflowY === 'auto', 'desktop sidebar navigation is scrollable');
assert(projectASelected.counts.every((count) => count === '1 selected'), 'project A selections');
assert(projectASelected.totalTabCount === '2', 'project A combined selected count');
assert(projectBUnselected.checked.every((checked) => !checked), 'project B remains unselected');
assert(projectBUnselected.counts.every((count) => count === '0 selected'), 'project B selected counts');
assert(projectARestored.every(Boolean), 'project A assignments survive independent project navigation');
assert(removalDialog.message?.includes('cleared from 1 project'), 'removal confirmation reports cascade');
assert(cascadeState.skillCards === 0, 'removed skill leaves the library');
assert(cascadeState.projectA.skillIds.length === 0, 'removed skill is cleared from project assignments');
assert(cascadeState.projectA.mcpToolIds.length === 1, 'unrelated MCP assignment remains selected');
assert(mobileSidebar.viewport[0] === 390 && mobileSidebar.viewport[1] === 844, 'mobile viewport');
assert(mobileSidebar.overflowY === 'auto', 'mobile sidebar navigation is scrollable');
assert(mobileSidebar.itemsWithinViewport, 'mobile sidebar items remain visible and clickable');
assert(!mobileSidebar.horizontalOverflow, 'mobile dashboard has no horizontal overflow');
assert(mobileLibrary.path === '/recruiter/mcp-tools', 'mobile MCP navigation');
assert(mobileLibrary.gridColumns.split(' ').length === 1, 'mobile resource grid is one column');
assert(!mobileLibrary.horizontalOverflow, 'mobile resource page has no horizontal overflow');
assert(mobileSettings.heading === 'Project Skills & MCP Tools', 'mobile project resources tab');
assert(mobileSettings.tabOverflowX === 'auto', 'mobile settings tabs can scroll');
assert(mobileSettings.tabsScrollable, 'mobile settings tabs expose horizontal scrolling');
assert(mobileSettings.resourceColumns.split(' ').length === 1, 'mobile project resources stack');
assert(!mobileSettings.horizontalOverflow, 'mobile project settings has no document overflow');

console.log(JSON.stringify({
  desktopDashboard,
  projectASelected,
  projectBUnselected,
  projectARestored,
  removalDialog,
  cascadeState,
  mobileSidebar,
  mobileLibrary,
  mobileSettings,
  screenshots: [
    '/private/tmp/mutex-recruiter-resources-desktop.png',
    '/private/tmp/mutex-recruiter-resources-mobile.png',
  ],
}, null, 2));

socket.close();
