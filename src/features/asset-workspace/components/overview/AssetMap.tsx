"use client";

// Assets on Map (`locations` read, Mapbox as in Core's AssetDistributionMap): one marker per location that has
// coordinates and assets, labelled with its asset count; a click opens the asset list for that location.
// With `labels.viewAssets` (Overview v4) a click first opens a popup with the location's total and that link.
// The Locations page passes `href` (marker opens Location Detail) and `includeEmpty` (a location is mapped even with 0 assets).
// mapbox-gl loads only when the widget mounts. Locations without coordinates are counted under the map.
import "mapbox-gl/dist/mapbox-gl.css";
import type { Map as MapboxMap } from "mapbox-gl";
import { Inbox } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { env } from "@/config/env";
import type { LocationCount } from "../../services/asset-overview-api";
import { EmptyState } from "../states/states";

const hasCoords = (l: LocationCount): l is LocationCount & { latitude: number; longitude: number } =>
  l.latitude !== null && l.longitude !== null;

const assetsAt = (id: string) => `/asset-workspace/assets?location_id=${id}`;

const EN = {
  asset: "asset",
  assets: "assets",
  noCoordinatesOne: "location has no coordinates",
  noCoordinatesMany: "locations have no coordinates",
  emptyTitle: "No locations on the map",
  emptyBody: "Add coordinates to a location to see its assets here.",
  unavailableTitle: "Map unavailable",
  unavailableBody: "Set NEXT_PUBLIC_MAPBOX_TOKEN to show the map.",
};

export function AssetMap({
  locations,
  href = assetsAt,
  includeEmpty = false,
  className = "h-48",
  labels = EN,
}: {
  locations: LocationCount[];
  href?: (id: string) => string;
  includeEmpty?: boolean;
  className?: string;
  /** Overrides the English defaults (Overview is Thai). */
  labels?: typeof EN & { viewAssets?: string };
}) {
  const container = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const withAssets = locations.filter((l) => includeEmpty || l.count > 0);
  const pinned = withAssets.filter(hasCoords);
  const unpinned = withAssets.length - pinned.length;

  useEffect(() => {
    const points = locations.filter((l) => includeEmpty || l.count > 0).filter(hasCoords);
    if (!container.current || points.length === 0 || !env.mapboxToken) return;
    let map: MapboxMap | undefined;
    let cancelled = false;

    import("mapbox-gl").then(({ default: mapboxgl }) => {
      if (cancelled || !container.current) return;
      map = new mapboxgl.Map({
        container: container.current,
        accessToken: env.mapboxToken,
        style: "mapbox://styles/mapbox/light-v11",
        attributionControl: false,
      });
      // Mapbox terms require attribution; compact keeps it to an (i) button.
      map.addControl(new mapboxgl.AttributionControl({ compact: true }));
      map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

      const popup = new mapboxgl.Popup({ offset: 14, maxWidth: "220px" });
      const openPopup = (l: (typeof points)[number], viewAssets: string) => {
        const name = document.createElement("p");
        name.className = "pr-3 text-xs font-semibold text-foreground";
        name.textContent = l.label;
        const count = document.createElement("p");
        count.className = "text-2xs text-muted-foreground";
        count.textContent = `${l.count.toLocaleString()} ${labels.assets}`;
        const link = document.createElement("button");
        link.type = "button";
        link.className = "mt-1 cursor-pointer text-2xs font-semibold text-primary hover:underline";
        link.textContent = viewAssets;
        link.addEventListener("click", () => router.push(href(l.id)));
        const content = document.createElement("div");
        content.className = "font-sans";
        content.append(name, count, link);
        popup.setLngLat([l.longitude, l.latitude]).setDOMContent(content).addTo(map!);
      };

      const bounds = new mapboxgl.LngLatBounds();
      for (const l of points) {
        const marker = document.createElement("button");
        marker.type = "button";
        marker.textContent = String(l.count);
        marker.title = l.label;
        marker.setAttribute("aria-label", `${l.label}: ${l.count} ${l.count === 1 ? labels.asset : labels.assets}`);
        marker.className =
          "flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-panel";
        const { viewAssets } = labels;
        marker.addEventListener("click", (event) => {
          if (!viewAssets) return router.push(href(l.id));
          event.stopPropagation(); // The map closes its popup on any click it sees.
          openPopup(l, viewAssets);
        });
        new mapboxgl.Marker({ element: marker }).setLngLat([l.longitude, l.latitude]).addTo(map);
        bounds.extend([l.longitude, l.latitude]);
      }
      map.fitBounds(bounds, { padding: 40, maxZoom: 12, duration: 0 });
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [locations, router, href, includeEmpty, labels]);

  if (!env.mapboxToken) return <EmptyState icon={labels.viewAssets ? Inbox : undefined} title={labels.unavailableTitle} body={labels.unavailableBody} />;
  if (pinned.length === 0) return <EmptyState icon={labels.viewAssets ? Inbox : undefined} title={labels.emptyTitle} body={labels.emptyBody} />;

  return (
    <div>
      <div
        ref={container}
        className={`${className} overflow-hidden rounded-lg bg-muted`}
      />
      {unpinned > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          {unpinned} {unpinned === 1 ? labels.noCoordinatesOne : labels.noCoordinatesMany}
        </p>
      )}
    </div>
  );
}
