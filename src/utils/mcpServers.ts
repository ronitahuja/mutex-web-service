import type {
  McpStdioCommand,
  RecruiterResource,
} from '../store/recruiterResourcesStore';
import type { RecruiterMcpServer } from '../services/recruiterService';

interface RegisteredMcpTool {
  resourceId: string;
  name: string;
  description: string;
}

export interface RegisteredMcpServer {
  id: string;
  label: string;
  command: McpStdioCommand;
  args: string[];
  environmentVariables: string[];
  tools: RegisteredMcpTool[];
}

export interface ParsedMcpConfig {
  command: McpStdioCommand;
  args: string[];
  env: Record<string, string>;
}

const ENV_NAME_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;

const normalizeServerLabel = (label: string) => label.trim().toLowerCase();

export const sameStringList = (left: string[], right: string[]) =>
  left.length === right.length
  && left.every((value, index) => value === right[index]);

export const parseMcpConfig = (rawConfig: string): ParsedMcpConfig | null => {
  if (!rawConfig.trim()) return null;

  try {
    const parsed: unknown = JSON.parse(rawConfig);
    if (
      typeof parsed !== 'object'
      || parsed === null
      || Array.isArray(parsed)
    ) {
      return null;
    }

    const config = parsed as Record<string, unknown>;
    const command = config.command;
    const rawArgs = config.args;
    const rawEnvironment = config.env;
    if (
      config.transport !== 'stdio'
      || !['node', 'npx', 'python', 'python3'].includes(String(command))
      || (
        rawArgs !== undefined
        && (
          !Array.isArray(rawArgs)
          || rawArgs.some(argument => typeof argument !== 'string')
        )
      )
      || (
        rawEnvironment !== undefined
        && (
          typeof rawEnvironment !== 'object'
          || rawEnvironment === null
          || Array.isArray(rawEnvironment)
          || Object.entries(rawEnvironment).some(
            ([name, value]) =>
              !ENV_NAME_PATTERN.test(name) || typeof value !== 'string',
          )
        )
      )
    ) {
      return null;
    }

    return {
      command: command as McpStdioCommand,
      args: (rawArgs as string[] | undefined) ?? [],
      env: (rawEnvironment as Record<string, string> | undefined) ?? {},
    };
  } catch {
    return null;
  }
};

export const groupRegisteredMcpServers = (
  resources: RecruiterResource[],
): RegisteredMcpServer[] => {
  const groupedServers = new Map<string, RegisteredMcpServer>();

  resources.forEach((resource) => {
    const metadata = resource.mcpTool;
    if (!metadata) return;

    const serverId = metadata.serverId
      || normalizeServerLabel(metadata.serverLabel);
    const existing = groupedServers.get(serverId);
    const nextTool: RegisteredMcpTool = {
      resourceId: resource.id,
      name: metadata.toolName,
      description: resource.description,
    };

    if (!existing) {
      groupedServers.set(serverId, {
        id: serverId,
        label: metadata.serverLabel.trim(),
        command: metadata.command,
        args: [...metadata.args],
        environmentVariables: [...new Set(metadata.environmentVariables)],
        tools: [nextTool],
      });
      return;
    }

    if (!existing.tools.some(tool => tool.name === nextTool.name)) {
      existing.tools.push(nextTool);
    }
    existing.environmentVariables = [
      ...new Set([
        ...existing.environmentVariables,
        ...metadata.environmentVariables,
      ]),
    ];
  });

  return [...groupedServers.values()]
    .map(server => ({
      ...server,
      tools: [...server.tools].sort((left, right) =>
        left.name.localeCompare(right.name)),
      environmentVariables: [...server.environmentVariables].sort(),
    }))
    .sort((left, right) => left.label.localeCompare(right.label));
};

export const resolveRegisteredMcpServer = (
  servers: RegisteredMcpServer[],
  serverId: string,
  rawConfig: string,
  allowedTools: string[],
): RegisteredMcpServer | undefined => {
  if (serverId) {
    return servers.find(server => server.id === serverId);
  }

  const parsedConfig = parseMcpConfig(rawConfig);
  if (parsedConfig) {
    const exactConnections = servers.filter(server =>
      server.command === parsedConfig.command
      && sameStringList(server.args, parsedConfig.args));
    const exactToolMatches = exactConnections.filter(server => {
      const toolNames = new Set(server.tools.map(tool => tool.name));
      return allowedTools.every(toolName => toolNames.has(toolName));
    });
    if (exactToolMatches.length === 1) return exactToolMatches[0];
    if (exactConnections.length === 1) return exactConnections[0];
  }

  if (allowedTools.length === 0) return undefined;
  const matches = servers.filter(server => {
    const toolNames = new Set(server.tools.map(tool => tool.name));
    return allowedTools.every(toolName => toolNames.has(toolName));
  });
  return matches.length === 1 ? matches[0] : undefined;
};

export const mcpRegistryToResources = (
  servers: RecruiterMcpServer[],
): RecruiterResource[] => servers.flatMap(server =>
  server.tools.map(tool => ({
    id: `${server.id}:${tool.name}`,
    name: tool.name,
    description: tool.description,
    createdAt: server.verifiedAt,
    updatedAt: server.verifiedAt,
    mcpTool: {
      serverId: server.id,
      serverLabel: server.serverLabel,
      transport: server.transport,
      command: server.command,
      args: server.args,
      environmentVariables: server.environmentVariables,
      toolName: tool.name,
      verifiedAt: server.verifiedAt,
    },
  })));
