import { Tag } from "@/components/ui/Tag";
import type { HelpAdminMedia } from "../admin-types";
import { t } from "../copy";
import type { Locale } from "../types";

/**
 * One screenshot and the text under it: menu path and supplementary-image tag, title (the alt text), the
 * numbered highlights and the notice. Without `details` only the title is there.
 */
function StepImage({ image, locale }: { image: HelpAdminMedia; locale: Locale }) {
  const details = image.details;
  const highlights = details?.highlights ?? [];
  return (
    <figure className="grid max-w-2xl gap-1">
      {/* Plain <img>: next/image only allows Supabase signed URLs (next.config.ts), these are public bucket URLs. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.url}
        alt={image.alt_text}
        loading="lazy"
        className="h-auto max-w-full rounded-lg border border-border-subtle"
      />
      <figcaption className="grid justify-items-start gap-1 text-xs leading-5 text-muted-foreground">
        {(details?.menu_path || details?.required === false) && (
          <p className="flex flex-wrap items-center gap-2 text-2xs">
            {details.menu_path && <span>{details.menu_path}</span>}
            {details.required === false && (
              <Tag className="rounded-full border-border px-2 py-0 text-2xs font-semibold text-muted-foreground">
                {t("supplementaryImage", locale)}
              </Tag>
            )}
          </p>
        )}
        <p className={details ? "font-semibold text-foreground" : undefined}>{image.alt_text || "(no alt text)"}</p>
        {highlights.length > 0 && (
          <ol className="grid gap-1">
            {highlights.map((highlight) => (
              <li
                key={highlight.no}
                className="flex gap-2"
              >
                <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full border border-primary text-2xs font-bold text-primary">
                  {highlight.no}
                </span>
                <span>{highlight.label}</span>
              </li>
            ))}
          </ol>
        )}
        {details?.notice && <p>{details.notice}</p>}
      </figcaption>
    </figure>
  );
}

/** The screenshots of one step, shown under that step's text. */
export function HelpPreviewStepImages({ images, locale }: { images: HelpAdminMedia[]; locale: Locale }) {
  if (images.length === 0) return null;
  return (
    <div className="mt-2 grid justify-items-start gap-3">
      {images.map((image) => (
        <StepImage
          key={image.url}
          image={image}
          locale={locale}
        />
      ))}
    </div>
  );
}

/**
 * The media rows of one language that have no place inside the body: the thumbnail, videos, and any
 * screenshot whose `step_index` matches no step (shown so a wrong index is noticed, not hidden).
 * `step_index` counts from 0, shown here as Step 1, 2, ...
 */
export function HelpPreviewMedia({ media, locale }: { media: HelpAdminMedia[]; locale: Locale }) {
  const thumbnail = media.find((m) => m.kind === "thumbnail");
  const videos = media.filter((m) => m.kind === "video");
  const unmatched = media.filter((m) => m.kind === "step_image");

  if (media.length === 0) {
    return <p className="text-sm text-muted-foreground">No media rows for this language.</p>;
  }

  return (
    <div className="grid gap-4">
      {thumbnail && (
        <figure className="grid gap-1.5">
          <figcaption className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">Thumbnail</figcaption>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={thumbnail.url}
            alt={thumbnail.alt_text}
            loading="lazy"
            className="max-h-40 w-fit rounded-lg border border-border-subtle"
          />
        </figure>
      )}
      {unmatched.map((image) => (
        <section
          key={image.url}
          className="grid gap-2"
        >
          <h3 className="text-2xs font-semibold uppercase tracking-wide text-muted-foreground">
            Step {(image.step_index ?? 0) + 1} (no such step in the body)
          </h3>
          <StepImage
            image={image}
            locale={locale}
          />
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
