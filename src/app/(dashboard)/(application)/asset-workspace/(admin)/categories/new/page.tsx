import { redirect } from "next/navigation";

export default function AddCategoryPage() {
  redirect("/asset-workspace/categories?add=1");
}
