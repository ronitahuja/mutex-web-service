import {
  normalizeLlmCapabilities,
  type LlmCapability,
} from './llmCapabilities';

export interface LlmProviderDraft {
  credentials: Record<string, string>;
  model: string;
  customModel: string;
  capabilities: LlmCapability[];
  inputTokenLimit: number;
  outputTokenLimit: number;
  systemPrompt: string;
  mcpConfig: string;
  mcpServerId: string;
  allowedTools: string[];
  skillArchiveKey: string;
}

export interface LlmCredentialDraftState {
  activeProvider: string;
  providers: Record<string, LlmProviderDraft>;
}

const STORAGE_PREFIX = 'mutex-llm-credential-drafts:';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const withoutMcpSecrets = (
  draftState: LlmCredentialDraftState,
): LlmCredentialDraftState => ({
  ...draftState,
  providers: Object.fromEntries(
    Object.entries(draftState.providers).map(([provider, draft]) => [
      provider,
      {
        ...draft,
        mcpConfig: '',
      },
    ]),
  ),
});

export const loadLlmCredentialDrafts = (
  scope: string,
): LlmCredentialDraftState | null => {
  try {
    const rawDraft = sessionStorage.getItem(`${STORAGE_PREFIX}${scope}`);
    if (!rawDraft) {
      return null;
    }

    const parsed: unknown = JSON.parse(rawDraft);
    if (
      !isRecord(parsed)
      || typeof parsed.activeProvider !== 'string'
      || !isRecord(parsed.providers)
    ) {
      return null;
    }

    const providers = Object.entries(parsed.providers).reduce<
      Record<string, LlmProviderDraft>
    >((drafts, [provider, rawProviderDraft]) => {
      if (!isRecord(rawProviderDraft)) {
        return drafts;
      }

      const rawCredentials = isRecord(rawProviderDraft.credentials)
        ? rawProviderDraft.credentials
        : {};
      const credentials = Object.entries(rawCredentials).reduce<
        Record<string, string>
      >((values, [key, value]) => {
        if (typeof value === 'string') {
          values[key] = value;
        }
        return values;
      }, {});
      const capabilities = normalizeLlmCapabilities(
        Array.isArray(rawProviderDraft.capabilities)
          ? rawProviderDraft.capabilities.filter(
              (value): value is string => typeof value === 'string',
            )
          : undefined,
      );
      const inputTokenLimit =
        typeof rawProviderDraft.inputTokenLimit === 'number'
        && Number.isFinite(rawProviderDraft.inputTokenLimit)
        && rawProviderDraft.inputTokenLimit > 0
          ? rawProviderDraft.inputTokenLimit
          : 32768;
      const outputTokenLimit =
        typeof rawProviderDraft.outputTokenLimit === 'number'
        && Number.isFinite(rawProviderDraft.outputTokenLimit)
        && rawProviderDraft.outputTokenLimit > 0
          ? rawProviderDraft.outputTokenLimit
          : 4096;
      const allowedTools = Array.isArray(rawProviderDraft.allowedTools)
        ? rawProviderDraft.allowedTools.filter(
            (value): value is string => typeof value === 'string',
          )
        : [];

      drafts[provider] = {
        credentials,
        model: typeof rawProviderDraft.model === 'string'
          ? rawProviderDraft.model
          : '',
        customModel: typeof rawProviderDraft.customModel === 'string'
          ? rawProviderDraft.customModel
          : '',
        capabilities,
        inputTokenLimit,
        outputTokenLimit,
        systemPrompt: typeof rawProviderDraft.systemPrompt === 'string'
          ? rawProviderDraft.systemPrompt
          : '',
        // Legacy raw MCP configurations are never restored from browser
        // storage. The registered server ID is safe to retain.
        mcpConfig: '',
        mcpServerId: typeof rawProviderDraft.mcpServerId === 'string'
          ? rawProviderDraft.mcpServerId
          : '',
        allowedTools,
        skillArchiveKey: typeof rawProviderDraft.skillArchiveKey === 'string'
          ? rawProviderDraft.skillArchiveKey
          : '',
      };
      return drafts;
    }, {});

    const draftState = {
      activeProvider: parsed.activeProvider,
      providers,
    };
    sessionStorage.setItem(
      `${STORAGE_PREFIX}${scope}`,
      JSON.stringify(withoutMcpSecrets(draftState)),
    );
    return draftState;
  } catch {
    return null;
  }
};

export const saveLlmCredentialDrafts = (
  scope: string,
  draftState: LlmCredentialDraftState,
) => {
  try {
    sessionStorage.setItem(
      `${STORAGE_PREFIX}${scope}`,
      JSON.stringify(withoutMcpSecrets(draftState)),
    );
  } catch {
    // A blocked or full session store must not prevent AI settings from working.
  }
};

export const clearLlmCredentialDrafts = () => {
  try {
    Object.keys(sessionStorage)
      .filter(key => key.startsWith(STORAGE_PREFIX))
      .forEach(key => sessionStorage.removeItem(key));
  } catch {
    // Storage can be unavailable in privacy-restricted browser contexts.
  }
};
