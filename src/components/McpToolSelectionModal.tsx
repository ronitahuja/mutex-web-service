import { useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Search,
  Server,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { Modal } from './ui/Modal';
import { Button } from './ui/Button';
import type { RecruiterResource } from '../store/recruiterResourcesStore';
import {
  groupRegisteredMcpServers,
  resolveRegisteredMcpServer,
  type RegisteredMcpServer,
} from '../utils/mcpServers';

export interface McpToolSelection {
  mcpServerId: string;
  allowedTools: string[];
  serverLabel: string;
}

interface McpToolSelectionModalProps {
  isOpen: boolean;
  resources: RecruiterResource[];
  currentMcpServerId: string;
  currentMcpConfig: string;
  currentAllowedTools: string[];
  onClose: () => void;
  onManageServers: () => void;
  onConfirm: (selection: McpToolSelection) => void;
}

export function McpToolSelectionModal({
  isOpen,
  resources,
  currentMcpServerId,
  currentMcpConfig,
  currentAllowedTools,
  onClose,
  onManageServers,
  onConfirm,
}: McpToolSelectionModalProps) {
  const servers = useMemo(
    () => groupRegisteredMcpServers(resources),
    [resources],
  );
  const currentServer = useMemo(
    () => resolveRegisteredMcpServer(
      servers,
      currentMcpServerId,
      currentMcpConfig,
      currentAllowedTools,
    ),
    [
      currentAllowedTools,
      currentMcpConfig,
      currentMcpServerId,
      servers,
    ],
  );
  const [serverQuery, setServerQuery] = useState('');
  const [toolQuery, setToolQuery] = useState('');
  const [chosenServerId, setChosenServerId] = useState<string | null>(null);
  const [chosenTools, setChosenTools] = useState<string[] | null>(null);
  const [validationError, setValidationError] = useState('');
  const selectedServerId = chosenServerId ?? currentServer?.id ?? '';
  const selectedTools = chosenTools ?? (
    currentServer
      ? currentAllowedTools.filter(toolName =>
          currentServer.tools.some(tool => tool.name === toolName))
      : []
  );

  const visibleServers = useMemo(() => {
    const query = serverQuery.trim().toLowerCase();
    if (!query) return servers;
    return servers.filter(server =>
      server.label.toLowerCase().includes(query)
      || server.command.toLowerCase().includes(query)
      || server.tools.some(tool =>
        tool.name.toLowerCase().includes(query)
        || tool.description.toLowerCase().includes(query)),
    );
  }, [serverQuery, servers]);

  const selectedServer = servers.find(server =>
    server.id === selectedServerId);
  const visibleTools = useMemo(() => {
    if (!selectedServer) return [];
    const query = toolQuery.trim().toLowerCase();
    if (!query) return selectedServer.tools;
    return selectedServer.tools.filter(tool =>
      tool.name.toLowerCase().includes(query)
      || tool.description.toLowerCase().includes(query),
    );
  }, [selectedServer, toolQuery]);
  const chooseServer = (server: RegisteredMcpServer) => {
    setChosenServerId(server.id);
    setToolQuery('');
    setValidationError('');
    if (server.id === currentServer?.id) {
      setChosenTools(currentAllowedTools.filter(toolName =>
        server.tools.some(tool => tool.name === toolName)));
      return;
    }
    setChosenTools([]);
  };

  const toggleTool = (toolName: string) => {
    setValidationError('');
    setChosenTools(current => {
      const activeTools = current ?? selectedTools;
      return (
        activeTools.includes(toolName)
          ? activeTools.filter(name => name !== toolName)
          : [...activeTools, toolName]
      );
    });
  };

  const confirmSelection = () => {
    if (!selectedServer) {
      setValidationError('Select a registered MCP server.');
      return;
    }
    if (selectedTools.length === 0) {
      setValidationError('Select at least one tool for this Action Model.');
      return;
    }

    onConfirm({
      mcpServerId: selectedServer.id,
      allowedTools: selectedTools,
      serverLabel: selectedServer.label,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Choose MCP tools"
      size="xl"
    >
      <div className="mcp-picker">
        <div className="mcp-picker-intro">
          <span className="mcp-picker-intro-icon" aria-hidden="true">
            <Wrench size={19} />
          </span>
          <div>
            <strong>Control which actions this model may perform</strong>
            <p>
              Choose a registered server, review its verified tools, and
              explicitly allow only the tools candidates need.
            </p>
          </div>
        </div>

        {servers.length > 0 ? (
          <div className="mcp-picker-layout">
            <aside className="mcp-picker-servers" aria-label="Registered MCP servers">
              <div className="mcp-picker-pane-heading">
                <div>
                  <span>Registered servers</span>
                  <small>{servers.length} available</small>
                </div>
              </div>
              <label className="mcp-picker-search">
                <Search size={16} aria-hidden="true" />
                <span className="sr-only">Search registered MCP servers</span>
                <input
                  value={serverQuery}
                  onChange={event => setServerQuery(event.target.value)}
                  placeholder="Search servers or tools"
                />
              </label>
              <div className="mcp-picker-server-list">
                {visibleServers.map(server => {
                  const selected = server.id === selectedServerId;
                  return (
                    <button
                      key={server.id}
                      type="button"
                      className={`mcp-picker-server${
                        selected ? ' mcp-picker-server--selected' : ''
                      }`}
                      aria-pressed={selected}
                      onClick={() => chooseServer(server)}
                    >
                      <span className="mcp-picker-server-icon">
                        <Server size={17} aria-hidden="true" />
                      </span>
                      <span className="mcp-picker-server-copy">
                        <strong>{server.label}</strong>
                        <small>
                          {server.tools.length} tool
                          {server.tools.length === 1 ? '' : 's'}
                          {' · '}
                          {server.command}
                        </small>
                      </span>
                      <ChevronRight size={16} aria-hidden="true" />
                    </button>
                  );
                })}
                {visibleServers.length === 0 && (
                  <p className="mcp-picker-no-match">
                    No registered servers match “{serverQuery.trim()}”.
                  </p>
                )}
              </div>
            </aside>

            <section
              className="mcp-picker-tools"
              aria-label={selectedServer
                ? `${selectedServer.label} tools`
                : 'MCP server tools'}
            >
              {selectedServer ? (
                <>
                  <div className="mcp-picker-tool-header">
                    <div>
                      <span className="mcp-picker-eyebrow">Selected server</span>
                      <h3>{selectedServer.label}</h3>
                      <p>
                        {selectedServer.command}
                        {selectedServer.args.length > 0
                          ? ` ${selectedServer.args.join(' ')}`
                          : ''}
                      </p>
                    </div>
                    <span className="mcp-picker-verified">
                      <ShieldCheck size={14} aria-hidden="true" />
                      Registered
                    </span>
                  </div>

                  {selectedServer.environmentVariables.length > 0 && (
                    <p className="mcp-picker-existing-note">
                      This server’s encrypted environment is ready for
                      backend execution.
                    </p>
                  )}

                  <div className="mcp-picker-tool-toolbar">
                    <div>
                      <strong>Available tools</strong>
                      <small>
                        {selectedTools.length} of {selectedServer.tools.length}
                        {' selected'}
                      </small>
                    </div>
                    {selectedServer.tools.length > 4 && (
                      <label className="mcp-picker-search mcp-picker-tool-search">
                        <Search size={15} aria-hidden="true" />
                        <span className="sr-only">Search tools</span>
                        <input
                          value={toolQuery}
                          onChange={event => setToolQuery(event.target.value)}
                          placeholder="Search tools"
                        />
                      </label>
                    )}
                  </div>

                  <div className="mcp-picker-tool-list">
                    {visibleTools.map(tool => {
                      const selected = selectedTools.includes(tool.name);
                      return (
                        <label
                          className={`mcp-picker-tool${
                            selected ? ' mcp-picker-tool--selected' : ''
                          }`}
                          key={tool.resourceId}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleTool(tool.name)}
                          />
                          <span className="mcp-picker-checkbox" aria-hidden="true">
                            {selected && <Check size={14} />}
                          </span>
                          <span className="mcp-picker-tool-copy">
                            <strong>{tool.name}</strong>
                            <small>
                              {tool.description
                                || 'No description supplied by this MCP server.'}
                            </small>
                          </span>
                        </label>
                      );
                    })}
                    {visibleTools.length === 0 && (
                      <p className="mcp-picker-no-match">
                        No tools match “{toolQuery.trim()}”.
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <div className="mcp-picker-select-prompt">
                  <span><Server size={24} aria-hidden="true" /></span>
                  <h3>Select an MCP server</h3>
                  <p>
                    Its registered tools will appear here for review and
                    selection.
                  </p>
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="mcp-picker-empty">
            <span><Server size={24} aria-hidden="true" /></span>
            <h3>No registered MCP servers</h3>
            <p>
              Register and test an MCP tool first. Verified server tools will
              then be available to Action Models.
            </p>
            {currentAllowedTools.length > 0 && (
              <p className="mcp-picker-existing-note">
                This model’s saved MCP connection remains unchanged until you
                register a replacement.
              </p>
            )}
            <Button variant="ghost" onClick={onManageServers}>
              Manage MCP tools
            </Button>
          </div>
        )}

        {validationError && (
          <p className="mcp-picker-error" role="alert">{validationError}</p>
        )}

        <div className="mcp-picker-actions">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={confirmSelection}
            disabled={!selectedServer || servers.length === 0}
          >
            Use {selectedTools.length > 0
              ? `${selectedTools.length} selected tool${
                  selectedTools.length === 1 ? '' : 's'
                }`
              : 'selected tools'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
