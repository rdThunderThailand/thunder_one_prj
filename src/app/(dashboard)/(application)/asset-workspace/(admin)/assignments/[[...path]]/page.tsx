import { notFound, redirect } from "next/navigation";
import type { AssignmentSearchParams } from "@/features/asset-workspace/domain/assignment-current";
import { assignmentRedirect } from "@/features/asset-workspace/domain/assignment-redirect";

// Assignments is part of Assets now; its old addresses still work.
export default async function OldAssignmentsPage({ params, searchParams }: {
  params: Promise<{ path?: string[] }>; searchParams: Promise<AssignmentSearchParams>;
}) {
  const [{ path }, search] = await Promise.all([params, searchParams]);
  const target = assignmentRedirect(path, search);
  if (!target) notFound();
  redirect(target);
}
