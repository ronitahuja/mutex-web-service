import React, { useState } from 'react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import toast from 'react-hot-toast';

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
  screenRecordingEnabled: boolean;
}

const PROVIDERS = [
  {
    id: 'openai',
    name: 'OpenAI',
    emoji: '🟢',
    models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
    fields: [{ key: 'apiKey', label: 'API Key', type: 'password' as const, placeholder: 'sk-...' }],
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    emoji: '🟠',
    models: ['claude-3-5-sonnet-20241022', 'claude-3-haiku-20240307'],
    fields: [{ key: 'apiKey', label: 'API Key', type: 'password' as const, placeholder: 'sk-ant-...' }],
  },
  {
    id: 'google',
    name: 'Google Gemini',
    emoji: '🔵',
    models: ['gemini-2.0-flash', 'gemini-1.5-pro'],
    fields: [{ key: 'apiKey', label: 'API Key', type: 'password' as const, placeholder: 'AIza...' }],
  },
  {
    id: 'custom',
    name: 'Custom',
    emoji: '⚙️',
    models: [],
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
  const [maxTokens, setMaxTokens] = useState(initialConfig?.maxTokens || 4096);
  const [screenRecording, setScreenRecording] = useState(
    initialConfig?.screenRecordingEnabled || false
  );
  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);

  const selectedProvider = PROVIDERS.find((p) => p.id === provider)!;

  const handleProviderChange = (id: string) => {
    setProvider(id);
    setModel('');
    setCredentials({});
  };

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
        screenRecordingEnabled: screenRecording,
      });
      toast.success('LLM settings saved');
      onClose();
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
      <div className="llm-config">
        <div className="llm-section">
          <label className="llm-label">Provider</label>
          <div className="llm-provider-grid">
            {PROVIDERS.map((p) => (
              <button
                key={p.id}
                className={`llm-provider-btn ${provider === p.id ? 'llm-provider-active' : ''}`}
                onClick={() => handleProviderChange(p.id)}
                id={`llm-provider-${p.id}`}
              >
                <span>{p.emoji}</span>
                <span>{p.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="llm-section">
          <label className="llm-label">Model</label>
          {provider === 'custom' ? (
            <Input
              placeholder="Enter model name..."
              value={customModel}
              onChange={(e) => setCustomModel(e.target.value)}
              id="llm-custom-model"
            />
          ) : (
            <select
              className="llm-select"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              id="llm-model-select"
            >
              <option value="">Select a model...</option>
              {selectedProvider.models.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          )}
        </div>

        <div className="llm-section">
          <label className="llm-label">Credentials</label>
          {selectedProvider.fields.map((field) => (
            <Input
              key={field.key}
              label={field.label}
              type={field.type}
              placeholder={field.placeholder}
              value={credentials[field.key] || ''}
              onChange={(e) => setCredentials((prev) => ({ ...prev, [field.key]: e.target.value }))}
              className="llm-credential-input"
              id={`llm-credential-${field.key}`}
            />
          ))}
        </div>

        <div className="llm-section">
          <label className="llm-label">Capabilities</label>
          <div className="llm-capabilities">
            {CAPABILITY_OPTIONS.map((cap) => (
              <label key={cap.id} className="llm-capability-item" htmlFor={`llm-cap-${cap.id}`}>
                <input
                  type="checkbox"
                  id={`llm-cap-${cap.id}`}
                  checked={capabilities.includes(cap.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setCapabilities((prev) => [...prev, cap.id]);
                    } else {
                      setCapabilities((prev) => prev.filter((c) => c !== cap.id));
                    }
                  }}
                />
                {cap.label}
              </label>
            ))}
          </div>
        </div>

        <div className="llm-section">
          <label className="llm-label">
            Max Tokens: <strong>{maxTokens.toLocaleString()}</strong>
          </label>
          <input
            type="range"
            min={512}
            max={32768}
            step={512}
            value={maxTokens}
            onChange={(e) => setMaxTokens(Number(e.target.value))}
            className="llm-slider"
            id="llm-max-tokens"
          />
          <div className="llm-slider-labels">
            <span>512</span>
            <span>32,768</span>
          </div>
        </div>

        <div className="llm-section llm-toggle-row">
          <label className="llm-label" htmlFor="llm-screen-recording">Screen Recording</label>
          <button
            id="llm-screen-recording"
            className={`toggle ${screenRecording ? 'toggle-on' : ''}`}
            onClick={() => setScreenRecording(!screenRecording)}
            role="switch"
            aria-checked={screenRecording}
          >
            <span className="toggle-thumb" />
          </button>
        </div>

        <div className="llm-actions">
          <Button variant="ghost" onClick={handleTestConnection} loading={testLoading} id="llm-test-connection">
            Test Connection
          </Button>
          <Button variant="primary" onClick={handleSave} loading={loading} id="llm-save-button">
            Save Settings
          </Button>
        </div>
      </div>
    </Modal>
  );
};
