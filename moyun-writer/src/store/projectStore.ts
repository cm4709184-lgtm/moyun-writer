import { create } from 'zustand';
import type { Project, Chapter, Material, Version, GenerationState } from '@/types';
import * as db from '@/db';

interface ProjectState {
  projects: Project[];
  activeProjectId: string | null;
  chapters: Chapter[];
  activeChapterId: string | null;
  materials: Material[];
  versions: Version[];
  generation: GenerationState;
  saveStatus: 'saved' | 'saving' | 'unsaved' | 'error';

  loadProjects: () => Promise<void>;
  createProject: (name: string, description?: string, genre?: string) => Promise<Project>;
  updateProject: (project: Project) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  setActiveProject: (id: string | null) => Promise<void>;

  loadChapters: (projectId: string) => Promise<void>;
  createChapter: (title: string) => Promise<Chapter>;
  updateChapter: (chapter: Chapter) => Promise<void>;
  deleteChapter: (id: string) => Promise<void>;
  reorderChapters: (chapters: Chapter[]) => Promise<void>;
  setActiveChapter: (id: string | null) => void;

  loadMaterials: (projectId: string) => Promise<void>;
  createMaterial: (type: Material['type'], name: string, content?: string) => Promise<Material>;
  updateMaterial: (material: Material) => Promise<void>;
  deleteMaterial: (id: string) => Promise<void>;

  loadVersions: (projectId: string) => Promise<void>;
  createVersion: (description: string) => Promise<Version>;
  restoreVersion: (version: Version) => Promise<void>;
  deleteVersion: (id: string) => Promise<void>;

  startGeneration: (abortController: AbortController) => void;
  appendGenerationChunk: (chunk: string) => void;
  setGenerationError: (error: string) => void;
  stopGeneration: () => void;

  setSaveStatus: (status: 'saved' | 'saving' | 'unsaved' | 'error') => void;

  getActiveProject: () => Project | undefined;
  getActiveChapter: () => Chapter | undefined;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  activeProjectId: null,
  chapters: [],
  activeChapterId: null,
  materials: [],
  versions: [],
  generation: {
    isGenerating: false,
    streamContent: '',
    error: null,
    abortController: null,
  },
  saveStatus: 'saved',

  loadProjects: async () => {
    const projects = await db.getAllProjects();
    set({ projects });
  },

  createProject: async (name, description = '', genre = '') => {
    const project = await db.createProject(name, description, genre);
    set((state) => ({
      projects: [project, ...state.projects],
      activeProjectId: project.id,
      chapters: [],
      activeChapterId: null,
      materials: [],
      versions: [],
    }));
    return project;
  },

  updateProject: async (project) => {
    await db.updateProject(project);
    set((state) => ({
      projects: state.projects.map((p) => (p.id === project.id ? project : p)),
    }));
  },

  deleteProject: async (id) => {
    await db.deleteProject(id);
    set((state) => {
      const wasActive = state.activeProjectId === id;
      const remaining = state.projects.filter((p) => p.id !== id);
      return {
        projects: remaining,
        activeProjectId: wasActive ? (remaining[0]?.id ?? null) : state.activeProjectId,
        chapters: wasActive ? [] : state.chapters,
        activeChapterId: wasActive ? null : state.activeChapterId,
        materials: wasActive ? [] : state.materials,
        versions: wasActive ? [] : state.versions,
      };
    });
  },

  setActiveProject: async (id) => {
    set({ activeProjectId: id, activeChapterId: null, chapters: [], materials: [], versions: [] });
    if (id) {
      const chapters = await db.getChapters(id);
      const materials = await db.getMaterials(id);
      set({
        chapters,
        materials,
        activeChapterId: chapters[0]?.id ?? null,
      });
    }
  },

  loadChapters: async (projectId) => {
    const chapters = await db.getChapters(projectId);
    set({ chapters });
  },

