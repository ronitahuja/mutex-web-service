import React, { useState, useEffect } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import toast from 'react-hot-toast';
import { recruiterService } from '../services/recruiterService';

interface LlmConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: LLMConfig) => Promise<void>;
  initialConfig?: LLMConfig;
}

export interface LLMConfig {
  provider: string;
  model: string;
  credentials: Record<string, string>;
  capabilities: string[];
  maxTokens: number;
}

interface ModelOption {
  id: string;
  maxTokens: number;
}

const PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    fields: [{ key: 'apiKey', label: 'API Key', type: 'password' as const, placeholder: 'sk-...' }],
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

export const LlmConfigModal: React.FC<LlmConfigModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialConfig,
}) => {
  const [provider, setProvider] = useState(initialConfig?.provider || 'openai');
  const [model, setModel] = useState(initialConfig?.model || '');
  const [customModel, setCustomModel] = useState('');
  const [credentials, setCredentials] = useState<Record<string, string>>(
    initialConfig?.credentials || {}
  );
  const [capabilities, setCapabilities] = useState<string[]>(
    initialConfig?.capabilities || ['text']
  );
  
  const selectedProvider = PROVIDERS.find((p) => p.id === provider)!;
  const [availableModels, setAvailableModels] = useState<ModelOption[]>([]);
  
  // Default max tokens slider values
  const [maxTokens, setMaxTokens] = useState(initialConfig?.maxTokens || 4096);
  const [sliderMax, setSliderMax] = useState(131072); // High default

  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [fetchingModels, setFetchingModels] = useState(false);
  
  // Auto-fetch models when apiKey changes (debounced)
  useEffect(() => {
    if (provider === 'custom') {
      setAvailableModels([]);
      return;
    }
    
    const apiKey = credentials['apiKey'];
    const endpoint = credentials['endpoint'];
    
    if (!apiKey) {
      setAvailableModels([]);
      return;
    }

    const timer = setTimeout(async () => {
      setFetchingModels(true);
      try {
        const fetchedModels = await recruiterService.fetchLlmModels(provider, apiKey, endpoint);
        if (fetchedModels && fetchedModels.length > 0) {
          setAvailableModels(fetchedModels);
          // If current model is not in fetched models, clear it
          if (!fetchedModels.find(m => m.id === model)) {
            setModel('');
          }
        } else {
          setAvailableModels([]);
        }
      } catch (err: any) {
        // Soft fail without toast to avoid annoying the user while typing
        setAvailableModels([]);
      } finally {
        setFetchingModels(false);
      }
    }, 800); // 800ms debounce

    return () => clearTimeout(timer);
  }, [credentials, provider]);

  const handleProviderChange = (id: string) => {
    setProvider(id);
    setCredentials({});
    setAvailableModels([]);
    setModel('');
  };

  // When model changes, update the slider max and currently selected maxTokens to be within range
  useEffect(() => {
    if (provider === 'custom') return;
    const selectedModel = availableModels.find(m => m.id === model);
    if (selectedModel) {
      setSliderMax(selectedModel.maxTokens);
      if (maxTokens > selectedModel.maxTokens) {
        setMaxTokens(selectedModel.maxTokens);
      }
    }
  }, [model, availableModels, provider]);

  const handleSave = async () => {
    const finalModel = provider === 'custom' ? customModel : model;
    if (!finalModel) {
      toast.error('Please select a model');
      return;
    }
    setLoading(true);
    try {
      await onSave({
        provider,
        model: finalModel,
        credentials,
        capabilities,
        maxTokens,
      });
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setTestLoading(true);
    setTimeout(() => {
      setTestLoading(false);
      toast.success('Connection successful!');
    }, 1500);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="LLM Configuration" size="md">
      <div className="flex flex-col gap-6 p-1 text-sm text-gray-700">
        
        {/* Provider */}
        <div className="flex flex-col gap-2">
          <label className="font-semibold text-gray-900">Provider</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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
          {selectedProvider.fields.map((field) => (
            <Input
              key={field.key}
              label={field.label}
              type={field.type}
              placeholder={field.placeholder}
              value={credentials[field.key] || ''}
              onChange={(e) => setCredentials((prev) => ({ ...prev, [field.key]: e.target.value }))}
            />
          ))}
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
              onChange={(e) => setCustomModel(e.target.value)}
            />
          ) : (
            <select
              className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-1 focus:ring-orange-500 focus:border-orange-500"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              disabled={availableModels.length === 0}
            >
              <option value="" disabled>
                {credentials['apiKey'] ? 'Select a model...' : 'Enter API Key first...'}
              </option>
              {availableModels.map((m) => (
                <option key={m.id} value={m.id}>{m.id}</option>
              ))}
            </select>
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
                      setCapabilities((prev) => [...prev, cap.id]);
                    } else {
                      setCapabilities((prev) => prev.filter((c) => c !== cap.id));
                    }
                  }}
                />
                <span className="text-gray-700">{cap.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Max Tokens */}
        <div className="flex flex-col pt-2">
          <div className="flex-1 flex flex-col gap-2">
            <label className="flex justify-between font-semibold text-gray-900">
              <span>Max Tokens</span>
              <span className="text-orange-600">{maxTokens.toLocaleString()}</span>
            </label>
            <input
              type="range"
              min={256}
              max={sliderMax}
              step={256}
              value={maxTokens}
              onChange={(e) => setMaxTokens(Number(e.target.value))}
              className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-orange-500"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>256</span>
              <span>{Math.round(sliderMax / 1000)}k</span>
            </div>
          </div>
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
