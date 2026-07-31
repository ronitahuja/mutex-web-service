import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type RecruiterResourceType = 'skill' | 'mcpTool';

export interface SkillPackageMetadata {
  slug: string;
  instructions: string;
  files: string[];
  sourceZipName: string;
}

export type McpStdioCommand = 'node' | 'npx' | 'python' | 'python3';

export interface McpToolMetadata {
  serverId?: string;
  serverLabel: string;
  transport: 'stdio';
  command: McpStdioCommand;
  args: string[];
  environmentVariables: string[];
  toolName: string;
  verifiedAt: string;
}

export interface RecruiterResource {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt?: string;
  skillPackage?: SkillPackageMetadata;
  mcpTool?: McpToolMetadata;
}

export interface ProjectResourceAssignment {
  skillIds: string[];
  mcpToolIds: string[];
}

export interface RecruiterResourceLibrary {
  skills: RecruiterResource[];
  mcpTools: RecruiterResource[];
  assignments: Record<string, ProjectResourceAssignment>;
}

interface RecruiterResourcesState {
  libraries: Record<string, RecruiterResourceLibrary>;
  addResource: (
    recruiterId: string,
    type: RecruiterResourceType,
    resource: Pick<RecruiterResource, 'name' | 'description' | 'skillPackage' | 'mcpTool'>,
  ) => void;
  updateResource: (
    recruiterId: string,
    type: RecruiterResourceType,
    resourceId: string,
    resource: Pick<RecruiterResource, 'name' | 'description' | 'skillPackage' | 'mcpTool'>,
  ) => void;
  removeResource: (
    recruiterId: string,
    type: RecruiterResourceType,
    resourceId: string,
  ) => void;
  toggleProjectResource: (
    recruiterId: string,
    projectId: string,
    type: RecruiterResourceType,
    resourceId: string,
  ) => void;
}

export const EMPTY_RECRUITER_RESOURCE_LIBRARY: RecruiterResourceLibrary = {
  skills: [],
  mcpTools: [],
  assignments: {},
};

function createEmptyLibrary(): RecruiterResourceLibrary {
  return {
    skills: [],
    mcpTools: [],
    assignments: {},
  };
}

function resourceCollectionKey(type: RecruiterResourceType) {
  return type === 'skill' ? 'skills' : 'mcpTools';
}

function assignmentCollectionKey(type: RecruiterResourceType) {
  return type === 'skill' ? 'skillIds' : 'mcpToolIds';
}

function migrateLegacyLibraries(
  persistedState: unknown,
): Pick<RecruiterResourcesState, 'libraries'> {
  const state = persistedState as Partial<Pick<RecruiterResourcesState, 'libraries'>> | undefined;
  if (!state?.libraries || typeof state.libraries !== 'object') {
    return { libraries: {} };
  }

  const libraries = Object.fromEntries(
    Object.entries(state.libraries).map(([recruiterId, library]) => {
      const verifiedMcpToolIds = new Set(
        (library.mcpTools ?? [])
          .filter((resource) => Boolean(resource.mcpTool))
          .map((resource) => resource.id),
      );
      const assignments = Object.fromEntries(
        Object.entries(library.assignments ?? {}).map(([projectId, assignment]) => [
          projectId,
          {
            skillIds: assignment.skillIds ?? [],
            mcpToolIds: (assignment.mcpToolIds ?? [])
              .filter((resourceId) => verifiedMcpToolIds.has(resourceId)),
          },
        ]),
      );

      return [
        recruiterId,
        {
          skills: library.skills ?? [],
          mcpTools: library.mcpTools ?? [],
          assignments,
        },
      ];
    }),
  );

  return { libraries };
}

