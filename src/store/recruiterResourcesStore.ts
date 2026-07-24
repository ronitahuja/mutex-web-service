import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type RecruiterResourceType = 'skill' | 'mcpTool';

export interface RecruiterResource {
  id: string;
  name: string;
  description: string;
  createdAt: string;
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
    resource: Pick<RecruiterResource, 'name' | 'description'>,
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

export const useRecruiterResourcesStore = create<RecruiterResourcesState>()(
  persist(
    (set) => ({
      libraries: {},

      addResource: (recruiterId, type, resource) => set((state) => {
        const library = state.libraries[recruiterId] ?? createEmptyLibrary();
        const collectionKey = resourceCollectionKey(type);
        const name = resource.name.trim();
        const description = resource.description.trim();
        if (
          !recruiterId
          || !name
          || !description
          || library[collectionKey].some((item) => item.name.toLowerCase() === name.toLowerCase())
        ) {
          return state;
        }
        const newResource: RecruiterResource = {
          id: crypto.randomUUID(),
          name,
          description,
          createdAt: new Date().toISOString(),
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
        if (
          !recruiterId
          || !projectId
          || !resourceId
          || !library[collectionKey].some((resource) => resource.id === resourceId)
        ) {
          return state;
        }
        const assignmentKey = assignmentCollectionKey(type);
        const assignment = library.assignments[projectId] ?? {
          skillIds: [],
          mcpToolIds: [],
        };
        const selectedIds = assignment[assignmentKey] ?? [];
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
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ libraries: state.libraries }),
    },
  ),
);
