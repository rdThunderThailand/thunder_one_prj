import { getHelpContent } from "../services/help-content";

/** Tells a super admin that this Help Center shows content readers cannot see. Renders nothing for anyone else. */
export async function HelpDraftBanner() {
  const { preview } = await getHelpContent();
  if (!preview) return null;
  return (
    <p
      role="status"
      lang="en"
      className="border-b border-warning/30 bg-warning-muted px-4 py-2 text-center text-xs text-foreground"
    >
      Super admin preview: {preview.data.guides.length} guides from the database, {preview.unpublished} not published. Readers do not see these drafts.
      {preview.missing > 0 && ` ${preview.missing} could not be loaded; reload to try again.`}
    </p>
  );
}
