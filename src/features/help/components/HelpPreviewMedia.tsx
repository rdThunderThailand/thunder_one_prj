import type { HelpAdminMedia } from "../admin-types";

function groupByStep(media: HelpAdminMedia[]): [number, HelpAdminMedia[]][] {
  const groups = new Map<number, HelpAdminMedia[]>();
  for (const m of media) {
    if (m.kind !== "step_image" || m.step_index === null) continue;
    groups.set(m.step_index, [...(groups.get(m.step_index) ?? []), m]);
  }
  return [...groups.entries()].sort(([a], [b]) => a - b);
}

/**
 * The media rows of one language, as Core returns them (help_guide_media). The public Help body has no
 * image block, so this is the only place a reader-to-be can check which screenshot sits on which step.
 * `step_index` counts from 0, shown here as Step 1, 2, ...
 */
export function HelpPreviewMedia({ media }: { media: HelpAdminMedia[] }) {
  const thumbnail = media.find((m) => m.kind === "thumbnail");
  const videos = media.filter((m) => m.kind === "video");
  const steps = groupByStep(media);

  if (media.length === 0) {
    return <p className="text-sm text-muted-foreground">No media rows for this language.</p>;
  }

  return (
    <div className="grid gap-4">
      {thumbnail && (
        <figure className="grid gap-1.5">
          <figcaption className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">Thumbnail</figcaption>
          {/* Plain <img>: next/image only allows Supabase signed URLs (next.config.ts), these are public bucket URLs. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnail.url}
            alt={thumbnail.alt_text}
            loading="lazy"
            className="max-h-40 w-fit rounded-lg border border-border-subtle"
          />
        </figure>
      )}
      {steps.map(([index, images]) => (
        <section
          key={index}
          className="grid gap-2"
        >
          <h3 className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">Step {index + 1}</h3>
          <div className="flex flex-wrap gap-3">
            {images.map((m) => (
              <figure
                key={m.url}
                className="grid max-w-sm gap-1"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.url}
                  alt={m.alt_text}
                  loading="lazy"
                  className="rounded-lg border border-border-subtle"
                />
                <figcaption className="text-xs text-muted-foreground">{m.alt_text || "(no alt text)"}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
      {videos.length > 0 && (
        <ul className="space-y-1 text-sm">
          {videos.map((m) => (
            <li key={m.url}>
              <a
                href={m.url}
                className="text-primary hover:underline"
              >
                {m.alt_text || m.url}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
