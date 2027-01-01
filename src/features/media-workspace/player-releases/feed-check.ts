type Picked = { name: string; size: number };

const TRACK = "windows-x64";
const BOM = "﻿";

/**
 * ADR 0028 §4 amendment 4 items 1-2: compare the picked files with the vpk feed before uploading. Names, version and
 * sizes only; Core checks SHA-256 at Approve. Returns the reason Upload is disabled, or null.
 */
export function feedProblem(feedText: string | null, version: string, picked: Picked[]): string | null {
  if (picked.some((file) => file.name === "manifest.json" || file.name === "manifest.sig")) {
    return "เลือกเฉพาะ 2 ไฟล์ที่ได้จาก vpk pack";
  }
  const pkgName = `SignagePlayer-${version}-${TRACK}-full.nupkg`;
  const feedName = `releases.${TRACK}.json`;
  const extra = picked.find((file) => file.name !== pkgName && file.name !== feedName);
  if (extra) return `${extra.name} ไม่ใช่ไฟล์ของเวอร์ชัน ${version} ต้องเป็น ${pkgName} กับ ${feedName}`;
  const pkg = picked.find((file) => file.name === pkgName);
  if (!pkg) return `ยังไม่ได้เลือก ${pkgName}`;
  if (feedText === null) return `ยังไม่ได้เลือก ${feedName}`;

  let feed: unknown;
  try {
    feed = JSON.parse(feedText.startsWith(BOM) ? feedText.slice(1) : feedText);
  } catch {
    return `${feedName} ไม่ใช่ JSON ที่ถูกต้อง`;
  }
  const assets = (feed as { Assets?: unknown } | null)?.Assets;
  if (!Array.isArray(assets) || assets.length !== 1) return `${feedName} ต้องมี package เดียว`;
  const [asset] = assets as { Type?: unknown; Version?: unknown; FileName?: unknown; Size?: unknown }[];
  if (asset?.Type !== "Full") return `${feedName} เป็น package แบบ ${String(asset?.Type)} ต้องใช้แบบ Full (--delta none)`;
  if (asset.Version !== version) return `${feedName} เป็นของเวอร์ชัน ${String(asset.Version)} ไม่ใช่ ${version}`;
  if (asset.FileName !== pkg.name) return `${feedName} ระบุไฟล์ ${String(asset.FileName)} ไม่ใช่ ${pkg.name}`;
  if (asset.Size !== pkg.size) return `${pkg.name} มีขนาด ${pkg.size} bytes แต่ ${feedName} ระบุ ${String(asset.Size)}`;
  return null;
}
