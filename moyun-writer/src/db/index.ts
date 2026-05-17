import { openDB, type IDBPDatabase } from 'idb';
import type { Project, Chapter, Material, Version, AppSettings, AutoWriterSession } from '@/types';

const DB_NAME = 'novel_writer_db';
const DB_VERSION = 2;

let dbInstance: IDBPDatabase | null = null;

export async function getDB() {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('projects')) {
        const projectStore = db.createObjectStore('projects', { keyPath: 'id' });
        projectStore.createIndex('byUpdated', 'updatedAt');
      }
      if (!db.objectStoreNames.contains('chapters')) {
        const chapterStore = db.createObjectStore('chapters', { keyPath: 'id' });
        chapterStore.createIndex('byProject', 'projectId');
        chapterStore.createIndex('byOrder', 'order');
      }
      if (!db.objectStoreNames.contains('materials')) {
        const materialStore = db.createObjectStore('materials', { keyPath: 'id' });
        materialStore.createIndex('byProject', 'projectId');
        materialStore.createIndex('byType', 'type');
      }
      if (!db.objectStoreNames.contains('versions')) {
        const versionStore = db.createObjectStore('versions', { keyPath: 'id' });
        versionStore.createIndex('byProject', 'projectId');
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('autoWriterSession')) {
        db.createObjectStore('autoWriterSession', { keyPath: 'projectId' });
      }
    },
  });

  return dbInstance;
}

function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

export async function getAllProjects(): Promise<Project[]> {
  const db = await getDB();
  const projects = await db.getAll('projects');
  return projects.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function createProject(name: string, description = '', genre = ''): Promise<Project> {
  const db = await getDB();
  const now = Date.now();
  const project: Project = {
    id: uid(),
    name,
    description,
    genre,
    createdAt: now,
    updatedAt: now,
  };
  await db.add('projects', project);
  return project;
}

export async function updateProject(project: Project): Promise<void> {
  const db = await getDB();
  project.updatedAt = Date.now();
  await db.put('projects', project);
}

export async function deleteProject(projectId: string): Promise<void> {
  const db = await getDB();
  await db.delete('projects', projectId);

  const chapters = await db.getAllFromIndex('chapters', 'byProject', projectId);
  for (const ch of chapters) await db.delete('chapters', ch.id);

  const materials = await db.getAllFromIndex('materials', 'byProject', projectId);
  for (const m of materials) await db.delete('materials', m.id);

  const versions = await db.getAllFromIndex('versions', 'byProject', projectId);
  for (const v of versions) await db.delete('versions', v.id);
}

export async function getChapters(projectId: string): Promise<Chapter[]> {
  const db = await getDB();
  const chapters = await db.getAllFromIndex('chapters', 'byProject', projectId);
  return chapters.sort((a, b) => a.order - b.order);
}

export async function getChapter(id: string): Promise<Chapter | undefined> {
  const db = await getDB();
  return db.get('chapters', id);
}

export async function createChapter(projectId: string, title: string, order: number): Promise<Chapter> {
  const db = await getDB();
  const now = Date.now();
  const chapter: Chapter = {
    id: uid(),
    projectId,
    title,
    content: '',
    order,
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  };
  await db.add('chapters', chapter);
  return chapter;
}

export async function updateChapter(chapter: Chapter): Promise<void> {
  const db = await getDB();
  chapter.updatedAt = Date.now();
  await db.put('chapters', chapter);
}

export async function deleteChapter(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('chapters', id);
}

export async function reorderChapters(chapters: Chapter[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('chapters', 'readwrite');
  for (let i = 0; i < chapters.length; i++) {
    chapters[i].order = i;
    chapters[i].updatedAt = Date.now();
    await tx.store.put(chapters[i]);
  }
  await tx.done;
}

export async function getMaterials(projectId: string): Promise<Material[]> {
  const db = await getDB();
  return db.getAllFromIndex('materials', 'byProject', projectId);
}

export async function createMaterial(
  projectId: string,
  type: Material['type'],
  name: string,
  content = ''
): Promise<Material> {
  const db = await getDB();
  const now = Date.now();
  const material: Material = {
    id: uid(),
    projectId,
    type,
    name,
    content,
    createdAt: now,
    updatedAt: now,
  };
  await db.add('materials', material);
  return material;
}

export async function updateMaterial(material: Material): Promise<void> {
  const db = await getDB();
  material.updatedAt = Date.now();
  await db.put('materials', material);
}

export async function deleteMaterial(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('materials', id);
}

export async function createVersion(
  projectId: string,
  description: string,
  chapters: Chapter[],
  materials: Material[]
): Promise<Version> {
  const db = await getDB();
  const version: Version = {
    id: uid(),
    projectId,
    description,
    snapshot: {
      chapters: JSON.parse(JSON.stringify(chapters)),
      materials: JSON.parse(JSON.stringify(materials)),
    },
    createdAt: Date.now(),
  };
  await db.add('versions', version);
  return version;
}

export async function getVersions(projectId: string): Promise<Version[]> {
  const db = await getDB();
  const versions = await db.getAllFromIndex('versions', 'byProject', projectId);
  return versions.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteVersion(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('versions', id);
}

const SETTINGS_KEY = 'app_settings';

export async function getSettings(): Promise<AppSettings | undefined> {
  const db = await getDB();
  return db.get('settings', SETTINGS_KEY);
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', { ...settings, id: SETTINGS_KEY });
}

export async function saveAutoWriterSession(session: AutoWriterSession): Promise<void> {
  const db = await getDB();
  await db.put('autoWriterSession', { ...session, savedAt: Date.now() });
}

export async function loadAutoWriterSession(projectId: string): Promise<AutoWriterSession | undefined> {
  const db = await getDB();
  return db.get('autoWriterSession', projectId);
}

export async function deleteAutoWriterSession(projectId: string): Promise<void> {
  const db = await getDB();
  await db.delete('autoWriterSession', projectId);
}
