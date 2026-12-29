import { MyAssetsView } from "@/features/asset-workspace/employee/my-assets/MyAssetsView";

export default function Loading() {
  return (
    <MyAssetsView
      data={null}
      choices={null}
      filtered={false}
      listSearch=""
      loading
    />
  );
}
