# Plan: folder filter in the editor drawers

Ticket: https://app.clickup.com/t/14ynqxzmb81 · design: Claude Design canvas "Drawer sub folder filter",
option A+B (chosen 2026-12-03).

## Problem

- Playlist editor, Add Item drawer (`playlists/components/AssetPicker.tsx`): the Folder select lists every
  folder flat by name and matches `folder_id` exactly, so a sub folder reads as a top-level folder and a
  parent hides its sub folders' media.
- Layout editor, Insert to Zone (`compositions/components/CompositionContentBrowser.tsx`): never loads
  Media folders; options come from asset `folder_id`s and every one is labelled "Folder".

## Change

1. `content-library/folder-tree.ts`: add `folderTrail` (ancestors, root first); `folderPath` uses it.
   `publications/picker-folder.ts`: add `selectionSpansFolders` (should a row name its folder).
   Both covered by their existing `*.check.mts`.
2. New `content-library/FolderFilter.tsx`, shared by both drawers:
   - trigger shows the full path and subtree-inclusive count;
   - popover (house pattern of `RegistrationTreeSelect`): search box, indented tree of names; typing turns
     it into a flat list of matching paths; arrow keys move between the box and the options;
   - under the trigger: breadcrumb (`All media › Promo › 2025`, ancestors clickable), a summary line,
     a clear button and chips for the next level of sub folders.
   - Selection semantics reuse `pickerFolderMatcher` / `pickerFolderCounts` (Publish wizard pickers).
3. `AssetPicker`: folder filter via `FolderFilter` + `pickerFolderMatcher`; `folderId` "" stays "all"
   so the drawer's persisted filter state keeps its shape. Rows show their folder path when the
   selection spans folders.
4. Layout editor: `useCompositionEditorData` also loads `fetchContentFolders("asset")`;
   `CompositionContentBrowser` uses `FolderFilter` the same way.

Out of scope: a folder filter on the Layout editor's Playlists tab; the Media Library page (still
filters one folder level).

## Checks

`node` on `assets/folder-tree.check.mts` and `publications/picker-folder.check.mts`, `tsc`, `eslint` on
touched files, then both drawers in the browser (ask first).
