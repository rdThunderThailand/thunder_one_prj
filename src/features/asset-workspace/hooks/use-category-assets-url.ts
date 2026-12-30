import { useSearchParams } from "next/navigation";
import { categoryDetailTab, clearCategoryAssetsSearch, readCategoryAssetsSearch, updateCategoryAssetsSearch } from "../services/category-assets-query";
import { useCategoryUrlWrite } from "./use-category-url-write";

export function useCategoryAssetsUrl(categoryId: string) {
  const params = useSearchParams();
  const write = useCategoryUrlWrite();
  const search = params.toString();
  return { search, tab: categoryDetailTab(search), parsed: readCategoryAssetsSearch(categoryId, search),
    set: (updates: Record<string, string | undefined>, replace = false) => write(updateCategoryAssetsSearch(window.location.search, updates), replace),
    clear: () => write(clearCategoryAssetsSearch(window.location.search)),
    /** `?edit=1` opens Edit Category from a link. */
    edit: params.get("edit") === "1",
    closeEdit: () => {
      const rest = new URLSearchParams(window.location.search);
      rest.delete("edit");
      write(rest, true);
    },
    setTab: (tab: string) => write(updateCategoryAssetsSearch(window.location.search, { tab: tab === "assets" ? "assets" : undefined })),
  };
}