export const useRecruiterResourcesStore = create<RecruiterResourcesState>()(
  persist(
    (set) => ({
      libraries: {},

      addResource: (recruiterId, type, resource) => set((state) => {
        const library = state.libraries[recruiterId] ?? createEmptyLibrary();
        const collectionKey = resourceCollectionKey(type);
        const name = resource.name.trim();
        const description = resource.description.trim();
        const skillPackage = type === 'skill' ? resource.skillPackage : undefined;
        const mcpTool = type === 'mcpTool' ? resource.mcpTool : undefined;
        if (
          !recruiterId
          || !name
          || !description
          || (type === 'skill' && !skillPackage)
          || (type === 'mcpTool' && !mcpTool)
          || (
            type === 'skill'
            && library.skills.some((item) => item.name.toLowerCase() === name.toLowerCase())
          )
          || (
            skillPackage
            && library.skills.some((item) => item.skillPackage?.slug === skillPackage.slug)
          )
          || (
            mcpTool
            && library.mcpTools.some(
              (item) => item.mcpTool?.serverLabel.toLowerCase() === mcpTool.serverLabel.toLowerCase()
                && item.mcpTool.toolName === mcpTool.toolName,
            )
          )
        ) {
          return state;
        }
        const newResource: RecruiterResource = {
          id: crypto.randomUUID(),
          name,
          description,
          createdAt: new Date().toISOString(),
          skillPackage,
          mcpTool,
        };

        return {
          libraries: {
            ...state.libraries,
            [recruiterId]: {
              ...library,
              [collectionKey]: [...library[collectionKey], newResource],
            },
          },
        };
      }),

      updateResource: (recruiterId, type, resourceId, resource) => set((state) => {
        const library = state.libraries[recruiterId] ?? createEmptyLibrary();
        const collectionKey = resourceCollectionKey(type);
        const name = resource.name.trim();
        const description = resource.description.trim();
        const skillPackage = type === 'skill' ? resource.skillPackage : undefined;
        const mcpTool = type === 'mcpTool' ? resource.mcpTool : undefined;
        if (
          !recruiterId
          || !resourceId
          || !name
          || !description
          || (type === 'skill' && !skillPackage)
          || (type === 'mcpTool' && !mcpTool)
          || !library[collectionKey].some((item) => item.id === resourceId)
          || (
            type === 'skill'
            && library.skills.some(
              (item) => item.id !== resourceId
                && item.name.toLowerCase() === name.toLowerCase(),
            )
          )
          || (
            skillPackage
            && library.skills.some(
              (item) => item.id !== resourceId && item.skillPackage?.slug === skillPackage.slug,
            )
          )
          || (
            mcpTool
            && library.mcpTools.some(
              (item) => item.id !== resourceId
                && item.mcpTool?.serverLabel.toLowerCase() === mcpTool.serverLabel.toLowerCase()
                && item.mcpTool.toolName === mcpTool.toolName,
            )
          )
        ) {
          return state;
        }

        return {
          libraries: {
            ...state.libraries,
            [recruiterId]: {
              ...library,
              [collectionKey]: library[collectionKey].map((item) => (
                item.id === resourceId
                  ? {
                    ...item,
                    name,
                    description,
                    updatedAt: new Date().toISOString(),
                    skillPackage,
                    mcpTool,
                  }
                  : item
              )),
            },
          },
        };
      }),

      removeResource: (recruiterId, type, resourceId) => set((state) => {
        const library = state.libraries[recruiterId] ?? createEmptyLibrary();
        if (!recruiterId || !resourceId) return state;
        const collectionKey = resourceCollectionKey(type);
        const assignmentKey = assignmentCollectionKey(type);
        const assignments = Object.fromEntries(
          Object.entries(library.assignments).map(([projectId, assignment]) => [
            projectId,
            {
              ...assignment,
              [assignmentKey]: (assignment[assignmentKey] ?? []).filter((id) => id !== resourceId),
            },
          ]),
        );

        return {
          libraries: {
            ...state.libraries,
            [recruiterId]: {
              ...library,
              [collectionKey]: library[collectionKey].filter((item) => item.id !== resourceId),
              assignments,
            },
          },
        };
      }),

      toggleProjectResource: (recruiterId, projectId, type, resourceId) => set((state) => {
        const library = state.libraries[recruiterId] ?? createEmptyLibrary();
        const collectionKey = resourceCollectionKey(type);
        const resource = library[collectionKey].find((item) => item.id === resourceId);
        if (
          !recruiterId
          || !projectId
          || !resourceId
          || !resource
        ) {
          return state;
        }
        const assignmentKey = assignmentCollectionKey(type);
        const assignment = library.assignments[projectId] ?? {
          skillIds: [],
          mcpToolIds: [],
        };
        const selectedIds = assignment[assignmentKey] ?? [];
        if (
          type === 'mcpTool'
          && !resource.mcpTool
          && !selectedIds.includes(resourceId)
        ) {
          return state;
        }
        const nextIds = selectedIds.includes(resourceId)
          ? selectedIds.filter((id) => id !== resourceId)
          : [...selectedIds, resourceId];

        return {
          libraries: {
            ...state.libraries,
            [recruiterId]: {
              ...library,
              assignments: {
                ...library.assignments,
                [projectId]: {
                  ...assignment,
                  [assignmentKey]: nextIds,
                },
              },
            },
          },
        };
      }),
    }),
    {
      name: 'mutex-recruiter-resource-libraries',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ libraries: state.libraries }),
      migrate: (persistedState) => migrateLegacyLibraries(persistedState),
    },
  ),
);
