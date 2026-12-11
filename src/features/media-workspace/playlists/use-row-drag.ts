"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { clampDrag, dropIndex, edgeScroll, rowShift, settleOffset } from "./row-drag";

/** Pointer travel before a press becomes a drag, so a click still selects the row. */
const START_DISTANCE_PX = 5;
const SLIDE_MS = 180;

/** Drag a row to reorder: it follows the pointer, the others slide out of its way, the list scrolls near
 *  its edges, and Escape puts it back. `onDrop` gets the two rows' places among the list's children.
 *
 *  Rows are moved by writing their styles, not through React state: a render per pointer move would stutter
 *  on a long Playlist. The rows must not set `style` themselves. Keyboard users have Move Up / Move Down. */
export function useRowDrag(onDrop: (from: number, to: number) => void) {
  const listRef = useRef<HTMLUListElement>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  const onPointerDown = (event: ReactPointerEvent<HTMLLIElement>) => {
    const list = listRef.current;
    const row = event.currentTarget;
    const target = event.target as Element;
    if (!list || stopRef.current || event.button !== 0 || !event.isPrimary) return;
    // A press in the row's menu bubbles here through React although the menu is portalled out of the row.
    if (!row.contains(target) || target.closest("button")) return;
    // A finger on the row scrolls the list; only the handle (touch-action: none) drags it.
    if (event.pointerType !== "mouse" && !target.closest("[data-drag-handle]")) return;

    const { pointerId, clientY: startY } = event;
    const startScroll = list.scrollTop;
    const slide = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : SLIDE_MS;
    const transition = `transform ${slide}ms ease`;
    const rows = Array.from(list.children) as HTMLElement[];
    const boxes = rows.map((el) => ({ top: el.offsetTop, height: el.offsetHeight }));
    const from = rows.indexOf(row);
    let to = from;
    let pointerY = startY;
    let isDragging = false;
    let frame = 0;
    let timer = 0;

    const listening = new AbortController();
    const stop = () => {
      listening.abort();
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      rows.forEach((el) => {
        el.style.transform = "";
        el.style.transition = "";
        delete el.dataset.dragging;
      });
      stopRef.current = null;
    };
    const stepAside = (next: number) => {
      if (next === to) return;
      to = next;
      rows.forEach((el, index) => {
        if (index !== from) el.style.transform = `translateY(${rowShift(boxes, index, from, to)}px)`;
      });
    };
    const follow = () => {
      const dy = clampDrag(boxes, from, pointerY - startY + list.scrollTop - startScroll);
      row.style.transform = `translateY(${dy}px)`;
      stepAside(dropIndex(boxes, from, dy));
    };
    const scroll = () => {
      const { top, bottom } = list.getBoundingClientRect();
      const by = edgeScroll(pointerY, top, bottom);
      if (by) {
        list.scrollTop += by;
        follow();
      }
      frame = requestAnimationFrame(scroll);
    };
    const start = () => {
      isDragging = true;
      row.setPointerCapture(pointerId);
      row.dataset.dragging = "true";
      rows.forEach((el, index) => {
        if (index !== from) el.style.transition = transition;
      });
      frame = requestAnimationFrame(scroll);
    };
    const settle = (next: number) => {
      listening.abort();
      cancelAnimationFrame(frame);
      stepAside(next);
      row.style.transition = transition;
      row.style.transform = `translateY(${settleOffset(boxes, from, to)}px)`;
      timer = window.setTimeout(() => {
        // The new order and the cleared offsets must reach the same paint, or the rows flash back first.
        if (to !== from && row.isConnected) flushSync(() => onDrop(from, to));
        stop();
      }, slide);
    };

    stopRef.current = stop;
    const { signal } = listening;
    window.addEventListener("pointermove", (move) => {
      if (move.pointerId !== pointerId) return;
      pointerY = move.clientY;
      if (!isDragging && Math.abs(pointerY - startY) < START_DISTANCE_PX) return;
      if (!isDragging) start();
      follow();
    }, { signal });
    window.addEventListener("pointerup", (up) => {
      if (up.pointerId !== pointerId) return;
      if (!isDragging) return stop();
      // The release also clicks the row, which would select it.
      const swallow = (click: MouseEvent) => click.stopPropagation();
      window.addEventListener("click", swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener("click", swallow, { capture: true }));
      settle(to);
    }, { signal });
    window.addEventListener("pointercancel", (cancel) => {
      if (cancel.pointerId === pointerId) stop();
    }, { signal });
    window.addEventListener("keydown", (key) => {
      if (!isDragging || key.key !== "Escape") return;
      key.stopPropagation();
      settle(from);
    }, { signal, capture: true });
  };

  return { listRef, onPointerDown };
}
