const APP_ORIGIN = "http://app.invalid";

/** A same-origin path under `/media-workspace/`, or null. Anything else (other hosts, schemes, `//x`) is dropped. */
export function safeReturnTo(raw: string | null): string | null {
  if (!raw || !raw.startsWith("/") || raw.includes("\\")) return null;
  let url: URL;
  try {
    url = new URL(raw, APP_ORIGIN);
  } catch {
    return null;
  }
  if (url.origin !== APP_ORIGIN || !url.pathname.startsWith("/media-workspace/")) return null;
  return url.pathname + url.search;
}

/** Where the Back link on Program Detail goes, named by what is there. Programs otherwise, keeping the list's own filters when it came from there. */
export function backLink(returnTo: string | null): { href: string; page: "Calendar" | "Now & Next" | "Programs" } {
  if (returnTo?.startsWith("/media-workspace/calendar")) return { href: returnTo, page: "Calendar" };
  if (returnTo?.startsWith("/media-workspace/now-next")) return { href: returnTo, page: "Now & Next" };
  const isList = returnTo?.startsWith("/media-workspace/program");
  return { href: isList && returnTo ? returnTo : "/media-workspace/program", page: "Programs" };
}
