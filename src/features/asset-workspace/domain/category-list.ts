import type { AssetCategory, CategoryListQuery, CategoryRow } from "./asset-category.ts";

const names = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

/** Keep Core's rolled-up counts intact; pagination counts rendered category rows. */
export function categoryListView(categories: readonly AssetCategory[], query: CategoryListQuery, revealId?: string) {
  const positions = new Map(categories.map((category, index) => [category.id, index]));
  const byId = new Map(categories.map((category) => [category.id, category]));
  const children = new Map<string, AssetCategory[]>();
  const roots: AssetCategory[] = [];

  for (const category of categories) {
    if (!category.parentId || !byId.has(category.parentId) || category.parentId === category.id) {
      roots.push(category);
    } else {
      const siblings = children.get(category.parentId) ?? [];
      siblings.push(category);
      children.set(category.parentId, siblings);
    }
  }

  // Main categories and siblings share one parent, so this order needs a search or status across the whole tree.
  const parentSort = Boolean(query.q || query.status) && !query.parent;
  const sort = query.sort === "parent" && !parentSort ? "default" : query.sort;
  const descending = query.direction === "desc" && sort === query.sort;

  function compare(left: AssetCategory, right: AssetCategory) {
    // No chosen sort lists names A–Z, so parents and their children read top to bottom.
    const order = sort === "name" || sort === "default" ? names.compare(left.name, right.name)
      : sort === "parent" ? names.compare(left.parent?.name ?? "", right.parent?.name ?? "")
        : sort === "assets" ? left.assetCount - right.assetCount
          : sort === "status" ? names.compare(left.status, right.status) : 0;
    return (descending ? -order : order)
      || (positions.get(left.id)! - positions.get(right.id)!);
  }

  const filtered = Boolean(query.q || query.status || query.parent);
  const rows: CategoryRow[] = [];
  const expanded = new Set(query.expanded);
  const seen = new Set<string>();

  function visit(category: AssetCategory, depth: number) {
    if (seen.has(category.id)) return;
    seen.add(category.id);
    const descendants = children.get(category.id) ?? [];
    rows.push({ category, depth, hasChildren: descendants.length > 0 });
    if (expanded.has(category.id)) {
      for (const child of [...descendants].sort(compare)) visit(child, depth + 1);
    }
  }

  if (filtered) {
    const search = query.q.toLocaleLowerCase();
    for (const category of [...categories].sort(compare)) {
      const parentMatches = !query.parent || (query.parent === "top-level"
        ? category.parentId === null : category.parentId === query.parent);
      if (category.name.toLocaleLowerCase().includes(search)
        && (!query.status || category.status === query.status) && parentMatches) {
        rows.push({ category, depth: 0, hasChildren: false });
      }
    }
  } else {
    for (const root of [...roots].sort(compare)) visit(root, 0);
    // Core forbids cycles. Keep malformed isolated cycles finite and visible if one is returned.
    const reachable = new Set<string>();
    function mark(category: AssetCategory) {
      if (reachable.has(category.id)) return;
      reachable.add(category.id);
      for (const child of children.get(category.id) ?? []) mark(child);
    }
    for (const root of roots) mark(root);
    for (const category of [...categories].sort(compare)) {
      if (!reachable.has(category.id)) { visit(category, 0); mark(category); }
    }
  }

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / query.pageSize));
  const revealIndex = revealId ? rows.findIndex((row) => row.category.id === revealId) : -1;
  const page = revealIndex >= 0 ? Math.floor(revealIndex / query.pageSize) + 1 : Math.min(query.page, totalPages);
  return {
    rows: rows.slice((page - 1) * query.pageSize, page * query.pageSize),
    total, totalPages, page, pageSize: query.pageSize, filtered, parentSort,
    // Whole organization, whatever the filters. A root's count already includes its descendants.
    mainCount: roots.length,
    assetTotal: roots.reduce((sum, root) => sum + root.assetCount, 0),
    openChildren: rows.filter((row) => row.depth > 0).length,
    parentOptions: categories.filter((category) => category.childCount > 0)
      .sort((left, right) => names.compare(left.name, right.name)),
  };
}

/** Find the existing list page for a newly created category, preserving the user's filters and open branches. */
export function revealCategory(categories: readonly AssetCategory[], query: CategoryListQuery, categoryId: string) {
  const byId = new Map(categories.map((category) => [category.id, category]));
  const category = byId.get(categoryId);
  if (!category) return null;

  const expanded = new Set(query.expanded);
  if (!(query.q || query.status || query.parent)) {
    const seen = new Set([categoryId]);
    for (let id = category.parentId; id && !seen.has(id); id = byId.get(id)?.parentId ?? null) {
      seen.add(id);
      if (byId.has(id)) expanded.add(id);
    }
  }

  const nextQuery = { ...query, expanded: [...expanded] };
  const view = categoryListView(categories, nextQuery, categoryId);
  if (!view.rows.some((row) => row.category.id === categoryId)) return null;
  return { expanded: nextQuery.expanded, page: view.page };
}
