"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { SearchIcon } from "@/components/ui/icons";
import { keepApiError, type KeptError } from "@/lib/api/api-error";
import { useAppLocale } from "@/lib/use-app-locale";
import { fetchChannelGroupOptions, setChannelGroups } from "../services/channels-api";
import { trFor } from "../../publications/delivery-copy";
import type { ChannelDetail, ChannelGroupSummary, ChannelListItem } from "../types";

/** D9: search + checklist, replace-the-whole-set on Save (same convention as D16's members PUT). */
export function ChannelGroupsPickerModal({
  channel,
  onClose,
  onSaved,
}: {
  channel: ChannelListItem;
  onClose: () => void;
  onSaved: (updated: ChannelDetail) => void;
}) {
  const tr = trFor(useAppLocale());
  const [options, setOptions] = useState<ChannelGroupSummary[] | null>(null);
  const [loadError, setLoadError] = useState<KeptError | null>(null);
  const [search, setSearch] = useState("");
  const [checked, setChecked] = useState<Set<string>>(new Set((channel.groups ?? []).map((g) => g.id)));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<KeptError | null>(null);

  useEffect(() => {
    let alive = true;
    fetchChannelGroupOptions()
      .then((groups) => alive && setOptions(groups))
      .catch((caught) => alive && setLoadError(keepApiError(caught, ["โหลด Channel Group ไม่สำเร็จ กรุณาลองใหม่", "Could not load Channel Groups. Please try again."])));
    return () => {
      alive = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = options ?? [];
    if (q === "") return list;
    return list.filter((g) => g.name.toLowerCase().includes(q));
  }, [options, search]);

  const isInactive = channel.lifecycle !== "active";
  // Core lets an inactive Channel keep the Groups it is already in, but not join another.
  const isBlocked = (id: string) => isInactive && !channel.groups?.some((group) => group.id === id);

  const toggle = (id: string) => {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      onSaved(await setChannelGroups(channel.id, Array.from(checked)));
    } catch (caught) {
      setError(keepApiError(caught, ["อัปเดต Group ของ Channel นี้ไม่สำเร็จ กรุณาลองใหม่", "Could not update this Channel's Groups. Please try again."]));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={tr("จัดการ Group", "Manage Groups")}
      size="lg"
      footer={
        <>
          <Button type="button" variant="outline" disabled={saving} onClick={onClose}>
            {tr("ยกเลิก", "Cancel")}
          </Button>
          <Button type="button" disabled={saving || options === null} onClick={() => void save()}>
            {saving ? tr("กำลังบันทึก…", "Saving…") : tr("บันทึก", "Save")}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-muted-foreground">
          {tr("เลือก Group ให้", "Select the Groups for")} <span className="font-medium text-foreground">{channel.name}</span>
        </p>
        {isInactive && (
          <p className="text-sm text-warning">
            {tr("Channel นี้ยังไม่ได้เปิดใช้งาน จึงเพิ่มเข้า Group ใหม่ไม่ได้", "This Channel is not active, so it cannot join another Group.")}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          <label className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={tr("ค้นหา Group…", "Search groups…")}
              className="w-full rounded-lg border border-border bg-card py-2 pl-9 pr-3 text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/30"
            />
          </label>
          <span className="shrink-0 text-xs text-muted-foreground">{tr(`เลือกแล้ว ${checked.size}`, `${checked.size} selected`)}</span>
        </div>

        <div className="max-h-80 overflow-y-auto rounded-lg border border-border">
          {options === null ? (
            <p className="p-4 text-sm text-muted-foreground">{loadError?.say(tr).message ?? tr("กำลังโหลด Group…", "Loading Groups…")}</p>
          ) : filtered.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">{tr("ไม่พบ Group ที่ค้นหา", "No Groups match your search.")}</p>
          ) : (
            filtered.map((group) => (
              <label
                key={group.id}
                className={`flex items-center gap-3 border-b border-border px-3 py-2.5 last:border-0 ${
                  isBlocked(group.id) ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-muted"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked.has(group.id)}
                  disabled={isBlocked(group.id)}
                  onChange={() => toggle(group.id)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-ring/30"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{group.name}</p>
                </div>
                <span className="shrink-0 text-xs capitalize text-muted-foreground">{group.playback_mode}</span>
              </label>
            ))
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm text-error">
            {error.say(tr).message}
          </p>
        )}
      </div>
    </Modal>
  );
}
