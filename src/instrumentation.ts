// Runs once per server instance (Next.js instrumentation). Checks Core's version against
// CORE_MIN_VERSION in the background so a too-old Core shows up in the server log at startup;
// not awaited, so a slow or missing Core never delays the server becoming ready.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { env } = await import("@/config/env");
  const { getCoreVersionStatus } = await import("@/lib/core/core-version");
  void getCoreVersionStatus({ coreApiUrl: env.coreApiUrl, minVersion: env.coreMinVersion });
}
