import { useSearchParams } from "next/navigation";
import { CATEGORY_QUERY_KEYS, readCategoryListSearch } from "../services/category-list-query";
import { useCategoryUrlWrite } from "./use-category-url-write";

export function useCategoryListUrl() {
  const params = useSearchParams();
  const write = useCategoryUrlWrite();

  function set(updates: Record<string, string | undefined>, replace = false) {
    const search = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(updates)) {
      if (value) search.set(key, value);
      else search.delete(key);
    }
    if (!("page" in updates)) search.delete("page");
    write(search, replace);
  }

  function clear() {
    const search = new URLSearchParams(window.location.search);
    for (const key of CATEGORY_QUERY_KEYS) search.delete(key);
    write(search);
  }

  const search = params.toString();
  return { search, parsed: readCategoryListSearch(search), set, clear };
}
