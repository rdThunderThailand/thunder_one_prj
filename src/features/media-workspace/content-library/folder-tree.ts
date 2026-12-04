import type { ContentFolder } from "@/types/domain";

export function foldersByParent(folders: readonly ContentFolder[]): ReadonlyMap<string | null, readonly ContentFolder[]> {
  const result = new Map<string | null, ContentFolder[]>();
  for (const folder of folders) result.set(folder.parent_id, [...(result.get(folder.parent_id) ?? []), folder]);
  for (const children of result.values()) children.sort((a, b) => a.name.localeCompare(b.name));
  return result;
}

/** The folder and its ancestors, root first; empty when the id is unknown. */
export function folderTrail(folders: readonly ContentFolder[], folderId: string): ContentFolder[] {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  const trail: ContentFolder[] = [];
  let current = byId.get(folderId);
  while (current) {
    trail.unshift(current);
    current = current.parent_id ? byId.get(current.parent_id) : undefined;
  }
  return trail;
}

export function folderPath(folders: readonly ContentFolder[], folderId?: string | null): string {
  const names = folderId ? folderTrail(folders, folderId).map((folder) => folder.name) : [];
  return names.length ? names.join(" / ") : "Uncategorized";
}

/** A folder plus every folder nested under it, for subtree-inclusive filtering and counts. */
export function folderSubtreeIds(folders: readonly ContentFolder[], rootId: string): Set<string> {
  const children = foldersByParent(folders);
  const ids = new Set<string>();
  const walk = (id: string) => {
    ids.add(id);
    for (const child of children.get(id) ?? []) walk(child.id);
  };
  walk(rootId);
  return ids;
}

export function isDescendant(folders: readonly ContentFolder[], ancestorId: string, candidateId: string): boolean {
  const byId = new Map(folders.map((folder) => [folder.id, folder]));
  let parentId = byId.get(candidateId)?.parent_id ?? null;
  while (parentId) {
    if (parentId === ancestorId) return true;
    parentId = byId.get(parentId)?.parent_id ?? null;
  }
  return false;
}
