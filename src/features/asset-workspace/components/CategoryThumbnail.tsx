import type { ComponentProps } from "react";
import { AssetThumbnail } from "./AssetThumbnail";
import { CategoryAssetIcon } from "./categories/CategoryAssetIcon";

type Props = Omit<ComponentProps<typeof AssetThumbnail>, "src" | "icon"> & {
  /** The icon of the asset's category. */
  iconKey: string | null | undefined;
  /** Only where one asset is shown, such as its profile: the photo, with the icon when there is none. Lists leave it out. */
  src?: string | null;
};

/** The picture of an asset in Asset Workspace: its category's icon. Employee pages keep `AssetThumbnail`. */
export function CategoryThumbnail({ iconKey, src = null, iconClassName = "size-5", ...props }: Props) {
  return (
    <AssetThumbnail
      {...props}
      src={src}
      icon={(
        <CategoryAssetIcon
          iconKey={iconKey}
          className={iconClassName}
        />
      )}
    />
  );
}
