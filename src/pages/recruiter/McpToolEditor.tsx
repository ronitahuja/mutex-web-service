import { useMemo, useState, type FormEvent } from 'react';
import axios from 'axios';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Server,
  ShieldCheck,
  Terminal,
  Trash2,
  Wrench,
} from 'lucide-react';
import { recruiterService } from '../../services/recruiterService';
import type {
  McpStdioCommand,
  RecruiterResource,
} from '../../store/recruiterResourcesStore';
import { useAuthStore } from '../../store/authStore';
import {
  readReloadDraft,
  useReloadDraft,
} from '../../hooks/useReloadDraft';

interface McpToolEditorProps {
  resource?: RecruiterResource;
  serverResources?: RecruiterResource[];
  onCancel: () => void;
  onSave: (
    resources: Pick<RecruiterResource, 'name' | 'description' | 'mcpTool'>[],
    mcpConfig?: string,
  ) => Promise<boolean>;
}

interface EnvironmentRow {
  id: string;
  name: string;
  value: string;
  visible: boolean;
}

interface DiscoveredTool {
  name: string;
  description: string;
}

interface McpToolFormDraft {
  serverLabel: string;
  command: McpStdioCommand;
  argumentsText: string;
  environmentNames: string[];
}

const COMMANDS: { value: McpStdioCommand; label: string }[] = [
  { value: 'npx', label: 'npx — Node package' },
  { value: 'node', label: 'node — JavaScript entry point' },
  { value: 'python3', label: 'python3 — Python entry point' },
  { value: 'python', label: 'python — Python entry point' },
];

const ENV_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
const SECRET_ARGUMENT_PATTERN = /(?:api[_-]?key|token|secret|password)\s*=/i;
const URL_CREDENTIAL_PATTERN = /:\/\/[^/\s:]+:[^@\s]+@/;

function environmentRow(name = ''): EnvironmentRow {
  return {
    id: crypto.randomUUID(),
    name,
    value: '',
    visible: false,
  };
}

function safeErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message
      || error.response?.data?.error
      || 'The MCP server could not be reached.';
  }
  return error instanceof Error ? error.message : 'The MCP server could not be reached.';
}

