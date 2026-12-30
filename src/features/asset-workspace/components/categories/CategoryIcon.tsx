import { FolderIcon, TagIcon } from "@/components/ui/icons";
import { categoryIconOption } from "../../domain/category-icons";
import { CategoryAssetIcon } from "./CategoryAssetIcon";

/** A category's own icon on the Categories pages: the chosen one, else a folder at the top level and a tag below it. */
export function CategoryIcon({ iconKey, child, className }: { iconKey: string | null | undefined; child: boolean; className?: string }) {
  if (categoryIconOption(iconKey)) {
    return (
      <CategoryAssetIcon
        iconKey={iconKey}
        className={className}
      />
    );
  }
  const Icon = child ? TagIcon : FolderIcon;
  return (
    <Icon
      aria-hidden="true"
      className={className}
    />
  );
}
