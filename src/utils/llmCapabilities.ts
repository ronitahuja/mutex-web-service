export type LlmCapability = 'text' | 'action';

export const normalizeLlmCapabilities = (
  capabilities?: readonly string[] | null,
): LlmCapability[] => (
  capabilities?.includes('action') ? ['action'] : ['text']
);

export const capabilityLabel = (capabilities?: readonly string[] | null) => (
  normalizeLlmCapabilities(capabilities)[0] === 'action'
    ? 'Action Model'
    : 'Text Generation'
);
