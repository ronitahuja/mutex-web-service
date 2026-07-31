import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import JSZip from 'jszip';

const chromeOrigin = process.env.MUTEX_VERIFY_CHROME_ORIGIN ?? 'http://127.0.0.1:9334';
const appOrigin = process.env.MUTEX_VERIFY_APP_ORIGIN ?? 'http://127.0.0.1:4175';
const recruiterId = 'verify-recruiter';
const skillFixturePath = '/private/tmp/mutex-verification-skill.zip';
const expectedFaviconSha256 = createHash('sha256')
  .update(readFileSync(new URL('./src/assets/mutex-favicon-32x32.png', import.meta.url)))
  .digest('hex');

const skillFixture = new JSZip();
skillFixture.file('spring-boot-review/SKILL.md', `---
name: spring-boot-review
description: Review Spring Boot services for correctness and maintainability.
---

# Spring Boot review

Inspect controller, service, and persistence boundaries before proposing changes.
`);
skillFixture.file(
  'spring-boot-review/references/checklist.md',
  '# Review checklist\n\n- Validate transaction boundaries.\n- Check exception mapping.\n',
);
skillFixture.file(
  'spring-boot-review/scripts/inspect.sh',
  '#!/usr/bin/env bash\nprintf "Inspecting Spring project\\n"\n',
);
writeFileSync(
  skillFixturePath,
  await skillFixture.generateAsync({ type: 'nodebuffer' }),
);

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
    indexingStatus: 'COMPLETED',
    indexedChunkCount: 8,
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
    indexingStatus: 'COMPLETED',
    indexedChunkCount: 8,
    createdAt: '2026-07-24T00:00:00.000Z',
  },
  'project-indexing': {
    id: 'project-indexing',
    name: 'Project Indexing',
    description: 'Indexing verification project',
    readme: '# Indexing',
    difficulty: 'MEDIUM',
    category: 'backend',
    tags: ['verification'],
    languages: ['TypeScript'],
    estimatedMinutes: 60,
    testCases: {},
    llmOptions: [],
    status: 'DRAFT',
    indexingStatus: 'IN_PROGRESS',
    createdAt: '2026-07-24T00:00:00.000Z',
  },
};
const candidateAccess = {
  'project-a': [],
  'project-b': [],
  'project-indexing': [],
};
const invitationRequests = [];
const indexingRequests = [];
const registeredMcpServers = [];
const mcpServerRequests = [];
const discoveredMcpTools = [
  {
    name: 'search_issues',
    description: 'Search repository issues using structured filters.',
  },
  {
    name: 'get_issue',
    description: 'Load a repository issue and its comments.',
  },
];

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
const runtimeExceptions = [];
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
    const projectItems = Object.values(projects);
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse({
        items: projectItems,
        page: 0,
        size: projectItems.length,
        totalElements: projectItems.length,
        totalPages: 1,
        first: true,
        last: true,
      }),
    });
    return;
  }

  if (path === '/api/recruiter/branding') {
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse({
        companyName: 'Mutex Verification',
        themeColor: '#EA580C',
      }),
    });
    return;
  }

  if (path === '/api/recruiter/mcp-servers') {
    if (params.request.method === 'GET') {
      await command('Fetch.fulfillRequest', {
        requestId: params.requestId,
        ...jsonResponse(registeredMcpServers),
      });
      return;
    }
    if (params.request.method === 'POST') {
      const requestBody = JSON.parse(params.request.postData ?? '{}');
      const processConfig = JSON.parse(requestBody.mcpConfig);
      const server = {
        id: `mcp-server-${registeredMcpServers.length + 1}`,
        serverLabel: requestBody.serverLabel,
        transport: 'stdio',
        command: processConfig.command,
        args: processConfig.args ?? [],
        environmentVariables: Object.keys(processConfig.env ?? {}),
        tools: discoveredMcpTools.filter((tool) =>
          requestBody.selectedTools.includes(tool.name)),
        verifiedAt: '2026-07-31T10:00:00.000Z',
      };
      registeredMcpServers.push(server);
      mcpServerRequests.push({
        method: 'POST',
        serverId: server.id,
        reusedStoredEnvironment: false,
        selectedTools: requestBody.selectedTools,
      });
      await command('Fetch.fulfillRequest', {
        requestId: params.requestId,
        ...jsonResponse(server),
      });
      return;
    }
  }

  const savedMcpDiscoveryMatch = path.match(
    /^\/api\/recruiter\/mcp-servers\/([^/]+)\/discover$/,
  );
  if (savedMcpDiscoveryMatch && params.request.method === 'POST') {
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse(discoveredMcpTools),
    });
    return;
  }

  const mcpServerMatch = path.match(/^\/api\/recruiter\/mcp-servers\/([^/]+)$/);
  if (mcpServerMatch && params.request.method === 'PUT') {
    const requestBody = JSON.parse(params.request.postData ?? '{}');
    const server = registeredMcpServers.find(
      (candidate) => candidate.id === mcpServerMatch[1],
    );
    if (server) {
      const processConfig = requestBody.mcpConfig
        ? JSON.parse(requestBody.mcpConfig)
        : null;
      server.serverLabel = requestBody.serverLabel;
      server.command = processConfig?.command ?? server.command;
      server.args = processConfig?.args ?? server.args;
      server.environmentVariables = processConfig
        ? Object.keys(processConfig.env ?? {})
        : server.environmentVariables;
      server.tools = discoveredMcpTools.filter((tool) =>
        requestBody.selectedTools.includes(tool.name));
      mcpServerRequests.push({
        method: 'PUT',
        serverId: server.id,
        reusedStoredEnvironment: !requestBody.mcpConfig,
        selectedTools: requestBody.selectedTools,
      });
    }
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse(server ?? {}),
    });
    return;
  }

  if (mcpServerMatch && params.request.method === 'DELETE') {
    const serverIndex = registeredMcpServers.findIndex(
      (candidate) => candidate.id === mcpServerMatch[1],
    );
    if (serverIndex >= 0) registeredMcpServers.splice(serverIndex, 1);
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse(null),
    });
    return;
  }

  if (
    path === '/api/recruiter/llm/tools/discover'
    && params.request.method === 'POST'
  ) {
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse(discoveredMcpTools),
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

  const indexingMatch = path.match(/^\/api\/recruiter\/projects\/([^/]+)\/index$/);
  if (indexingMatch && params.request.method === 'POST') {
    indexingRequests.push(indexingMatch[1]);
    projects[indexingMatch[1]].indexingStatus = 'COMPLETED';
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse(projects[indexingMatch[1]]),
    });
    return;
  }

  const accessMatch = path.match(/^\/api\/recruiter\/projects\/([^/]+)\/access$/);
  if (accessMatch && params.request.method === 'GET') {
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse(candidateAccess[accessMatch[1]] ?? []),
    });
    return;
  }

  const shareMatch = path.match(/^\/api\/recruiter\/projects\/([^/]+)\/share$/);
  if (shareMatch && params.request.method === 'POST') {
    const requestBody = JSON.parse(params.request.postData ?? '{}');
    invitationRequests.push(requestBody.emails);
    const invited = requestBody.emails.map((email) => ({
      id: `access-${shareMatch[1]}-${email}`,
      userEmail: email,
      status: 'INVITED',
      active: true,
      grantedAt: '2026-07-25T12:00:00.000Z',
      invitedAt: '2026-07-25T12:00:00.000Z',
    }));
    candidateAccess[shareMatch[1]] = [
      ...invited,
      ...(candidateAccess[shareMatch[1]] ?? []).filter(
        (candidate) => !requestBody.emails.includes(candidate.userEmail),
      ),
    ];
    await command('Fetch.fulfillRequest', {
      requestId: params.requestId,
      ...jsonResponse(invited),
    });
    return;
  }

  if (/\/api\/recruiter\/projects\/[^/]+\/files-tree$/.test(path)) {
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
  if (message.method === 'Runtime.exceptionThrown') {
    runtimeExceptions.push(
      message.params.exceptionDetails.exception?.description
        || message.params.exceptionDetails.text,
    );
    return;
  }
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
    throw new Error(
      result.exceptionDetails.exception?.description
        || result.exceptionDetails.text,
    );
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
const setInputValue = async (selector, value) => evaluate(`(() => {
  const element = document.querySelector(${JSON.stringify(selector)});
  if (!element) return false;
  const descriptor = Object.getOwnPropertyDescriptor(
    element instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype,
    'value'
  );
  descriptor.set.call(element, ${JSON.stringify(value)});
  element.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
})()`);
const setFileInput = async (selector, filePath) => {
  const documentNode = await command('DOM.getDocument', { depth: -1, pierce: true });
  const inputNode = await command('DOM.querySelector', {
    nodeId: documentNode.root.nodeId,
    selector,
  });
  if (!inputNode.nodeId) throw new Error(`File input not found: ${selector}`);
  await command('DOM.setFileInputFiles', {
    files: [filePath],
    nodeId: inputNode.nodeId,
  });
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
await command('DOM.enable');
await command('Fetch.enable', {
  patterns: [
    { urlPattern: 'http://localhost:8080/api/recruiter/*' },
    { urlPattern: 'http://localhost:8080/api/auth/session' },
  ],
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
  localStorage.setItem('mutex-recruiter-resource-libraries', JSON.stringify({
    state: {
      libraries: {
        'legacy-recruiter': {
          skills: [],
          mcpTools: [{
            id: 'legacy-tool',
            name: 'Legacy free-form tool',
            description: 'Created before live discovery was required.',
            createdAt: '2026-07-23T00:00:00.000Z'
          }],
          assignments: {
            'legacy-project': {
              skillIds: [],
              mcpToolIds: ['legacy-tool']
            }
          }
        }
      }
    },
    version: 0
  }));
  localStorage.setItem('mutex_token', token);
  localStorage.setItem('mutex-auth', JSON.stringify({
    state: { user, token, expiresAt, isAuthenticated: true },
    version: 0
  }));
  location.href = '${appOrigin}/recruiter';
})()`);
await wait(1100);

let legacyMcpMigration;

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
  logoBackground: document.querySelector('.mw-brand-mark')
    ? getComputedStyle(document.querySelector('.mw-brand-mark')).backgroundColor
    : null,
  sidebarNavOverflowY: document.querySelector('.mw-nav')
    ? getComputedStyle(document.querySelector('.mw-nav')).overflowY
    : null
})`);
if (desktopDashboard.navigation.length === 0) {
  const startupState = await evaluate(`({
    path: location.pathname + location.search,
    body: document.body.innerText.slice(0, 500),
    storedAuth: localStorage.getItem('mutex-auth')
  })`);
  throw new Error(`Recruiter workspace did not load: ${JSON.stringify({
    ...startupState,
    runtimeExceptions,
  })}`);
}
const recruiterFaviconSha256 = await evaluate(`(async () => {
  const href = document.querySelector('link[rel="icon"]')?.href;
  const bytes = await fetch(href, { cache: 'reload' }).then((response) => response.arrayBuffer());
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('');
})()`);

await clickByText('.mw-nav-item', 'Manage Skills');
await wait(350);
legacyMcpMigration = await evaluate(`(() => {
  const persisted = JSON.parse(localStorage.getItem('mutex-recruiter-resource-libraries'));
  const library = persisted.state.libraries['legacy-recruiter'];
  return {
    version: persisted.version,
    retainedForVerification: library.mcpTools[0]?.id === 'legacy-tool',
    staleAssignmentCount: library.assignments['legacy-project'].mcpToolIds.length
  };
})()`);
await clickByText('button', 'Add skill');
await setFileInput('.rr-skill-zip-input', skillFixturePath);
await wait(350);
const skillAutopopulated = await evaluate(`({
  slug: document.querySelector('.rr-form input[name="slug"]')?.value,
  name: document.querySelector('.rr-form input[name="name"]')?.value,
  description: document.querySelector('.rr-form .rr-description-field textarea')?.value,
  instructions: document.querySelector('.rr-form textarea[name="instructions"]')?.value,
  files: [...document.querySelectorAll('.rr-file-row input')].map((input) => input.value),
  archive: document.querySelector('.rr-zip-copy strong')?.textContent
})`);
const skillFormDesktopScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync(
  '/private/tmp/mutex-skill-zip-form-desktop.png',
  Buffer.from(skillFormDesktopScreenshot.data, 'base64'),
);
await setInputValue('.rr-form input[name="slug"]', 'spring-boot-review-extended');
const slugNameSync = await evaluate(`({
  slug: document.querySelector('.rr-form input[name="slug"]')?.value,
  name: document.querySelector('.rr-form input[name="name"]')?.value
})`);
await setInputValue('.rr-form input[name="name"]', 'Spring Boot Review');
await setInputValue(
  '.rr-form textarea[name="instructions"]',
  '# Edited review\n\nUse the recruiter-approved checklist.',
);
await setInputValue('.rr-file-row input', 'references/edited-checklist.md');
await evaluate(`document.querySelector('.rr-form')?.requestSubmit()`);
await wait(250);
await evaluate(`document.querySelector('.rr-edit')?.click()`);
await wait(150);
const skillEditPersisted = await evaluate(`({
  slug: document.querySelector('.rr-form input[name="slug"]')?.value,
  name: document.querySelector('.rr-form input[name="name"]')?.value,
  instructions: document.querySelector('.rr-form textarea[name="instructions"]')?.value,
  files: [...document.querySelectorAll('.rr-file-row input')].map((input) => input.value)
})`);
await setInputValue(
  '.rr-form .rr-description-field textarea',
  'Edited reusable backend review instructions.',
);
await evaluate(`document.querySelector('.rr-form')?.requestSubmit()`);
await wait(250);
const skillEdited = await evaluate(`({
  name: document.querySelector('.rr-card h3')?.textContent,
  description: document.querySelector('.rr-card > p')?.textContent,
  slug: document.querySelector('.rr-card-slug')?.textContent,
  package: document.querySelector('.rr-package-meta')?.textContent
})`);

await clickByText('.mw-nav-item', 'Manage MCP Tools');
await wait(350);
await clickByText('button', 'Add MCP tool');
await setInputValue('.rr-form input[name="serverLabel"]', 'GitHub recruiting server');
await setInputValue(
  '.rr-form textarea[name="arguments"]',
  '-y\n@modelcontextprotocol/server-github',
);
await clickByText('button', 'Add variable');
await setInputValue('.rr-env-row > input', 'GITHUB_TOKEN');
await setInputValue('.rr-env-secret input', 'browser-only-secret');
const mcpSecretBefore = await evaluate(`document.querySelector('.rr-env-secret input')?.type`);
await evaluate(`document.querySelector('.rr-env-secret button')?.click()`);
await wait(50);
const mcpSecretRevealed = await evaluate(`document.querySelector('.rr-env-secret input')?.type`);
await evaluate(`document.querySelector('.rr-env-secret button')?.click()`);
await wait(50);
const mcpSecretMasking = {
  before: mcpSecretBefore,
  revealed: mcpSecretRevealed,
  after: await evaluate(`document.querySelector('.rr-env-secret input')?.type`),
};
await clickByText('button', 'Test & discover tools');
await wait(350);
const mcpDiscovery = await evaluate(`({
  verified: document.querySelector('.rr-mcp-verified')?.textContent,
  tools: [...document.querySelectorAll('.rr-discovered-tool strong')]
    .map((node) => node.textContent),
  error: document.querySelector('.rr-mcp-error')?.textContent
})`);
await clickByText('.rr-discovered-tool', 'search_issues');
await clickByText('.rr-discovered-tool', 'get_issue');
const mcpSelection = await evaluate(`({
  selected: [...document.querySelectorAll('.rr-discovered-tool--selected strong')]
    .map((node) => node.textContent),
  submitLabel: document.querySelector('.rr-form button[type="submit"]')?.textContent
})`);
const mcpFormDesktopScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync(
  '/private/tmp/mutex-mcp-tool-form-desktop.png',
  Buffer.from(mcpFormDesktopScreenshot.data, 'base64'),
);
await evaluate(`document.querySelector('.rr-form')?.requestSubmit()`);
await wait(250);
const mcpSavedUi = await evaluate(`(() => {
  const persistedText = localStorage.getItem('mutex-recruiter-resource-libraries');
  return {
    cardName: document.querySelector('.rr-card h3')?.textContent,
    cardDescription: document.querySelector('.rr-card > p')?.textContent,
    connection: document.querySelector('.rr-package-meta')?.textContent,
    verified: document.querySelector('.rr-mcp-card-verified')?.textContent,
    browserSecretPersisted: persistedText.includes('browser-only-secret')
  };
})()`);
const registeredServerAfterSave = registeredMcpServers[0];
const mcpSaved = {
  ...mcpSavedUi,
  resourceCount: registeredServerAfterSave?.tools.length ?? 0,
  toolNames: registeredServerAfterSave?.tools.map((tool) => tool.name) ?? [],
  metadata: {
    serverId: registeredServerAfterSave?.id,
    serverLabel: registeredServerAfterSave?.serverLabel,
    transport: registeredServerAfterSave?.transport,
    command: registeredServerAfterSave?.command,
    args: registeredServerAfterSave?.args,
    environmentVariables: registeredServerAfterSave?.environmentVariables,
    toolName: registeredServerAfterSave?.tools[0]?.name,
    verifiedAt: registeredServerAfterSave?.verifiedAt,
  },
  secretPersisted:
    mcpSavedUi.browserSecretPersisted
    || JSON.stringify(registeredMcpServers).includes('browser-only-secret'),
};
await evaluate(`document.querySelector('.rr-edit')?.click()`);
await wait(150);
const mcpEditState = await evaluate(`({
  serverLabel: document.querySelector('.rr-form input[name="serverLabel"]')?.value,
  selectedTool: document.querySelector('.rr-discovered-tool--selected strong')?.textContent,
  environmentName: document.querySelector('.rr-env-row > input')?.value,
  environmentValue: document.querySelector('.rr-env-secret input')?.value,
  environmentType: document.querySelector('.rr-env-secret input')?.type
})`);
await evaluate(`document.querySelector('.rr-form')?.requestSubmit()`);
await wait(250);
const savedEnvironmentReuse = mcpServerRequests.at(-1);

await navigate('/recruiter/projects/project-a/settings');
await openResourcesTab();
await evaluate(`(() => {
  const groups = document.querySelectorAll('.ps-resource-group');
  groups[0]?.querySelector('input[type="checkbox"]')?.click();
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

await clickByText('.ps-tab', 'AI Settings');
await wait(150);
await clickByText('button', 'Add Config');
await wait(200);
await evaluate(`document.querySelector('#llm-system-prompt')?.focus()`);
const systemPromptChunks = [
  'Guide candidates',
  ' with focused hints',
  ' before complete solutions.',
];
const systemPromptFocusTrail = [];
for (const text of systemPromptChunks) {
  await command('Input.insertText', { text });
  await wait(40);
  systemPromptFocusTrail.push(
    await evaluate(`document.activeElement?.id`),
  );
}
const systemPromptTyping = await evaluate(`(() => {
  const field = document.querySelector('#llm-system-prompt');
  return {
    value: field?.value,
    activeElementId: document.activeElement?.id,
    activeElementTag: document.activeElement?.tagName,
    activeElementClass: document.activeElement?.className,
    activeElementText: document.activeElement?.textContent?.trim().slice(0, 80),
    disabled: field?.disabled,
    readOnly: field?.readOnly,
    pointerEvents: field ? getComputedStyle(field).pointerEvents : null,
    cursor: field ? getComputedStyle(field).cursor : null
  };
})()`);
const capabilityInitial = await evaluate(`({
  inputTypes: [...document.querySelectorAll('input[name^="llm-capability-"]')]
    .map((input) => input.type),
  selected: [...document.querySelectorAll('input[name^="llm-capability-"]')]
    .filter((input) => input.checked)
    .map((input) => input.value),
  actionPanelVisible: Boolean(document.querySelector('.llm-action-tools'))
})`);
await clickByText('label', 'Action Model');
await wait(100);
const actionPickerInitial = await evaluate(`({
  visible: Boolean(document.querySelector('.mcp-picker')),
  serverLabels: [...document.querySelectorAll('.mcp-picker-server-copy strong')]
    .map((node) => node.textContent),
  empty: document.querySelector('.mcp-picker-empty')?.textContent
})`);
await clickByText('.mcp-picker-server', 'GitHub recruiting server');
await wait(50);
const actionPickerTools = await evaluate(
  `[...document.querySelectorAll('.mcp-picker-tool-copy strong')]
    .map((node) => node.textContent)`,
);
const actionPickerEnvironmentReady = await evaluate(
  `document.querySelector('.mcp-picker-existing-note')?.textContent`,
);
await clickByText('.mcp-picker-tool', 'search_issues');
await clickByText('.mcp-picker-tool', 'get_issue');
await clickByText('button', 'Use 2 selected tools');
await wait(100);
const capabilityAction = await evaluate(`({
  selected: [...document.querySelectorAll('input[name^="llm-capability-"]')]
    .filter((input) => input.checked)
    .map((input) => input.value),
  actionPanelVisible: Boolean(document.querySelector('.llm-action-tools')),
  connectedServer: document.querySelector('.llm-action-tools-summary')?.textContent,
  secretInputPresent: Boolean(document.querySelector('.mcp-picker-secret input')),
  serverReferencePersisted: [...Array(sessionStorage.length)]
    .map((_, index) => sessionStorage.getItem(sessionStorage.key(index)))
    .some((value) => value?.includes('"mcpServerId":"mcp-server-1"')),
  guidance: [...document.querySelectorAll('p')]
    .find((node) => node.textContent.includes('Action Model includes normal text generation'))
    ?.textContent
})`);
const capabilityScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync(
  '/private/tmp/mutex-capability-action-mode.png',
  Buffer.from(capabilityScreenshot.data, 'base64'),
);
await clickByText('label', 'Text Generation');
await wait(100);
const capabilityText = await evaluate(`({
  selected: [...document.querySelectorAll('input[name^="llm-capability-"]')]
    .filter((input) => input.checked)
    .map((input) => input.value),
  actionPanelVisible: Boolean(document.querySelector('.llm-action-tools'))
})`);

assert(
  JSON.stringify(mcpSelection.selected) === JSON.stringify([
    'search_issues',
    'get_issue',
  ]),
  'multiple discovered MCP tools can be selected together',
);
assert(
  systemPromptTyping.value
    === 'Guide candidates with focused hints before complete solutions.'
    && systemPromptTyping.activeElementId === 'llm-system-prompt'
    && !systemPromptTyping.disabled
    && !systemPromptTyping.readOnly
    && systemPromptTyping.pointerEvents !== 'none'
    && systemPromptFocusTrail.every(
      (activeElementId) => activeElementId === 'llm-system-prompt',
    ),
  `the AI system prompt accepts real keyboard input and retains focus: ${
    JSON.stringify(systemPromptTyping)
  }`,
);
assert(
  mcpSaved.resourceCount === 2
    && mcpSaved.metadata.serverId === 'mcp-server-1'
    && !mcpSaved.secretPersisted,
  'selected tools are registered under a safe stable backend server reference',
);
assert(
  savedEnvironmentReuse?.method === 'PUT'
    && savedEnvironmentReuse.reusedStoredEnvironment,
  'editing tools reuses the encrypted server environment without asking again',
);
assert(
  actionPickerInitial.serverLabels.includes('GitHub recruiting server')
    && JSON.stringify(actionPickerTools) === JSON.stringify([
      'get_issue',
      'search_issues',
    ]),
  'the challenge picker lists registered tools under their server name',
);
assert(
  !capabilityAction.secretInputPresent,
  'challenge selection does not ask for the server environment again',
);
assert(
  actionPickerEnvironmentReady?.includes(
    'encrypted environment is ready',
  ),
  'challenge selection reports that the saved encrypted environment is ready',
);
assert(
  capabilityAction.serverReferencePersisted,
  'challenge selection stores only the stable server reference',
);

await navigate('/recruiter/projects/project-a/settings');
await clickByText('.ps-tab', 'Candidates');
await wait(200);
await setInputValue('input[aria-label="Candidate email"]', 'First.Candidate@Example.com');
await evaluate(`document.querySelector('button[aria-label="Invite candidate"]')?.click()`);
await wait(250);
const firstCandidateInvite = await evaluate(`({
  inviteAllVisible: [...document.querySelectorAll('button')]
    .some((button) => button.textContent.includes('Invite All')),
  rows: [...document.querySelectorAll('.data-table--candidates .data-table__desktop tbody tr')]
    .map((row) => row.textContent),
  statuses: [...document.querySelectorAll(
    '.data-table--candidates .data-table__desktop .ps-candidate-status'
  )]
    .map((status) => status.textContent.trim())
})`);

await navigate('/recruiter/projects/project-a/settings');
await clickByText('.ps-tab', 'Candidates');
await wait(200);
const candidateAfterRefresh = await evaluate(`({
  rows: [...document.querySelectorAll('.data-table--candidates .data-table__desktop tbody tr')]
    .map((row) => row.textContent)
})`);

await setInputValue('input[aria-label="Candidate email"]', 'second.candidate@example.com');
await evaluate(`document.querySelector('button[aria-label="Invite candidate"]')?.click()`);
await wait(250);
const secondCandidateInvite = await evaluate(`({
  rows: [...document.querySelectorAll('.data-table--candidates .data-table__desktop tbody tr')]
    .map((row) => row.textContent),
  statuses: [...document.querySelectorAll(
    '.data-table--candidates .data-table__desktop .ps-candidate-status'
  )]
    .map((status) => status.textContent.trim())
})`);

candidateAccess['project-a'][1].status = 'JOINED';
candidateAccess['project-a'][1].joinedAt = '2026-07-25T12:10:00.000Z';
await navigate('/recruiter/projects/project-a/settings');
await clickByText('.ps-tab', 'Candidates');
await wait(200);
const joinedCandidateStatus = await evaluate(`({
  statuses: [...document.querySelectorAll(
    '.data-table--candidates .data-table__desktop .ps-candidate-status'
  )]
    .map((status) => status.textContent.trim()),
  joinedDates: [...document.querySelectorAll('.data-table--candidates .data-table__desktop tbody tr')]
    .map((row) => row.children[3]?.textContent.trim())
})`);

await navigate('/recruiter/projects/project-indexing/settings');
const indexingBlocked = await evaluate(`(() => {
  const blocker = document.querySelector('.ps-indexing-blocker');
  const page = document.querySelector('.ps-page');
  return {
    visible: Boolean(blocker),
    title: document.querySelector('#project-indexing-title')?.textContent,
    message: document.querySelector('#project-indexing-description')?.textContent,
    status: document.querySelector('.ps-indexing-status')?.textContent,
    modal: blocker?.querySelector('[aria-modal="true"]')?.getAttribute('role'),
    pageInert: page?.inert,
    bodyOverflow: getComputedStyle(document.body).overflow
  };
})()`);
const indexingBlockerScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync(
  '/private/tmp/mutex-project-indexing-blocker.png',
  Buffer.from(indexingBlockerScreenshot.data, 'base64'),
);
projects['project-indexing'].indexingStatus = 'COMPLETED';
projects['project-indexing'].indexedChunkCount = 8;
await wait(1900);
const indexingReleased = await evaluate(`({
  blockerVisible: Boolean(document.querySelector('.ps-indexing-blocker')),
  pageInert: document.querySelector('.ps-page')?.inert,
  heading: document.querySelector('.ps-topbar-name')?.textContent,
  bodyOverflow: getComputedStyle(document.body).overflow
})`);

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
await clickByText('button', 'Add MCP tool');
await wait(250);
const mobileMcpForm = await evaluate(`(() => {
  const formGrid = document.querySelector('.rr-form-grid--mcp');
  const sections = [...document.querySelectorAll('.rr-mcp-section')];
  const commandSelect = document.querySelector('.rr-form select[name="command"]');
  return {
    gridColumns: getComputedStyle(formGrid).gridTemplateColumns,
    sectionCount: sections.length,
    sectionsWithinViewport: sections.every((section) => (
      section.getBoundingClientRect().left >= 0
        && section.getBoundingClientRect().right <= innerWidth
    )),
    commandVisible: Boolean(commandSelect),
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth
  };
})()`);
const mcpFormMobileScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync(
  '/private/tmp/mutex-mcp-tool-form-mobile.png',
  Buffer.from(mcpFormMobileScreenshot.data, 'base64'),
);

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

await clickByText('.ps-tab', 'Candidates');
await wait(200);
const mobileCandidates = await evaluate(`(() => {
  const desktopTable = document.querySelector('.data-table--candidates .data-table__desktop');
  const cards = [...document.querySelectorAll('.data-table--candidates .data-table__card')];
  const actionFooters = [...document.querySelectorAll(
    '.data-table--candidates .data-table__card-actions'
  )];
  const actionButtons = [...document.querySelectorAll(
    '.data-table--candidates .data-table__card-actions button'
  )];
  const withinViewport = (node) => {
    const rect = node.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth;
  };
  return {
    desktopTableHidden: getComputedStyle(desktopTable).display === 'none',
    cardCount: cards.length,
    actionFootersWithinViewport: actionFooters.every(withinViewport),
    actionButtonsWithinViewport: actionButtons.every(withinViewport),
    minimumActionSize: actionButtons.every((button) => {
      const rect = button.getBoundingClientRect();
      return rect.width >= 44 && rect.height >= 44;
    }),
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth
  };
})()`);
const candidateMobileScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync(
  '/private/tmp/mutex-project-candidates-mobile.png',
  Buffer.from(candidateMobileScreenshot.data, 'base64'),
);

await openResourcesTab();
const mobileScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync('/private/tmp/mutex-recruiter-resources-mobile.png', Buffer.from(mobileScreenshot.data, 'base64'));

await navigate('/recruiter/skills');
await clickByText('button', 'Add skill');
await setFileInput('.rr-skill-zip-input', skillFixturePath);
await wait(350);
const mobileSkillForm = await evaluate(`(() => {
  const formGrid = document.querySelector('.rr-form-grid');
  const zipDrop = document.querySelector('.rr-zip-drop');
  const fileRows = [...document.querySelectorAll('.rr-file-row')];
  return {
    gridColumns: getComputedStyle(formGrid).gridTemplateColumns,
    archive: document.querySelector('.rr-zip-copy strong')?.textContent,
    fileCount: fileRows.length,
    zipWithinViewport: zipDrop.getBoundingClientRect().right <= innerWidth,
    filesWithinViewport: fileRows.every((row) => row.getBoundingClientRect().right <= innerWidth),
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth
  };
})()`);
const skillFormMobileScreenshot = await command('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: false,
});
writeFileSync(
  '/private/tmp/mutex-skill-zip-form-mobile.png',
  Buffer.from(skillFormMobileScreenshot.data, 'base64'),
);

await navigate('/admin/login');
const adminBrowserIdentity = await evaluate(`({
  title: document.title,
  favicon: document.querySelector('link[rel="icon"]')?.getAttribute('href'),
  faviconCount: document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"]').length
})`);

assert(
  JSON.stringify(desktopDashboard.navigation) === JSON.stringify([
    'Projects',
    'Manage Skills',
    'Manage MCP Tools',
  ]),
  'desktop sidebar order',
);
assert(desktopDashboard.faviconCount === 1, 'exactly one favicon candidate');
assert(
  desktopDashboard.favicon?.includes('/assets/mutex-favicon-32x32-'),
  'recruiter favicon uses the Vite-fingerprinted logo derivative',
);
assert(
  recruiterFaviconSha256 === expectedFaviconSha256,
  'served recruiter favicon bytes match the canonical generated asset',
);
assert(desktopDashboard.logo?.includes('/assets/logo-'), 'in-app logo uses the bundled assets/logo.png');
assert(!desktopDashboard.logo?.includes('favicon'), 'in-app logo is separate from favicon');
assert(desktopDashboard.logoNaturalSize?.[0] === 1024, 'in-app logo retains canonical natural width');
assert(desktopDashboard.logoBackground === 'rgb(255, 255, 255)', 'in-app logo white backing');
assert(desktopDashboard.sidebarNavOverflowY === 'auto', 'desktop sidebar navigation is scrollable');
assert(legacyMcpMigration.version === 1, 'legacy MCP metadata is migrated to the current store');
assert(legacyMcpMigration.retainedForVerification, 'legacy MCP entry remains available to verify');
assert(
  legacyMcpMigration.staleAssignmentCount === 0,
  'legacy name-only MCP assignments are cleared safely during migration',
);
assert(skillAutopopulated.slug === 'spring-boot-review', 'skill slug is populated from SKILL.md');
assert(skillAutopopulated.name === 'spring-boot-review', 'skill name initially follows its slug');
assert(
  skillAutopopulated.description === 'Review Spring Boot services for correctness and maintainability.',
  'skill description is populated from SKILL.md',
);
assert(
  skillAutopopulated.instructions.includes('Inspect controller, service, and persistence boundaries'),
  'SKILL.md instructions are populated',
);
assert(
  JSON.stringify(skillAutopopulated.files) === JSON.stringify([
    'references/checklist.md',
    'scripts/inspect.sh',
    'SKILL.md',
  ]),
  'skill supporting files are populated relative to the skill root',
);
assert(skillAutopopulated.archive === 'mutex-verification-skill.zip', 'skill archive name is retained');
assert(
  slugNameSync.slug === 'spring-boot-review-extended'
    && slugNameSync.name === 'spring-boot-review-extended',
  'editing an untouched slug keeps the initial name synchronized',
);
assert(skillEditPersisted.slug === 'spring-boot-review-extended', 'edited skill slug persists');
assert(skillEditPersisted.name === 'Spring Boot Review', 'independently edited skill name persists');
assert(
  skillEditPersisted.instructions.includes('recruiter-approved checklist'),
  'edited skill instructions persist',
);
assert(
  skillEditPersisted.files[0] === 'references/edited-checklist.md',
  'edited skill file paths persist',
);
assert(skillEdited.name === 'Spring Boot Review', 'skill name remains editable');
assert(
  skillEdited.description === 'Edited reusable backend review instructions.',
  'saved skill metadata remains editable',
);
assert(skillEdited.slug === 'spring-boot-review-extended', 'editing preserves the changed skill slug');
assert(skillEdited.package.includes('3 files'), 'skill card shows its populated file count');
assert(mcpSecretMasking.before === 'password', 'MCP secret value is masked initially');
assert(mcpSecretMasking.revealed === 'text', 'MCP secret value can be revealed explicitly');
assert(mcpSecretMasking.after === 'password', 'MCP secret value can be hidden again');
assert(mcpDiscovery.verified?.includes('Verified'), 'MCP connection reports verified discovery');
assert(
  JSON.stringify(mcpDiscovery.tools) === JSON.stringify(['search_issues', 'get_issue']),
  'MCP tools are populated from the discovery response',
);
assert(!mcpDiscovery.error, 'MCP discovery completes without an error');
assert(
  JSON.stringify(mcpSelection.selected) === JSON.stringify(['search_issues', 'get_issue']),
  'multiple discovered MCP tools can be selected together',
);
assert(
  mcpSelection.submitLabel?.includes('Add 2 selected tools'),
  'the MCP save action reports the selected tool count',
);
assert(mcpSaved.resourceCount === 2, 'every selected MCP tool is added to the library');
assert(
  JSON.stringify(mcpSaved.toolNames) === JSON.stringify(['search_issues', 'get_issue']),
  'selected MCP protocol tool names are saved as separate catalog entries',
);
assert(mcpSaved.cardName === 'search_issues', 'MCP card preserves the discovered tool name');
assert(
  mcpSaved.cardDescription === 'Search repository issues using structured filters.',
  'MCP card preserves the discovered tool description',
);
assert(
  mcpSaved.connection?.includes('GitHub recruiting server')
    && mcpSaved.connection?.includes('npx'),
  'MCP card identifies its verified server connection',
);
assert(mcpSaved.verified?.includes('Live-discovered'), 'MCP card identifies live discovery');
assert(mcpSaved.metadata.transport === 'stdio', 'MCP metadata persists the supported transport');
assert(mcpSaved.metadata.command === 'npx', 'MCP metadata persists the executable command');
assert(
  JSON.stringify(mcpSaved.metadata.args) === JSON.stringify([
    '-y',
    '@modelcontextprotocol/server-github',
  ]),
  'MCP process arguments persist as an exact argument array',
);
assert(
  JSON.stringify(mcpSaved.metadata.environmentVariables) === JSON.stringify(['GITHUB_TOKEN']),
  'MCP metadata persists environment variable names',
);
assert(mcpSaved.metadata.toolName === 'search_issues', 'MCP protocol tool name persists');
assert(Boolean(mcpSaved.metadata.verifiedAt), 'MCP verification timestamp persists');
assert(!mcpSaved.secretPersisted, 'MCP environment secret is not written to local storage');
assert(
  mcpSaved.metadata.serverId === 'mcp-server-1',
  'the registered MCP server receives a stable backend ID',
);
assert(
  mcpEditState.serverLabel === 'GitHub recruiting server',
  'MCP server metadata remains editable',
);
assert(mcpEditState.selectedTool === 'search_issues', 'saved MCP tool remains selected while editing');
assert(mcpEditState.environmentName === 'GITHUB_TOKEN', 'saved MCP environment name is restored');
assert(mcpEditState.environmentValue === '', 'saved MCP environment secret is intentionally absent');
assert(mcpEditState.environmentType === 'password', 'restored MCP secret control remains masked');
assert(
  savedEnvironmentReuse?.method === 'PUT'
    && savedEnvironmentReuse.reusedStoredEnvironment,
  'editing selected tools reuses the encrypted server environment without asking again',
);
assert(projectASelected.counts[0] === '1 selected', 'project A skill selection');
assert(projectASelected.counts[1] === '0 selected', 'runtime MCP permissions stay in AI Settings');
assert(projectASelected.totalTabCount === '1', 'project A combined selected count');
assert(projectBUnselected.checked.every((checked) => !checked), 'project B remains unselected');
assert(projectBUnselected.counts.every((count) => count === '0 selected'), 'project B selected counts');
assert(projectARestored.every(Boolean), 'project A assignments survive independent project navigation');
assert(
  capabilityInitial.inputTypes.every((type) => type === 'radio'),
  'LLM capability controls are mutually exclusive radio inputs',
);
assert(
  JSON.stringify(capabilityInitial.selected) === JSON.stringify(['text']),
  'Text Generation is the single default mode',
);
assert(!capabilityInitial.actionPanelVisible, 'Text Generation hides action tools');
assert(
  JSON.stringify(capabilityAction.selected) === JSON.stringify(['action']),
  'Action Model replaces Text Generation instead of combining with it',
);
assert(actionPickerInitial.visible, 'Action Model opens the registered MCP server modal');
assert(
  actionPickerInitial.serverLabels.includes('GitHub recruiting server'),
  'the Action Model modal lists the registered MCP server',
);
assert(!actionPickerInitial.empty, 'registered MCP servers do not render the empty state');
assert(
  JSON.stringify(actionPickerTools) === JSON.stringify(['get_issue', 'search_issues']),
  'clicking a registered MCP server reveals its cataloged tools',
);
assert(capabilityAction.actionPanelVisible, 'Action Model renders its selected-tools summary');
assert(
  capabilityAction.connectedServer?.includes('GitHub recruiting server')
    && capabilityAction.connectedServer?.includes('search_issues')
    && capabilityAction.connectedServer?.includes('get_issue'),
  'the Action Model summary identifies the server and selected tools',
);
assert(!capabilityAction.secretInputPresent, 'Action Model does not ask for the server environment again');
assert(
  actionPickerEnvironmentReady?.includes('encrypted environment is ready'),
  'Action Model confirms the saved server environment is ready for backend execution',
);
assert(
  capabilityAction.serverReferencePersisted,
  'the challenge draft stores the stable server reference instead of connection values',
);
assert(
  capabilityAction.guidance?.includes('includes normal text generation'),
  'Action Model explains that text generation is included',
);
assert(
  JSON.stringify(capabilityText.selected) === JSON.stringify(['text']),
  'switching back leaves exactly one Text Generation mode selected',
);
assert(!capabilityText.actionPanelVisible, 'switching back hides action tools');
assert(!firstCandidateInvite.inviteAllVisible, 'bulk Invite All action is absent');
assert(firstCandidateInvite.rows.length === 1, 'the plus action immediately adds one candidate');
assert(
  firstCandidateInvite.rows[0].includes('first.candidate@example.com'),
  'candidate email is normalized before invitation',
);
assert(
  JSON.stringify(firstCandidateInvite.statuses) === JSON.stringify(['Invited']),
  'new candidate displays Invited status',
);
assert(
  candidateAfterRefresh.rows.some((row) => row.includes('first.candidate@example.com')),
  'invited candidate remains visible after page refresh',
);
assert(secondCandidateInvite.rows.length === 2, 'a later invite adds only the new candidate');
assert(
  JSON.stringify(invitationRequests) === JSON.stringify([
    ['first.candidate@example.com'],
    ['second.candidate@example.com'],
  ]),
  'every plus action sends exactly one candidate email',
);
assert(
  indexingRequests.length === 0,
  'candidate invitations never trigger indexing or runtime preparation',
);
assert(
  joinedCandidateStatus.statuses.includes('Joined'),
  'server status refresh displays Joined candidate state',
);
assert(
  joinedCandidateStatus.joinedDates.some((date) => date && date !== '—'),
  'joined candidate displays a joined timestamp',
);
assert(indexingBlocked.visible, 'indexing project displays a blocking loader');
assert(
  indexingBlocked.title === 'Preparing your project',
  'indexing blocker explains why the page is unavailable',
);
assert(
  indexingBlocked.message?.includes('candidate invitations will unlock automatically'),
  'indexing blocker explains that invitations remain unavailable',
);
assert(indexingBlocked.status?.includes('Preparation in progress'), 'project preparation progress is announced');
assert(indexingBlocked.modal === 'dialog', 'indexing blocker is exposed as a modal dialog');
assert(indexingBlocked.pageInert === true, 'project settings are inert during indexing');
assert(indexingBlocked.bodyOverflow === 'hidden', 'background scrolling is blocked during indexing');
assert(!indexingReleased.blockerVisible, 'indexing blocker clears after completion polling');
assert(indexingReleased.pageInert === false, 'project settings unlock after indexing completes');
assert(indexingReleased.heading === 'Project Indexing', 'the completed project page remains loaded');
assert(indexingReleased.bodyOverflow !== 'hidden', 'background scrolling is restored after indexing');
assert(removalDialog.message?.includes('cleared from 1 project'), 'removal confirmation reports cascade');
assert(cascadeState.skillCards === 0, 'removed skill leaves the library');
assert(cascadeState.projectA.skillIds.length === 0, 'removed skill is cleared from project assignments');
assert(
  cascadeState.projectA.mcpToolIds.length === 0,
  'runtime MCP tool selection is not duplicated into the browser-only assignment store',
);
assert(mobileSidebar.viewport[0] === 390 && mobileSidebar.viewport[1] === 844, 'mobile viewport');
assert(mobileSidebar.overflowY === 'auto', 'mobile sidebar navigation is scrollable');
assert(mobileSidebar.itemsWithinViewport, 'mobile sidebar items remain visible and clickable');
assert(!mobileSidebar.horizontalOverflow, 'mobile dashboard has no horizontal overflow');
assert(mobileLibrary.path === '/recruiter/mcp-tools', 'mobile MCP navigation');
assert(mobileLibrary.gridColumns.split(' ').length === 1, 'mobile resource grid is one column');
assert(!mobileLibrary.horizontalOverflow, 'mobile resource page has no horizontal overflow');
assert(mobileMcpForm.gridColumns.split(' ').length === 1, 'mobile MCP connection form stacks');
assert(mobileMcpForm.sectionCount === 2, 'mobile MCP workflow contains only connection and selection');
assert(mobileMcpForm.sectionsWithinViewport, 'mobile MCP sections stay within the viewport');
assert(mobileMcpForm.commandVisible, 'mobile MCP command selector remains visible');
assert(!mobileMcpForm.horizontalOverflow, 'mobile MCP form has no document overflow');
assert(mobileSettings.heading === 'Project Skills & MCP Tools', 'mobile project resources tab');
assert(mobileSettings.tabOverflowX === 'auto', 'mobile settings tabs can scroll');
assert(mobileSettings.tabsScrollable, 'mobile settings tabs expose horizontal scrolling');
assert(mobileSettings.resourceColumns.split(' ').length === 1, 'mobile project resources stack');
assert(!mobileSettings.horizontalOverflow, 'mobile project settings has no document overflow');
assert(mobileCandidates.desktopTableHidden, 'mobile candidates use responsive cards');
assert(mobileCandidates.cardCount === 2, 'mobile candidates preserve every invited candidate');
assert(
  mobileCandidates.actionFootersWithinViewport,
  'mobile candidate action footers remain inside the viewport',
);
assert(
  mobileCandidates.actionButtonsWithinViewport,
  'mobile candidate eye and trash actions remain inside the viewport',
);
assert(mobileCandidates.minimumActionSize, 'mobile candidate actions have accessible touch targets');
assert(!mobileCandidates.horizontalOverflow, 'mobile candidates have no document overflow');
assert(mobileSkillForm.gridColumns.split(' ').length === 1, 'mobile skill form uses one column');
assert(mobileSkillForm.archive === 'mutex-verification-skill.zip', 'mobile skill ZIP populates');
assert(mobileSkillForm.fileCount === 3, 'mobile skill file manifest populates');
assert(mobileSkillForm.zipWithinViewport, 'mobile ZIP control remains within the viewport');
assert(mobileSkillForm.filesWithinViewport, 'mobile file editor remains within the viewport');
assert(!mobileSkillForm.horizontalOverflow, 'mobile skill form has no document overflow');
assert(adminBrowserIdentity.faviconCount === 1, 'admin login has exactly one favicon candidate');
assert(
  adminBrowserIdentity.favicon === desktopDashboard.favicon,
  'admin and recruiter routes use the exact same fingerprinted favicon URL',
);
assert(adminBrowserIdentity.title === desktopDashboard.title, 'admin and recruiter use the same title');

console.log(JSON.stringify({
  desktopDashboard,
  legacyMcpMigration,
  recruiterFaviconSha256,
  expectedFaviconSha256,
  skillAutopopulated,
  slugNameSync,
  skillEditPersisted,
  skillEdited,
  mcpSecretMasking,
  mcpDiscovery,
  mcpSelection,
  mcpSaved,
  mcpEditState,
  projectASelected,
  projectBUnselected,
  projectARestored,
  capabilityInitial,
  capabilityAction,
  capabilityText,
  indexingBlocked,
  indexingReleased,
  removalDialog,
  cascadeState,
  mobileSidebar,
  mobileLibrary,
  mobileMcpForm,
  mobileSettings,
  mobileCandidates,
  mobileSkillForm,
  adminBrowserIdentity,
  screenshots: [
    '/private/tmp/mutex-skill-zip-form-desktop.png',
    '/private/tmp/mutex-mcp-tool-form-desktop.png',
    '/private/tmp/mutex-recruiter-resources-desktop.png',
    '/private/tmp/mutex-recruiter-resources-mobile.png',
    '/private/tmp/mutex-mcp-tool-form-mobile.png',
    '/private/tmp/mutex-skill-zip-form-mobile.png',
    '/private/tmp/mutex-capability-action-mode.png',
    '/private/tmp/mutex-project-indexing-blocker.png',
    '/private/tmp/mutex-project-candidates-mobile.png',
  ],
}, null, 2));

socket.close();