  createChapter: async (title) => {
    const { activeProjectId, chapters } = get();
    if (!activeProjectId) throw new Error('没有选中项目');
    const order = chapters.length;
    const chapter = await db.createChapter(activeProjectId, title, order);
    set((state) => ({
      chapters: [...state.chapters, chapter],
      activeChapterId: chapter.id,
    }));
    return chapter;
  },

  updateChapter: async (chapter) => {
    await db.updateChapter(chapter);
    set((state) => ({
      chapters: state.chapters.map((c) => (c.id === chapter.id ? chapter : c)),
      saveStatus: 'unsaved',
    }));
  },

  deleteChapter: async (id) => {
    await db.deleteChapter(id);
    set((state) => {
      const remaining = state.chapters.filter((c) => c.id !== id);
      const wasActive = state.activeChapterId === id;
      return {
        chapters: remaining,
        activeChapterId: wasActive ? (remaining[0]?.id ?? null) : state.activeChapterId,
      };
    });
  },

  reorderChapters: async (chapters) => {
    await db.reorderChapters(chapters);
    set({ chapters });
  },

  setActiveChapter: (id) => set({ activeChapterId: id }),

  loadMaterials: async (projectId) => {
    const materials = await db.getMaterials(projectId);
    set({ materials });
  },

  createMaterial: async (type, name, content = '') => {
    const { activeProjectId } = get();
    if (!activeProjectId) throw new Error('没有选中项目');
    const material = await db.createMaterial(activeProjectId, type, name, content);
    set((state) => ({ materials: [...state.materials, material] }));
    return material;
  },

  updateMaterial: async (material) => {
    await db.updateMaterial(material);
    set((state) => ({
      materials: state.materials.map((m) => (m.id === material.id ? material : m)),
    }));
  },

  deleteMaterial: async (id) => {
    await db.deleteMaterial(id);
    set((state) => ({ materials: state.materials.filter((m) => m.id !== id) }));
  },

  loadVersions: async (projectId) => {
    const versions = await db.getVersions(projectId);
    set({ versions });
  },

  createVersion: async (description) => {
    const { activeProjectId, chapters, materials } = get();
    if (!activeProjectId) throw new Error('没有选中项目');
    const version = await db.createVersion(activeProjectId, description, chapters, materials);
    set((state) => ({ versions: [version, ...state.versions] }));
    return version;
  },

  restoreVersion: async (version) => {
    const { activeProjectId } = get();
    if (!activeProjectId) return;

    for (const chapter of version.snapshot.chapters) {
      await db.updateChapter({ ...chapter, projectId: activeProjectId });
    }
    for (const material of version.snapshot.materials) {
      await db.updateMaterial({ ...material, projectId: activeProjectId });
    }

    set({
      chapters: version.snapshot.chapters,
      materials: version.snapshot.materials,
      activeChapterId: version.snapshot.chapters[0]?.id ?? null,
    });
  },

  deleteVersion: async (id) => {
    await db.deleteVersion(id);
    set((state) => ({ versions: state.versions.filter((v) => v.id !== id) }));
  },

  startGeneration: (abortController) =>
    set({
      generation: {
        isGenerating: true,
        streamContent: '',
        error: null,
        abortController,
      },
    }),

  appendGenerationChunk: (chunk) =>
    set((state) => ({
      generation: {
        ...state.generation,
        streamContent: state.generation.streamContent + chunk,
      },
    })),

  setGenerationError: (error) =>
    set({
      generation: {
        isGenerating: false,
        streamContent: '',
        error,
        abortController: null,
      },
    }),

  stopGeneration: () =>
    set((state) => {
      state.generation.abortController?.abort();
      return {
        generation: {
          isGenerating: false,
          streamContent: state.generation.streamContent,
          error: null,
          abortController: null,
        },
      };
    }),

  setSaveStatus: (status) => set({ saveStatus: status }),

  getActiveProject: () => {
    const { projects, activeProjectId } = get();
    return projects.find((p) => p.id === activeProjectId);
  },

  getActiveChapter: () => {
    const { chapters, activeChapterId } = get();
    return chapters.find((c) => c.id === activeChapterId);
  },
}));
