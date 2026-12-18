import type { Tr } from "./delivery-copy.ts";
import type { Priority } from "./types/index.ts";

// Thai wording the Edit page shares between its components; the English side is the stored value itself.

const PRIORITY_TH: Record<Priority, string> = { low: "ต่ำ", normal: "ปกติ", high: "สูง", urgent: "ด่วน" };

export const priorityLabel = (priority: Priority, tr: Tr): string => tr(PRIORITY_TH[priority], priority);
