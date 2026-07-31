import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import toast from 'react-hot-toast';
import axios from 'axios';
import {
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Search,
  Upload,
  Wrench,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { recruiterService } from '../services/recruiterService';
import type { RecruiterResource } from '../store/recruiterResourcesStore';
import {
  loadLlmCredentialDrafts,
  saveLlmCredentialDrafts,
  type LlmCredentialDraftState,
  type LlmProviderDraft,
} from '../utils/llmCredentialDrafts';
import {
  normalizeLlmCapabilities,
  type LlmCapability,
} from '../utils/llmCapabilities';
import {
  McpToolSelectionModal,
} from './McpToolSelectionModal';
import {
  groupRegisteredMcpServers,
  mcpRegistryToResources,
  resolveRegisteredMcpServer,
} from '../utils/mcpServers';

interface LlmConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: LLMConfig) => Promise<void>;
  initialConfig?: LLMConfig;
  draftScope?: string;
  canUploadSkills?: boolean;
  mode?: 'add' | 'edit';
}

export interface LLMConfig {
  provider: string;
  model: string;
  credentials: Record<string, string>;
  capabilities: LlmCapability[];
  inputTokenLimit: number;
  outputTokenLimit: number;
  systemPrompt: string;
  mcpConfig: string;
  mcpServerId: string;
  allowedTools: string[];
  skillArchiveKey?: string;
  skillFile?: File;
  credentialConfigured?: boolean;
  toolConnectionConfigured?: boolean;
}

interface ModelOption {
  id: string;
  inputTokenLimit: number;
  outputTokenLimit: number;
}

interface TokenBudgetFieldProps {
  id: string;
  label: string;
  description: string;
  value: number;
  maximum: number;
  onChange: (value: number) => void;
}

const DEFAULT_INPUT_TOKEN_LIMIT = 131072;
const DEFAULT_OUTPUT_TOKEN_LIMIT = 16384;
const MAX_SYSTEM_PROMPT_LENGTH = 8000;

const TokenBudgetField: React.FC<TokenBudgetFieldProps> = ({
  id,
  label,
  description,
  value,
  maximum,
  onChange,
}) => {
  const [draftValue, setDraftValue] = useState(String(value));
  const [isFocused, setIsFocused] = useState(false);
  const displayedValue = isFocused ? draftValue : String(value);
  const parsedValue = Number.parseInt(displayedValue, 10);
  const isOutOfRange = displayedValue.length > 0
    && (
      !Number.isFinite(parsedValue)
      || parsedValue < 1
      || parsedValue > maximum
    );
  const descriptionId = `${id}-description`;
  const validationId = `${id}-validation`;

  const commitValue = () => {
    const parsedDraftValue = Number.parseInt(draftValue, 10);
    const nextValue = Number.isFinite(parsedDraftValue)
      ? Math.min(maximum, Math.max(1, parsedDraftValue))
      : value;
    setDraftValue(String(nextValue));
    onChange(nextValue);
  };

  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label
        htmlFor={id}
        className="text-sm font-semibold text-gray-900"
      >
        {label}
      </label>
      <div
        className={`flex min-h-12 items-center rounded-xl border bg-white px-3 transition ${
          isOutOfRange
            ? 'border-red-500 ring-2 ring-red-100'
            : 'border-gray-300 focus-within:border-orange-500 focus-within:ring-2 focus-within:ring-orange-100'
        }`}
      >
        <input
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={displayedValue}
          aria-describedby={`${descriptionId} ${validationId}`}
          aria-invalid={isOutOfRange}
          onFocus={(event) => {
            setDraftValue(String(value));
            setIsFocused(true);
            event.currentTarget.select();
          }}
          onBlur={() => {
            setIsFocused(false);
            commitValue();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            }
          }}
          onChange={(event) => {
            const nextDraftValue = event.target.value.replace(/\D/g, '');
            setDraftValue(nextDraftValue);

            if (!nextDraftValue) {
              return;
            }

            const nextValue = Number.parseInt(nextDraftValue, 10);
            if (Number.isFinite(nextValue)) {
              onChange(Math.min(maximum, Math.max(1, nextValue)));
            }
          }}
          className="min-w-0 flex-1 border-0 bg-transparent py-2.5 text-base font-medium text-gray-900 outline-none"
        />
        <span
          className="shrink-0 border-l border-gray-200 pl-3 text-xs font-semibold uppercase tracking-wide text-gray-500"
          aria-hidden="true"
        >
          tokens
        </span>
      </div>
      <p id={descriptionId} className="text-xs leading-5 text-gray-600">
        {description}
      </p>
      <p
        id={validationId}
        className={`text-xs font-medium ${
          isOutOfRange ? 'text-red-600' : 'text-gray-500'
        }`}
      >
        {isOutOfRange
          ? `Enter a value from 1 to ${maximum.toLocaleString()}.`
          : `Selected model allows up to ${maximum.toLocaleString()} tokens.`}
      </p>
    </div>
  );
};

const PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    fields: [{ key: 'apiKey', label: 'API Key', type: 'password' as const, placeholder: 'sk-...' }],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    fields: [{ key: 'apiKey', label: 'API Key', type: 'password' as const, placeholder: 'sk-or-v1-...' }],
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    fields: [{ key: 'apiKey', label: 'API Key', type: 'password' as const, placeholder: 'sk-ant-...' }],
  },
  {
    id: 'google',
    name: 'Google Gemini',
    fields: [{ key: 'apiKey', label: 'API Key', type: 'password' as const, placeholder: 'AIza...' }],
  },
  {
    id: 'custom',
    name: 'Custom',
    fields: [
      { key: 'endpoint', label: 'Endpoint URL', type: 'text' as const, placeholder: 'https://...' },
      { key: 'apiKey', label: 'API Key', type: 'password' as const, placeholder: 'API key...' },
      { key: 'secretKey', label: 'Secret Key', type: 'password' as const, placeholder: 'Secret key...' },
    ],
  },
];

const CAPABILITY_OPTIONS: {
  id: LlmCapability;
  label: string;
  description: string;
}[] = [
  {
    id: 'text',
    label: 'Text Generation',
    description: 'Chat responses without MCP tools.',
  },
  {
    id: 'action',
    label: 'Action Model',
    description: 'Text responses with explicitly selected MCP tools.',
  },
];

const createProviderDraft = (initialConfig?: LLMConfig): LlmProviderDraft => ({
  credentials: initialConfig?.credentials || {},
  model: initialConfig?.model || '',
  customModel: initialConfig?.provider === 'custom' ? initialConfig.model : '',
  capabilities: normalizeLlmCapabilities(initialConfig?.capabilities),
  inputTokenLimit:
    initialConfig?.inputTokenLimit || DEFAULT_INPUT_TOKEN_LIMIT,
  outputTokenLimit:
    initialConfig?.outputTokenLimit || DEFAULT_OUTPUT_TOKEN_LIMIT,
  systemPrompt: initialConfig?.systemPrompt || '',
  mcpConfig: initialConfig?.mcpConfig || '',
  mcpServerId: initialConfig?.mcpServerId || '',
  allowedTools: initialConfig?.allowedTools || [],
  skillArchiveKey: initialConfig?.skillArchiveKey || '',
});

const createInitialDraftState = (
  draftScope: string,
  initialConfig?: LLMConfig,
): LlmCredentialDraftState => {
  const storedState = loadLlmCredentialDrafts(draftScope);
  const fallbackProvider = initialConfig?.provider || 'openai';
  const activeProvider = PROVIDERS.some(option =>
    option.id === storedState?.activeProvider
  )
    ? storedState!.activeProvider
    : fallbackProvider;
  const providers = { ...(storedState?.providers || {}) };

  if (!providers[fallbackProvider]) {
    providers[fallbackProvider] = createProviderDraft(initialConfig);
  } else if (initialConfig?.credentials) {
    providers[fallbackProvider] = {
      ...providers[fallbackProvider],
      systemPrompt:
        providers[fallbackProvider].systemPrompt
        || initialConfig.systemPrompt
        || '',
      credentials: {
        ...providers[fallbackProvider].credentials,
        ...initialConfig.credentials,
      },
    };
  }
  if (!providers[activeProvider]) {
    providers[activeProvider] = createProviderDraft();
  }

  return { activeProvider, providers };
};

