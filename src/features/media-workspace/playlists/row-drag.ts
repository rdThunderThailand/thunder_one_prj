// Geometry behind dragging a row in a vertical list — kept out of the hook so it has one runnable check.

/** A row's resting place, in the list's own coordinates. */
export type RowBox = { top: number; height: number };

/** How far the dragged row may travel: never past the first or last row. */
export function clampDrag(boxes: RowBox[], from: number, dy: number): number {
  const last = boxes[boxes.length - 1];
  const min = boxes[0].top - boxes[from].top;
  const max = last.top + last.height - (boxes[from].top + boxes[from].height);
  return Math.min(max, Math.max(min, dy));
}

/** Where the row would land: it passes a neighbour once its leading edge crosses that neighbour's middle. */
export function dropIndex(boxes: RowBox[], from: number, dy: number): number {
  const top = boxes[from].top + dy;
  const bottom = top + boxes[from].height;
  const middle = (box: RowBox) => box.top + box.height / 2;
  let to = from;
  while (to < boxes.length - 1 && bottom > middle(boxes[to + 1])) to += 1;
  while (to > 0 && top < middle(boxes[to - 1])) to -= 1;
  return to;
}

/** How far row `index` steps aside while the row at `from` hovers over `to`. */
export function rowShift(boxes: RowBox[], index: number, from: number, to: number): number {
  const gap = boxes.length > 1 ? boxes[1].top - boxes[0].top - boxes[0].height : 0;
  const step = boxes[from].height + gap;
  if (index > from && index <= to) return -step;
  if (index < from && index >= to) return step;
  return 0;
}

/** The dragged row's offset once it rests at `to`. */
export function settleOffset(boxes: RowBox[], from: number, to: number): number {
  const bottom = (box: RowBox) => box.top + box.height;
  return to > from ? bottom(boxes[to]) - bottom(boxes[from]) : boxes[to].top - boxes[from].top;
}

const EDGE_PX = 48;
const MAX_SCROLL_PX = 14;

/** Pixels to scroll this frame: faster the closer the pointer is to (or past) the list's top or bottom. */
export function edgeScroll(pointerY: number, listTop: number, listBottom: number): number {
  const up = listTop + EDGE_PX - pointerY;
  const down = pointerY - (listBottom - EDGE_PX);
  const depth = Math.max(up, down);
  if (depth <= 0) return 0;
  return (up >= down ? -1 : 1) * Math.ceil(Math.min(1, depth / EDGE_PX) * MAX_SCROLL_PX);
}
