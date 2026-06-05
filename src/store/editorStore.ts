import { create } from 'zustand';
import type { ProjectFile } from '../types';

interface EditorState {
  currentFile: ProjectFile | null;
  openFiles: ProjectFile[];
  projectFiles: ProjectFile[]; // We keep this for backward compatibility or open files cache
  fileTree: string[];
  isDirty: boolean;
  setCurrentFile: (file: ProjectFile) => void;
  setProjectFiles: (files: ProjectFile[]) => void;
  setFileTree: (tree: string[]) => void;
  updateFileContent: (path: string, content: string) => void;
  openFile: (file: ProjectFile) => void;
  closeFile: (path: string) => void;
  setIsDirty: (isDirty: boolean) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  currentFile: null,
  openFiles: [],
  projectFiles: [],
  fileTree: [],
  isDirty: false,
  setCurrentFile: (file) => set({ currentFile: file }),
  setProjectFiles: (files) => set({ projectFiles: files }),
  setFileTree: (tree) => set({ fileTree: tree }),
  updateFileContent: (path, content) =>
    set((state) => ({
      projectFiles: state.projectFiles.map((f) =>
        f.path === path ? { ...f, content } : f
      ),
      currentFile:
        state.currentFile?.path === path
          ? { ...state.currentFile, content }
          : state.currentFile,
      isDirty: true,
    })),
  openFile: (file) =>
    set((state) => ({
      openFiles: state.openFiles.find((f) => f.path === file.path)
        ? state.openFiles
        : [...state.openFiles, file],
      currentFile: file,
    })),
  closeFile: (path) =>
    set((state) => ({
      openFiles: state.openFiles.filter((f) => f.path !== path),
      currentFile:
        state.currentFile?.path === path
          ? state.openFiles.find((f) => f.path !== path) || null
          : state.currentFile,
    })),
  setIsDirty: (isDirty) => set({ isDirty }),
}));
