import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../delivery-copy";
/** An option group that has no backing yet. It stays visible, grey and locked, so operators know it is planned. */
export function NotEnabledBox({ title, type, options }: { title: string; type: "radio" | "checkbox"; options: string[] }) {
  const tr = trFor(useAppLocale());
  return (
    <fieldset
      disabled
      aria-label={`${title} (${tr("ยังไม่เปิดใช้งาน", "not available yet")})`}
      className="rounded-xl bg-muted p-4 text-sm text-muted-foreground"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{title}</h2>
        <span className="shrink-0 text-xs">{tr("ยังไม่เปิดใช้งาน", "Not available yet")}</span>
      </div>
      <div className="mt-3 flex flex-col gap-3">
        {options.map((option, index) => (
          <label
            key={option}
            className="flex cursor-not-allowed items-center gap-2"
          >
            <input
              type={type}
              name={title}
              checked={type === "radio" && index === 0}
              readOnly
              className="h-4 w-4 shrink-0"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
