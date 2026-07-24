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
import { recruiterService } from '../services/recruiterService';
import {
  loadLlmCredentialDrafts,
  saveLlmCredentialDrafts,
  type LlmCredentialDraftState,
  type LlmProviderDraft,
} from '../utils/llmCredentialDrafts';

interface LlmConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: LLMConfig) => Promise<void>;
  initialConfig?: LLMConfig;
  draftScope?: string;
  canUploadSkills?: boolean;
}

export interface LLMConfig {
  provider: string;
  model: string;
  credentials: Record<string, string>;
  capabilities: string[];
  inputTokenLimit: number;
  outputTokenLimit: number;
  mcpConfig: string;
  allowedTools: string[];
  skillS3Key?: string;
  skillFile?: File;
}

interface ModelOption {
  id: string;
  inputTokenLimit: number;
  outputTokenLimit: number;
  maxTokens: number;
}

interface McpToolOption {
  name: string;
  description: string;
}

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

const CAPABILITY_OPTIONS = [
  { id: 'text', label: 'Text Generation' },
  { id: 'action', label: 'Action Model' },
];

const createProviderDraft = (initialConfig?: LLMConfig): LlmProviderDraft => ({
  credentials: initialConfig?.credentials || {},
  model: initialConfig?.model || '',
  customModel: initialConfig?.provider === 'custom' ? initialConfig.model : '',
  capabilities: initialConfig?.capabilities || ['text'],
  inputTokenLimit: initialConfig?.inputTokenLimit || 32768,
  outputTokenLimit: initialConfig?.outputTokenLimit || 4096,
  mcpConfig: initialConfig?.mcpConfig || '',
  allowedTools: initialConfig?.allowedTools || [],
  skillS3Key: initialConfig?.skillS3Key || '',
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
}) => {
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
    mcpConfig,
    allowedTools,
    skillS3Key,
  } = providerDraft;
  const selectedProvider = PROVIDERS.find((p) => p.id === provider)!;
  const [availableModels, setAvailableModels] = useState<ModelOption[]>([]);
  
  const selectedModel = availableModels.find(option => option.id === model);
  const inputLimitMax = selectedModel?.inputTokenLimit || 131072;
  const outputLimitMax =
    selectedModel?.outputTokenLimit || selectedModel?.maxTokens || 16384;
  const effectiveInputLimit = Math.min(inputTokenLimit, inputLimitMax);
  const effectiveOutputLimit = Math.min(outputTokenLimit, outputLimitMax);
  const actionEnabled = capabilities.includes('action');

  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [modelFetchError, setModelFetchError] = useState('');
  const [modelSearch, setModelSearch] = useState('');
  const [isModelDropdownOpen, setIsModelDropdownOpen] = useState(false);
  const [visibleSecretFields, setVisibleSecretFields] = useState<Set<string>>(
    () => new Set()
  );
  const [discoveredTools, setDiscoveredTools] = useState<McpToolOption[]>([]);
  const [discoveringTools, setDiscoveringTools] = useState(false);
  const [mcpError, setMcpError] = useState('');
  const [skillFile, setSkillFile] = useState<File | undefined>();
  const selectableTools = discoveredTools.length > 0
    ? discoveredTools
    : allowedTools.map(name => ({ name, description: '' }));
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
        ? Math.min(inputTokenLimit, nextModelOption.inputTokenLimit)
        : inputTokenLimit,
      outputTokenLimit: nextModelOption
        ? Math.min(
            outputTokenLimit,
            nextModelOption.outputTokenLimit || nextModelOption.maxTokens,
          )
        : outputTokenLimit,
    });
    setModelSearch('');
    setIsModelDropdownOpen(false);
  };

  const handleSave = async () => {
    const finalModel = provider === 'custom' ? customModel : model;
    if (!credentials.apiKey?.trim()) {
      toast.error('Please enter an API key');
      return;
    }
    if (!finalModel) {
      toast.error('Please select a model');
      return;
    }
    if (provider !== 'custom' && !availableModels.some(option => option.id === finalModel)) {
      toast.error('Please select a model from the available models');
      return;
    }
    if (capabilities.length === 0) {
      toast.error('Select at least one capability');
      return;
    }
    if (effectiveInputLimit <= 0 || effectiveOutputLimit <= 0) {
      toast.error('Input and output token limits must be greater than zero');
      return;
    }
    if (actionEnabled && !mcpConfig.trim()) {
      toast.error('Add an MCP configuration for the Action Model');
      return;
    }
    if (actionEnabled && allowedTools.length === 0) {
      toast.error('Discover and select at least one action tool');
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
        mcpConfig,
        allowedTools,
        skillS3Key,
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

  const handleDiscoverTools = async () => {
    if (!mcpConfig.trim()) {
      toast.error('Enter an MCP configuration first');
      return;
    }
    setDiscoveringTools(true);
    setMcpError('');
    try {
      const tools = await recruiterService.discoverMcpTools(mcpConfig);
      setDiscoveredTools(tools);
      const discoveredNames = new Set(tools.map(tool => tool.name));
      updateProviderDraft({
        allowedTools: allowedTools.filter(name => discoveredNames.has(name)),
      });
      if (tools.length === 0) {
        setMcpError('The MCP server connected but returned no tools.');
      } else {
        toast.success(`${tools.length} MCP tool${tools.length === 1 ? '' : 's'} found.`);
      }
    } catch (error: unknown) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : null;
      setDiscoveredTools([]);
      setMcpError(message || 'Could not connect to the MCP server.');
    } finally {
      setDiscoveringTools(false);
    }
  };

  const handleClose = () => {
    setVisibleSecretFields(new Set());
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="LLM Configuration" size="lg">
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

            return (
              <Input
                key={field.key}
                label={field.label}
                type={isSecretField && isSecretVisible ? 'text' : field.type}
                placeholder={field.placeholder}
                value={credentials[field.key] || ''}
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
          <p className="-mt-2 text-xs text-gray-500">
            Credential drafts survive refreshes in this tab and are cleared when you sign out.
          </p>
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
        </div>

        {/* Capabilities */}
        <div className="flex flex-col gap-2">
          <label className="font-semibold text-gray-900">Capabilities</label>
          <div className="flex flex-wrap gap-3">
            {CAPABILITY_OPTIONS.map((cap) => (
              <label key={cap.id} className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="w-4 h-4 text-orange-500 bg-gray-100 border-gray-300 rounded focus:ring-orange-500"
                  checked={capabilities.includes(cap.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      updateProviderDraft({
                        capabilities: Array.from(new Set([
                          ...capabilities,
                          cap.id,
                        ])),
                      });
                    } else {
                      updateProviderDraft({
                        capabilities: capabilities.filter((c) => c !== cap.id),
                      });
                    }
                  }}
                />
                <span className="text-gray-700">{cap.label}</span>
              </label>
            ))}
          </div>
          <p className="text-xs text-gray-500">
            Text Generation permits chat only. Action Model permits only the
            MCP tools selected below.
          </p>
        </div>

        {actionEnabled && (
          <div className="flex flex-col gap-3 rounded-lg border border-orange-200 bg-orange-50/40 p-4">
            <div className="flex items-center gap-2">
              <Wrench size={16} className="text-orange-600" aria-hidden="true" />
              <label htmlFor="mcp-config" className="font-semibold text-gray-900">
                MCP tools configuration
              </label>
            </div>
            <textarea
              id="mcp-config"
              value={mcpConfig}
              onChange={(event) => {
                updateProviderDraft({
                  mcpConfig: event.target.value,
                  allowedTools: [],
                });
                setDiscoveredTools([]);
                setMcpError('');
              }}
              rows={6}
              spellCheck={false}
              placeholder={'{\n  "transport": "stdio",\n  "command": "npx",\n  "args": ["your-mcp-server"]\n}'}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 font-mono text-xs text-gray-900 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-gray-500">
                Tools are never sent unless Action Model is checked.
              </p>
              <Button
                variant="ghost"
                onClick={handleDiscoverTools}
                loading={discoveringTools}
                disabled={loading}
              >
                Discover tools
              </Button>
            </div>
            {mcpError && (
              <p className="text-xs text-red-600" role="status">{mcpError}</p>
            )}
            {selectableTools.length > 0 ? (
              <div className="flex flex-col gap-2 rounded-md border border-gray-200 bg-white p-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                  Select tools candidates may use
                </span>
                {selectableTools.map(tool => (
                  <label
                    key={tool.name}
                    className="flex cursor-pointer items-start gap-2 rounded p-2 hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 text-orange-500 focus:ring-orange-500"
                      checked={allowedTools.includes(tool.name)}
                      onChange={(event) => updateProviderDraft({
                        allowedTools: event.target.checked
                          ? Array.from(new Set([...allowedTools, tool.name]))
                          : allowedTools.filter(name => name !== tool.name),
                      })}
                    />
                    <span className="min-w-0">
                      <span className="block font-medium text-gray-800">
                        {tool.name}
                      </span>
                      {tool.description && (
                        <span className="block text-xs text-gray-500">
                          {tool.description}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="rounded-md border border-dashed border-gray-300 bg-white px-3 py-4 text-center text-xs text-gray-500">
                Add a valid MCP configuration and discover its tools to build
                the selectable tools list.
              </p>
            )}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="input-token-limit" className="font-semibold text-gray-900">
              Candidate input-token allowance
            </label>
            <input
              id="input-token-limit"
              type="number"
              min={1}
              max={inputLimitMax}
              step={256}
              value={effectiveInputLimit}
              onChange={(event) => updateProviderDraft({
                inputTokenLimit: Math.max(1, Number(event.target.value)),
              })}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
            <p className="text-xs text-gray-500">
              Cumulative across this candidate’s challenge session. Model
              maximum: {inputLimitMax.toLocaleString()}.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="output-token-limit" className="font-semibold text-gray-900">
              Candidate output-token allowance
            </label>
            <input
              id="output-token-limit"
              type="number"
              min={1}
              max={outputLimitMax}
              step={256}
              value={effectiveOutputLimit}
              onChange={(event) => updateProviderDraft({
                outputTokenLimit: Math.max(1, Number(event.target.value)),
              })}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
            />
            <p className="text-xs text-gray-500">
              The remaining allowance is applied to every provider request.
              Model maximum: {outputLimitMax.toLocaleString()}.
            </p>
          </div>
        </div>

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
                  || (skillS3Key ? 'Existing skills ZIP' : 'Choose a skills ZIP')}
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
            Save Settings
          </Button>
        </div>
        
      </div>
    </Modal>
  );
};
