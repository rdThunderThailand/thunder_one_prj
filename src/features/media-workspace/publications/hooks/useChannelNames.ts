"use client";

import { useEffect, useState } from "react";
import { fetchChannels } from "../../channels/services/channels-api";
import type { ChannelNames, ScreenChannel } from "../delivery-progress";

/** Which Channels each screen belongs to, by the Player's device id. `null` until loaded or when the list fails,
 *  and then the page names screens by their player. */
export function useChannelNames(): ChannelNames | null {
  const [names, setNames] = useState<ChannelNames | null>(null);

  useEffect(() => {
    let alive = true;
    fetchChannels()
      .then((channels) => {
        if (!alive) return;
        const byDevice = new Map<string, ScreenChannel[]>();
        for (const channel of channels) {
          if (!channel.player) continue;
          const entry = {
            id: channel.id,
            channel: channel.name,
            player: channel.player.name,
            isActive: channel.lifecycle === "active",
            groupIds: channel.groups?.map((group) => group.id) ?? [],
          };
          byDevice.set(channel.player.id, [...(byDevice.get(channel.player.id) ?? []), entry]);
        }
        setNames(byDevice);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  return names;
}