export const LlmConfigModal: React.FC<LlmConfigModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialConfig,
  draftScope = 'default',
  canUploadSkills = true,
  mode = 'add',
}) => {
  const navigate = useNavigate();
  const [registeredMcpResources, setRegisteredMcpResources] = useState<
    RecruiterResource[]
  >([]);
  const [draftState, setDraftState] = useState<LlmCredentialDraftState>(
    () => createInitialDraftState(draftScope, initialConfig)
  );
  const provider = draftState.activeProvider;
  const providerDraft =
    draftState.providers[provider] || createProviderDraft();
  const {
    credentials,
    model,
    customModel,
    capabilities,
    inputTokenLimit,
    outputTokenLimit,
    systemPrompt,
    mcpConfig,
    mcpServerId,
    allowedTools,
    skillArchiveKey,
  } = providerDraft;
  const selectedProvider = PROVIDERS.find((p) => p.id === provider)!;
  const [availableModels, setAvailableModels] = useState<ModelOption[]>([]);
  
  const selectedModel = availableModels.find(option => option.id === model);
  const inputLimitMax =
    selectedModel?.inputTokenLimit
    || Math.max(DEFAULT_INPUT_TOKEN_LIMIT, inputTokenLimit);
  const outputLimitMax =
    selectedModel?.outputTokenLimit
    || Math.max(DEFAULT_OUTPUT_TOKEN_LIMIT, outputTokenLimit);
  const effectiveInputLimit = Math.min(inputTokenLimit, inputLimitMax);
  const effectiveOutputLimit = Math.min(outputTokenLimit, outputLimitMax);
  const actionEnabled = capabilities.includes('action');
  const canReuseStoredCredential = Boolean(
    mode === 'edit'
    && initialConfig?.credentialConfigured
    && provider === initialConfig.provider
  );
  const canReuseStoredToolConnection = Boolean(
    mode === 'edit'
    && initialConfig?.toolConnectionConfigured
    && provider === initialConfig.provider
  );

  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [modelFetchError, setModelFetchError] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [visibleSecretFields, setVisibleSecretFields] = useState<Set<string>>(
    () => new Set()
  );
  const [isMcpToolModalOpen, setIsMcpToolModalOpen] = useState(false);
  const [skillFile, setSkillFile] = useState<File | undefined>();
  const supportsSecureTextMasking =
    typeof CSS !== 'undefined'
    && CSS.supports('-webkit-text-security', 'disc');
  const registeredMcpServers = useMemo(
    () => groupRegisteredMcpServers(registeredMcpResources),
    [registeredMcpResources],
  );
  const selectedMcpServer = useMemo(
    () => resolveRegisteredMcpServer(
      registeredMcpServers,
      mcpServerId,
      mcpConfig,
      allowedTools,
    ),
    [
      allowedTools,
      mcpConfig,
      mcpServerId,
      registeredMcpServers,
    ],
  );
  const modelDropdownRef = useRef<HTMLDivElement>(null);
  const modelSearchInputRef = useRef<HTMLInputElement>(null);
  const filteredModels = useMemo(() => {
    const normalizedSearch = modelSearch.trim().toLowerCase();
    if (!normalizedSearch) {
      return availableModels;
    }
    return availableModels.filter(option =>
      option.id.toLowerCase().includes(normalizedSearch)
    );
  }, [availableModels, modelSearch]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    recruiterService.getMcpServers()
      .then(servers => {
        if (!cancelled) {
          setRegisteredMcpResources(mcpRegistryToResources(servers));
        }
      })
      .catch(() => {
        if (!cancelled) setRegisteredMcpResources([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  const updateProviderDraft = (updates: Partial<LlmProviderDraft>) => {
    setDraftState(current => {
      const currentProvider = current.activeProvider;
      const nextState: LlmCredentialDraftState = {
        ...current,
        providers: {
          ...current.providers,
          [currentProvider]: {
            ...(current.providers[currentProvider] || createProviderDraft()),
            ...updates,
          },
        },
      };
      saveLlmCredentialDrafts(draftScope, nextState);
      return nextState;
    });
  };

  useEffect(() => {
    if (!isModelDropdownOpen) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        modelDropdownRef.current
        && !modelDropdownRef.current.contains(event.target as Node)
      ) {
        setIsModelDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    modelSearchInputRef.current?.focus();
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isModelDropdownOpen]);

  // Auto-fetch models when apiKey changes (debounced)
  useEffect(() => {
    if (provider === 'custom') {
      return;
    }
    
    const apiKey = credentials['apiKey']?.trim();
    const endpoint = credentials['endpoint'];
    
    if (!apiKey) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setFetchingModels(true);
      setModelFetchError('');
      try {
        const fetchedModels = await recruiterService.fetchLlmModels(provider, apiKey, endpoint);
        if (cancelled) {
          return;
        }
        if (fetchedModels && fetchedModels.length > 0) {
          setAvailableModels(fetchedModels);
          setModelFetchError('');
        } else {
          setAvailableModels([]);
          setModelFetchError('No models were returned for this API key.');
          setIsModelDropdownOpen(false);
          setModelSearch('');
        }
      } catch (error: unknown) {
        if (cancelled) {
          return;
        }
        // Soft fail without toast to avoid annoying the user while typing
        setAvailableModels([]);
        const message = axios.isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message
          : null;
        setModelFetchError(
          message || 'Models could not be loaded automatically. Use Test Connection to retry.'
        );
        setIsModelDropdownOpen(false);
        setModelSearch('');
      } finally {
        if (!cancelled) {
          setFetchingModels(false);
        }
      }
    }, 800); // 800ms debounce

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [credentials, provider]);

  const handleProviderChange = (id: string) => {
    setDraftState(current => {
      const nextState: LlmCredentialDraftState = {
        activeProvider: id,
        providers: {
          ...current.providers,
          [id]: current.providers[id] || createProviderDraft(),
        },
      };
      saveLlmCredentialDrafts(draftScope, nextState);
      return nextState;
    });
    setAvailableModels([]);
    setModelSearch('');
    setIsModelDropdownOpen(false);
    setModelFetchError('');
    setVisibleSecretFields(new Set());
  };

  const handleModelChange = (nextModel: string) => {
    const nextModelOption = availableModels.find(option => option.id === nextModel);
    updateProviderDraft({
      model: nextModel,
      inputTokenLimit: nextModelOption
        ? nextModelOption.inputTokenLimit
        : inputTokenLimit,
      outputTokenLimit: nextModelOption
        ? nextModelOption.outputTokenLimit
        : outputTokenLimit,
    });
    setModelSearch('');
    setIsModelDropdownOpen(false);
  };

  const handleSave = async () => {
    const finalModel = provider === 'custom' ? customModel : model;
    const effectiveMcpConfig = mcpConfig.trim()
      ? mcpConfig
      : '';
    if (!credentials.apiKey?.trim() && !canReuseStoredCredential) {
      toast.error('Please enter an API key');
      return;
    }
    if (!finalModel) {
      toast.error('Please select a model');
      return;
    }
    const keepsStoredModel = canReuseStoredCredential
      && finalModel === initialConfig?.model;
    if (
      provider !== 'custom'
      && !keepsStoredModel
      && !availableModels.some(option => option.id === finalModel)
    ) {
      toast.error('Please select a model from the available models');
      return;
    }
    if (effectiveInputLimit <= 0 || effectiveOutputLimit <= 0) {
      toast.error('Input and output token limits must be greater than zero');
      return;
    }
    if (
      actionEnabled
      && !mcpServerId
      && !effectiveMcpConfig.trim()
      && !canReuseStoredToolConnection
    ) {
      toast.error('Choose an MCP server and at least one action tool');
      setIsMcpToolModalOpen(true);
      return;
    }
    if (actionEnabled && allowedTools.length === 0) {
      toast.error('Select at least one action tool');
      setIsMcpToolModalOpen(true);
      return;
    }
    setLoading(true);
    try {
      await onSave({
        provider,
        model: finalModel,
        credentials,
        capabilities,
        inputTokenLimit: effectiveInputLimit,
        outputTokenLimit: effectiveOutputLimit,
        systemPrompt: systemPrompt.trim(),
        mcpConfig: effectiveMcpConfig,
        mcpServerId,
        allowedTools,
        skillArchiveKey,
        skillFile,
      });
      setVisibleSecretFields(new Set());
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    const apiKey = credentials.apiKey?.trim();
    if (!apiKey) {
      toast.error('Please enter an API key');
      return;
    }
    if (provider === 'custom') {
      toast.error('Connection testing is not available for custom providers');
      return;
    }

    setTestLoading(true);
    setModelFetchError('');
    try {
      const fetchedModels = await recruiterService.fetchLlmModels(
        provider,
        apiKey,
        credentials.endpoint,
      );
      setAvailableModels(fetchedModels);
      if (fetchedModels.length === 0) {
        setModelFetchError('No models were returned for this API key.');
        setIsModelDropdownOpen(false);
        setModelSearch('');
      } else {
        setModelFetchError('');
      }
      toast.success(`Connected. ${fetchedModels.length} models available.`);
    } catch (error: unknown) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : null;
      setModelFetchError(
        message || `Could not connect to ${selectedProvider.name}`
      );
      toast.error(message || `Could not connect to ${selectedProvider.name}`);
    } finally {
      setTestLoading(false);
    }
  };

  const handleClose = () => {
    if (isMcpToolModalOpen) {
      setIsMcpToolModalOpen(false);
      return;
    }
    setVisibleSecretFields(new Set());
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={mode === 'edit' ? 'Edit AI model' : 'Add AI model'}
      size="lg"
    >
      <div className="flex flex-col gap-6 p-1 text-sm text-gray-700">
        
        {/* Provider */}
        <div className="flex flex-col gap-2">
          <label className="font-semibold text-gray-900">Provider</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {PROVIDERS.map((p) => {
              const isActive = provider === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleProviderChange(p.id)}
                  className={`relative flex items-center justify-center p-2 text-xs font-medium border rounded-md transition-all duration-200 ${
                    isActive 
                      ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-sm' 
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Credentials */}
        <div className="flex flex-col gap-3">
          <label className="font-semibold text-gray-900">Credentials</label>
          {selectedProvider.fields.map((field) => {
            const secretFieldId = `${provider}:${field.key}`;
            const isSecretVisible = visibleSecretFields.has(secretFieldId);
            const isSecretField = field.type === 'password';
            const useMaskedTextField =
              isSecretField
              && !isSecretVisible
              && supportsSecureTextMasking;

            return (
              <Input
                key={field.key}
                label={field.label}
                type={
                  isSecretField
                    ? (isSecretVisible || useMaskedTextField ? 'text' : 'password')
                    : field.type
                }
                name={`llm-${provider}-${field.key}`}
                autoComplete={isSecretField ? 'off' : undefined}
                autoCapitalize="none"
                spellCheck={false}
                data-form-type={isSecretField ? 'other' : undefined}
                data-1p-ignore={isSecretField ? 'true' : undefined}
                data-lpignore={isSecretField ? 'true' : undefined}
                data-bwignore={isSecretField ? 'true' : undefined}
                placeholder={field.placeholder}
                value={credentials[field.key] || ''}
                className={useMaskedTextField ? 'llm-secret-input--masked' : ''}
                onChange={(event) => {
                  if (field.key === 'apiKey') {
                    setModelFetchError('');
                  }
                  updateProviderDraft({
                    credentials: {
                      ...credentials,
                      [field.key]: event.target.value,
                    },
                  });
                }}
                rightIcon={isSecretField ? (
                  <button
                    type="button"
                    onClick={() => setVisibleSecretFields(current => {
                      const next = new Set(current);
                      if (next.has(secretFieldId)) {
                        next.delete(secretFieldId);
                      } else {
                        next.add(secretFieldId);
                      }
                      return next;
                    })}
                    onMouseDown={(event) => event.preventDefault()}
                    className="rounded text-gray-400 transition-colors hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-1"
                    aria-label={`${isSecretVisible ? 'Hide' : 'Show'} ${field.label}`}
                    aria-pressed={isSecretVisible}
                    title={`${isSecretVisible ? 'Hide' : 'Show'} ${field.label}`}
                  >
                    {isSecretVisible
                      ? <EyeOff size={17} aria-hidden="true" />
                      : <Eye size={17} aria-hidden="true" />}
                  </button>
                ) : undefined}
              />
            );
          })}
          {!canReuseStoredCredential && (
            <p className="-mt-2 text-xs text-gray-500">
              Credential drafts survive refreshes in this tab and are cleared when you sign out.
            </p>
          )}
        </div>

        {/* Model */}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between items-end">
            <label className="font-semibold text-gray-900">Model</label>
            {fetchingModels && (
              <span className="text-xs text-gray-500 italic">Fetching models...</span>
            )}
          </div>
          {provider === 'custom' ? (
            <Input
              placeholder="Enter model name..."
              value={customModel}
              onChange={(event) => updateProviderDraft({
                customModel: event.target.value,
              })}
            />
          ) : (
            <div ref={modelDropdownRef} className="relative">
              <button
                id="llm-model-picker"
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded-md border border-gray-300 bg-white px-3 py-2 text-left shadow-sm transition-colors focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400"
                onClick={() => {
                  setModelSearch('');
                  setIsModelDropdownOpen(current => !current);
                }}
                disabled={availableModels.length === 0}
                aria-haspopup="listbox"
                aria-expanded={isModelDropdownOpen}
                aria-controls="llm-model-options"
              >
                <span className={`min-w-0 flex-1 truncate ${model ? 'text-gray-900' : 'text-gray-500'}`}>
                  {model || (credentials.apiKey ? 'Select a model...' : 'Enter API Key first...')}
                </span>
                <ChevronDown
                  size={16}
                  className={`shrink-0 text-gray-500 transition-transform ${
                    isModelDropdownOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {isModelDropdownOpen && (
                <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-md border border-gray-200 bg-white shadow-lg">
                  <div className="border-b border-gray-100 p-2">
                    <div className="relative">
                      <Search
                        size={15}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        aria-hidden="true"
                      />
                      <input
                        ref={modelSearchInputRef}
                        type="search"
                        value={modelSearch}
                        onChange={(event) => setModelSearch(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') {
                            event.stopPropagation();
                            setIsModelDropdownOpen(false);
                          } else if (event.key === 'Enter' && filteredModels.length === 1) {
                            event.preventDefault();
                            handleModelChange(filteredModels[0].id);
                          }
                        }}
                        placeholder="Search models..."
                        className="w-full rounded-md border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 outline-none placeholder:text-gray-400 focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                        aria-label="Search available models"
                      />
                    </div>
                  </div>

                  <div
                    id="llm-model-options"
                    role="listbox"
                    aria-label="Available models"
                    className="max-h-60 overflow-y-auto p-1"
                  >
                    {filteredModels.length > 0 ? (
                      filteredModels.map(option => {
                        const isSelected = option.id === model;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            title={option.id}
                            onClick={() => handleModelChange(option.id)}
                            className={`flex w-full items-center gap-2 rounded px-2.5 py-2 text-left text-sm transition-colors ${
                              isSelected
                                ? 'bg-orange-50 text-orange-700'
                                : 'text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            <span className="min-w-0 flex-1 truncate">{option.id}</span>
                            {isSelected && (
                              <Check
                                size={15}
                                className="shrink-0 text-orange-600"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })
                    ) : (
                      <div className="px-3 py-6 text-center text-sm text-gray-500">
                        No models match “{modelSearch.trim()}”
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
          {modelFetchError && provider !== 'custom' && (
            <p className="text-xs text-red-600" role="status">
              {modelFetchError}
            </p>
          )}
          {canReuseStoredCredential
            && !credentials.apiKey?.trim()
            && availableModels.length === 0
            && (
              <p className="text-xs text-gray-500">
                The current model will be preserved. Enter a replacement API
                key to load and select a different model.
              </p>
            )}
        </div>

        {/* Capabilities */}
        <div className="flex flex-col gap-2">
          <label className="font-semibold text-gray-900">Model mode</label>
          <div
            className="grid gap-3 sm:grid-cols-2"
            role="radiogroup"
            aria-label="Model capability"
          >
            {CAPABILITY_OPTIONS.map((cap) => (
              <label
                key={cap.id}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                  capabilities[0] === cap.id
                    ? 'border-orange-400 bg-orange-50'
                    : 'border-gray-200 bg-white hover:border-orange-200'
                }`}
              >
                <input
                  type="radio"
                  name={`llm-capability-${provider}`}
                  value={cap.id}
                  className="mt-0.5 h-4 w-4 accent-orange-500 focus:ring-orange-500"
                  checked={capabilities[0] === cap.id}
                  onChange={() => {
                    updateProviderDraft({ capabilities: [cap.id] });
                    if (cap.id === 'action') {
                      setIsMcpToolModalOpen(true);
                    }
                  }}
                />
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="font-medium text-gray-800">{cap.label}</span>
                  <span className="text-xs leading-5 text-gray-500">
                    {cap.description}
                  </span>
                </span>
              </label>
            ))}
          </div>
          <p className="text-xs text-gray-500">
            Choose one mode. Action Model includes normal text generation.
          </p>
        </div>

        <section
          className="flex flex-col gap-2 rounded-xl border border-gray-200 bg-gray-50/70 p-4"
          aria-labelledby="system-prompt-title"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <label
                id="system-prompt-title"
                htmlFor="llm-system-prompt"
                className="font-semibold text-gray-900"
              >
                System prompt
              </label>
              <p
                id="system-prompt-description"
                className="mt-1 text-xs leading-5 text-gray-600"
              >
                Add challenge-specific behavior and guardrails. These
                instructions are sent as part of the system message on every
                candidate AI request and are never shown in candidate model
                settings.
              </p>
            </div>
            <span
              className="shrink-0 text-xs tabular-nums text-gray-500"
              aria-live="polite"
            >
              {systemPrompt.length.toLocaleString()}
              {' / '}
              {MAX_SYSTEM_PROMPT_LENGTH.toLocaleString()}
            </span>
          </div>
          <textarea
            id="llm-system-prompt"
            value={systemPrompt}
            maxLength={MAX_SYSTEM_PROMPT_LENGTH}
            rows={7}
            aria-describedby="system-prompt-description system-prompt-security"
            placeholder={'Example:\n- Guide the candidate with hints before giving a complete solution.\n- Keep answers focused on this challenge and its codebase.'}
            className="llm-system-prompt-field"
            onChange={(event) => updateProviderDraft({
              systemPrompt: event.target.value,
            })}
          />
          <p
            id="system-prompt-security"
            className="text-xs leading-5 text-gray-500"
          >
            Mutex confidentiality and secret-protection rules always remain
            higher priority than recruiter instructions.
          </p>
        </section>

        {actionEnabled && (
          <div className="llm-action-tools">
            <div className="llm-action-tools-heading">
              <span aria-hidden="true"><Wrench size={17} /></span>
              <div>
                <strong>Action tools</strong>
                <p>
                  Only explicitly selected tools are available to this model.
                </p>
              </div>
              <span className="llm-action-tools-count">
                {allowedTools.length} selected
              </span>
            </div>
            <div className="llm-action-tools-summary">
              <div>
                <span>Connected server</span>
                <strong>
                  {selectedMcpServer?.label
                    || (canReuseStoredToolConnection
                      ? 'Saved MCP connection'
                      : 'No server selected')}
                </strong>
                <small>
                  {allowedTools.length > 0
                    ? allowedTools.join(', ')
                    : 'Choose a registered server and at least one tool.'}
                </small>
              </div>
              <Button
                variant="ghost"
                onClick={() => setIsMcpToolModalOpen(true)}
                disabled={loading}
              >
                {allowedTools.length > 0 ? 'Change tools' : 'Choose tools'}
              </Button>
            </div>
          </div>
        )}

        <section
          className="rounded-xl border border-gray-200 bg-gray-50/70 p-4"
          aria-labelledby="candidate-session-budget-title"
        >
          <div className="mb-4">
            <h3
              id="candidate-session-budget-title"
              className="text-sm font-semibold text-gray-900"
            >
              Candidate session token budget
            </h3>
            <p className="mt-1 text-sm leading-5 text-gray-600">
              Set the total AI usage available to each candidate during one
              challenge attempt. Type the exact token amount you want to allow.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <TokenBudgetField
              id="input-token-limit"
              label="AI input budget"
              description="Covers all prompts and context sent to the model across the candidate’s session."
              value={effectiveInputLimit}
              maximum={inputLimitMax}
              onChange={(value) => updateProviderDraft({
                inputTokenLimit: value,
              })}
            />
            <TokenBudgetField
              id="output-token-limit"
              label="AI response budget"
              description="Covers all model responses returned to the candidate across the session."
              value={effectiveOutputLimit}
              maximum={outputLimitMax}
              onChange={(value) => updateProviderDraft({
                outputTokenLimit: value,
              })}
            />
          </div>
        </section>

        <div className="flex flex-col gap-2">
          <label htmlFor="skills-config" className="font-semibold text-gray-900">
            Skills configuration
          </label>
          <label
            htmlFor="skills-config"
            className={`flex items-center justify-between gap-3 rounded-md border border-dashed border-gray-300 bg-gray-50 px-3 py-3 transition-colors ${
              canUploadSkills
                ? 'cursor-pointer hover:border-orange-400 hover:bg-orange-50/30'
                : 'cursor-not-allowed opacity-60'
            }`}
          >
            <span className="min-w-0">
              <span className="block truncate font-medium text-gray-700">
                {skillFile?.name
                  || (skillArchiveKey ? 'Existing skills ZIP' : 'Choose a skills ZIP')}
              </span>
              <span className="block text-xs text-gray-500">
                {canUploadSkills
                  ? 'Markdown, MDC, and text files in the ZIP are added to the AI instructions.'
                  : 'Save the challenge first, then add its skills ZIP.'}
              </span>
            </span>
            <Upload size={17} className="shrink-0 text-orange-600" aria-hidden="true" />
          </label>
          <input
            id="skills-config"
            type="file"
            accept=".zip,application/zip"
            className="sr-only"
            disabled={!canUploadSkills}
            onChange={(event) => setSkillFile(event.target.files?.[0])}
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-gray-100">
          <Button variant="ghost" onClick={handleTestConnection} loading={testLoading} disabled={loading}>
            Test Connection
          </Button>
          <Button variant="primary" onClick={handleSave} loading={loading} disabled={testLoading}>
            {mode === 'edit' ? 'Update model' : 'Add model'}
          </Button>
        </div>
        
      </div>

      {isMcpToolModalOpen && (
        <McpToolSelectionModal
          isOpen
          resources={registeredMcpResources}
          currentMcpServerId={mcpServerId}
          currentMcpConfig={mcpConfig}
          currentAllowedTools={allowedTools}
          onClose={() => setIsMcpToolModalOpen(false)}
          onManageServers={() => {
            setIsMcpToolModalOpen(false);
            navigate('/recruiter/mcp-tools');
          }}
          onConfirm={selection => {
            updateProviderDraft({
              mcpConfig: '',
              mcpServerId: selection.mcpServerId,
              allowedTools: selection.allowedTools,
            });
            setIsMcpToolModalOpen(false);
            toast.success(
              `${selection.allowedTools.length} tool${
                selection.allowedTools.length === 1 ? '' : 's'
              } selected from ${selection.serverLabel}.`,
            );
          }}
        />
      )}
    </Modal>
  );
};