export function McpToolEditor({
  resource,
  serverResources = [],
  onCancel,
  onSave,
}: McpToolEditorProps) {
  const existingConfig = resource?.mcpTool;
  const user = useAuthStore((state) => state.user);
  const mcpDraftKey = `mutex:mcp-tool-form:${
    user?.id || 'anonymous'
  }:${resource?.id || 'new'}`;
  const [initialMcpDraft] = useState(() => readReloadDraft<McpToolFormDraft>(
    mcpDraftKey,
    {
      serverLabel: existingConfig?.serverLabel ?? '',
      command: existingConfig?.command ?? 'npx',
      argumentsText: existingConfig?.args.join('\n') ?? '-y\n',
      environmentNames: existingConfig?.environmentVariables ?? [],
    },
  ));
  const [serverLabel, setServerLabel] = useState(
    initialMcpDraft.serverLabel,
  );
  const [command, setCommand] = useState<McpStdioCommand>(
    initialMcpDraft.command,
  );
  const [argumentsText, setArgumentsText] = useState(
    initialMcpDraft.argumentsText,
  );
  const [environment, setEnvironment] = useState<EnvironmentRow[]>(
    initialMcpDraft.environmentNames.map((name) => environmentRow(name)),
  );
  const [discoveredTools, setDiscoveredTools] = useState<DiscoveredTool[]>([]);
  const [selectedToolNames, setSelectedToolNames] = useState<string[]>(
    existingConfig
      ? serverResources
          .map((serverResource) => serverResource.mcpTool?.toolName)
          .filter((toolName): toolName is string => Boolean(toolName))
      : [],
  );
  const [verifiedMcpConfig, setVerifiedMcpConfig] = useState('');
  const [verifiedAt, setVerifiedAt] = useState(existingConfig?.verifiedAt ?? '');
  const [connectionVerified, setConnectionVerified] = useState(Boolean(existingConfig));
  const [discovering, setDiscovering] = useState(false);
  const [saving, setSaving] = useState(false);
  const [connectionError, setConnectionError] = useState('');
  const safeArgumentsText = useMemo(() => {
    const containsCredential = argumentsText
      .split('\n')
      .some((argument) => (
        SECRET_ARGUMENT_PATTERN.test(argument)
        || URL_CREDENTIAL_PATTERN.test(argument)
      ));
    return containsCredential ? '' : argumentsText;
  }, [argumentsText]);
  const persistedMcpDraft = useMemo<McpToolFormDraft>(() => ({
    serverLabel,
    command,
    argumentsText: safeArgumentsText,
    environmentNames: environment.map((row) => row.name),
  }), [
    command,
    environment,
    safeArgumentsText,
    serverLabel,
  ]);
  const clearMcpDraft = useReloadDraft(mcpDraftKey, persistedMcpDraft);

  const argumentsList = useMemo(
    () => argumentsText.split('\n').map((argument) => argument.trim()).filter(Boolean),
    [argumentsText],
  );
  const visibleTools = discoveredTools.length > 0
    ? discoveredTools
    : serverResources.length > 0
      ? serverResources
          .filter((serverResource) => serverResource.mcpTool)
          .map((serverResource) => ({
            name: serverResource.mcpTool!.toolName,
            description: serverResource.description,
          }))
      : [];
  const environmentNames = environment
    .map((row) => row.name.trim())
    .filter(Boolean);
  const storedConnectionUnchanged = Boolean(
    existingConfig?.serverId
    && command === existingConfig.command
    && argumentsList.length === existingConfig.args.length
    && argumentsList.every(
      (argument, index) => argument === existingConfig.args[index],
    )
    && environmentNames.length === existingConfig.environmentVariables.length
    && environmentNames.every(
      (name, index) => name === existingConfig.environmentVariables[index],
    )
    && environment.every((row) => !row.value),
  );

  const invalidateDiscovery = () => {
    setConnectionVerified(false);
    setVerifiedAt('');
    setVerifiedMcpConfig('');
    setDiscoveredTools([]);
    setSelectedToolNames([]);
    setConnectionError('');
  };

  const updateEnvironment = (
    rowId: string,
    update: Partial<Pick<EnvironmentRow, 'name' | 'value' | 'visible'>>,
    affectsConnection = true,
  ) => {
    setEnvironment((rows) => rows.map((row) => (
      row.id === rowId ? { ...row, ...update } : row
    )));
    if (affectsConnection) invalidateDiscovery();
  };

  const validateConnection = () => {
    if (!serverLabel.trim()) return 'Add a server label.';
    if (argumentsList.length > 64) return 'Use at most 64 command arguments.';
    if (argumentsList.some((argument) => argument.length > 2_048 || argument.includes('\0'))) {
      return 'Each argument must be shorter than 2,048 characters and contain no null bytes.';
    }
    if (argumentsList.some((argument) => (
      SECRET_ARGUMENT_PATTERN.test(argument) || URL_CREDENTIAL_PATTERN.test(argument)
    ))) {
      return 'Do not place credentials in arguments. Add them as environment variables instead.';
    }

    const configuredEnvironment = environment.filter((row) => row.name.trim() || row.value);
    if (configuredEnvironment.some((row) => !ENV_NAME_PATTERN.test(row.name.trim()))) {
      return 'Environment variable names must use letters, numbers, and underscores.';
    }
    if (
      !storedConnectionUnchanged
      && configuredEnvironment.some((row) => !row.value)
    ) {
      return 'Enter a value for every environment variable before testing.';
    }
    const environmentNames = configuredEnvironment.map((row) => row.name.trim());
    if (new Set(environmentNames).size !== environmentNames.length) {
      return 'Environment variable names must be unique.';
    }
    return '';
  };

  const discoverTools = async () => {
    const validationError = validateConnection();
    if (validationError) {
      setConnectionError(validationError);
      return;
    }

    setDiscovering(true);
    setConnectionError('');
    try {
      let mcpConfig = '';
      let tools: DiscoveredTool[];
      if (storedConnectionUnchanged && existingConfig?.serverId) {
        tools = await recruiterService.discoverSavedMcpServer(
          existingConfig.serverId,
        );
      } else {
        const environmentValues = Object.fromEntries(
          environment
            .filter((row) => row.name.trim())
            .map((row) => [row.name.trim(), row.value]),
        );
        mcpConfig = JSON.stringify({
          transport: 'stdio',
          command,
          args: argumentsList,
          ...(Object.keys(environmentValues).length > 0
            ? { env: environmentValues }
            : {}),
        });
        tools = await recruiterService.discoverMcpTools(mcpConfig);
      }
      if (!Array.isArray(tools) || tools.length === 0) {
        setDiscoveredTools([]);
        setConnectionVerified(false);
        setConnectionError('The server connected but did not expose any tools.');
        return;
      }
      setDiscoveredTools(tools);
      setConnectionVerified(true);
      setVerifiedAt(new Date().toISOString());
      setVerifiedMcpConfig(mcpConfig);
      const availableToolNames = new Set(tools.map((tool) => tool.name));
      setSelectedToolNames((current) => (
        current.filter((toolName) => availableToolNames.has(toolName))
      ));
    } catch (error) {
      setDiscoveredTools([]);
      setConnectionVerified(false);
      setConnectionError(safeErrorMessage(error));
    } finally {
      setDiscovering(false);
    }
  };

  const toggleTool = (tool: DiscoveredTool) => {
    setConnectionError('');
    setSelectedToolNames((current) => (
      current.includes(tool.name)
        ? current.filter((toolName) => toolName !== tool.name)
        : [...current, tool.name]
    ));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!connectionVerified || selectedToolNames.length === 0) {
      setConnectionError('Test the connection and select at least one discovered tool before saving.');
      return;
    }
    const selectedTools = visibleTools.filter((tool) => selectedToolNames.includes(tool.name));
    if (selectedTools.length === 0) return;

    setSaving(true);
    setConnectionError('');
    try {
      const saved = await onSave(
        selectedTools.map((tool) => ({
          name: tool.name,
          description: tool.description
            || `Tool discovered from ${serverLabel.trim()}.`,
          mcpTool: {
            serverId: existingConfig?.serverId,
            serverLabel: serverLabel.trim(),
            transport: 'stdio',
            command,
            args: argumentsList,
            environmentVariables: environmentNames,
            toolName: tool.name,
            verifiedAt,
          },
        })),
        verifiedMcpConfig || undefined,
      );
      if (saved) clearMcpDraft();
    } catch (error) {
      setConnectionError(safeErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="rr-form rr-mcp-form" onSubmit={submit}>
      <div className="rr-form-heading">
        <div>
          <h2>{resource ? 'Edit MCP tool' : 'Add MCP tool'}</h2>
          <p>Configure the server, test it, and choose one or more tools returned by live discovery.</p>
        </div>
      </div>

      <div className="rr-mcp-security">
        <ShieldCheck size={18} />
        <div>
          <strong>Connection values are saved securely for tool execution</strong>
          <p>
            Environment values are sent only to the authenticated backend,
            encrypted for this registered server, and reused when a challenge
            runs its selected tools. They are never returned to the browser.
          </p>
        </div>
      </div>

      <section className="rr-mcp-section">
        <div className="rr-mcp-section-heading">
          <span><Server size={17} /></span>
          <div>
            <h3>1. Configure the MCP server</h3>
            <p>The process runs on the Mutex backend host, not on the recruiter’s laptop.</p>
          </div>
        </div>

        <div className="rr-form-grid rr-form-grid--mcp">
          <label>
            <span>Server label</span>
            <input
              name="serverLabel"
              autoFocus
              value={serverLabel}
              onChange={(event) => setServerLabel(event.target.value)}
              placeholder="e.g. GitHub recruiting server"
              maxLength={100}
            />
          </label>
          <label>
            <span>Command</span>
            <select
              name="command"
              value={command}
              onChange={(event) => {
                setCommand(event.target.value as McpStdioCommand);
                invalidateDiscovery();
              }}
            >
              {COMMANDS.map((option) => (
                <option value={option.value} key={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <label className="rr-mcp-arguments">
            <span>Arguments</span>
            <textarea
              name="arguments"
              value={argumentsText}
              onChange={(event) => {
                setArgumentsText(event.target.value);
                invalidateDiscovery();
              }}
              placeholder={'One argument per line\n-y\n@modelcontextprotocol/server-example'}
              rows={4}
            />
            <small className="rr-field-hint">
              One process argument per line. Do not paste a shell command.
            </small>
          </label>
        </div>

        <div className="rr-env-editor">
          <div className="rr-env-heading">
            <div>
              <span>Environment variables</span>
              <small>
                Add the values this server needs during discovery and candidate execution.
              </small>
            </div>
            <button
              type="button"
              className="rr-secondary-btn"
              onClick={() => setEnvironment((rows) => [...rows, environmentRow()])}
            >
              <Plus size={14} /> Add variable
            </button>
          </div>
          {environment.length > 0 ? (
            <div className="rr-env-list">
              {environment.map((row) => (
                <div className="rr-env-row" key={row.id}>
                  <input
                    aria-label="Environment variable name"
                    value={row.name}
                    onChange={(event) => updateEnvironment(row.id, { name: event.target.value })}
                    placeholder="GITHUB_TOKEN"
                    autoComplete="off"
                  />
                  <div className="rr-env-secret">
                    <input
                      aria-label={`${row.name || 'Environment variable'} value`}
                      type={row.visible ? 'text' : 'password'}
                      value={row.value}
                      onChange={(event) => updateEnvironment(row.id, { value: event.target.value })}
                      placeholder={resource && row.name ? 'Stored securely' : 'Value'}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      aria-label={row.visible ? `Hide ${row.name || 'variable'} value` : `Show ${row.name || 'variable'} value`}
                      onClick={() => updateEnvironment(
                        row.id,
                        { visible: !row.visible },
                        false,
                      )}
                    >
                      {row.visible ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                  <button
                    type="button"
                    className="rr-env-remove"
                    aria-label={`Remove ${row.name || 'environment variable'}`}
                    onClick={() => {
                      setEnvironment((rows) => rows.filter((candidate) => candidate.id !== row.id));
                      invalidateDiscovery();
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rr-env-empty">No environment variables configured.</div>
          )}
        </div>

        <div className="rr-mcp-test-row">
          <div>
            <strong>30-second connection test</strong>
            <span>Initializes the server and calls `tools/list` through the backend.</span>
          </div>
          <button
            type="button"
            className="rr-secondary-btn rr-mcp-test"
            disabled={discovering || saving}
            onClick={discoverTools}
          >
            {discovering ? <Loader2 className="rr-spin" size={15} /> : <Terminal size={15} />}
            {discovering ? 'Discovering…' : connectionVerified ? 'Retest & discover' : 'Test & discover tools'}
          </button>
        </div>
        {connectionError && <p className="rr-mcp-error" role="alert">{connectionError}</p>}
      </section>

      <section className="rr-mcp-section">
        <div className="rr-mcp-section-heading">
          <span><Wrench size={17} /></span>
          <div>
            <h3>2. Select discovered tools</h3>
            <p>
              Choose one or more tools returned by this server. {selectedToolNames.length} selected.
            </p>
          </div>
          {connectionVerified && (
            <span className="rr-mcp-verified"><CheckCircle2 size={13} /> Verified</span>
          )}
        </div>

        {visibleTools.length > 0 ? (
          <div className="rr-discovered-tools">
            {visibleTools.map((tool) => {
              const selected = selectedToolNames.includes(tool.name);
              return (
                <button
                  type="button"
                  className={`rr-discovered-tool${selected ? ' rr-discovered-tool--selected' : ''}`}
                  key={tool.name}
                  aria-pressed={selected}
                  onClick={() => toggleTool(tool)}
                >
                  <span className="rr-discovered-check">
                    {selected && <CheckCircle2 size={15} />}
                  </span>
                  <span>
                    <strong>{tool.name}</strong>
                    <small>{tool.description || 'No description supplied by the MCP server.'}</small>
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="rr-mcp-empty">Test the connection to load this server’s tool catalog.</div>
        )}
      </section>

      <div className="rr-form-actions">
        <button
          type="button"
          className="rr-secondary-btn"
          onClick={() => {
            clearMcpDraft();
            onCancel();
          }}
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rd-create-btn"
          disabled={
            discovering
            || saving
            || !connectionVerified
            || selectedToolNames.length === 0
          }
        >
          <CheckCircle2 size={15} />
          {resource
            ? selectedToolNames.length === 1
              ? 'Save connection'
              : `Save ${selectedToolNames.length} tools`
            : `Add ${selectedToolNames.length} selected tool${
              selectedToolNames.length === 1 ? '' : 's'
            }`}
        </button>
      </div>
    </form>
  );
}
