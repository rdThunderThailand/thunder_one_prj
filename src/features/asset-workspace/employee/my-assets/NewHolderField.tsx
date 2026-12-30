import { useEffect, useId, useRef, useState } from "react";
import { CheckIcon, ChevronDownIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/lovable/button";
import { Input } from "@/components/ui/lovable/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/lovable/popover";
import { RegistrationField } from "../../components/register-asset/RegistrationFields";
import { TH_TRANSFER, UNNAMED_HOLDER } from "../../components/transfer-dialogs/transfer-dialogs-th";
import { cn } from "@/lib/utils";
import { HOLDER_SEARCH_MAX, type NewHolder, type NewHolders } from "./new-holders";
import { TH_MY_TRANSFER } from "./my-transfers-th";

const text = TH_MY_TRANSFER.holder;
const NAME = "transfer-new-holder";
const DEBOUNCE_MS = 300;

/** Looks like the person field of the Assign dialog, whose own list is for Asset Admins only. `searchPeople`: null = the search failed. */
export function NewHolderField({ value, disabled, onChange, searchPeople }: {
  value: NewHolder | null; disabled: boolean; onChange: (holder: NewHolder) => void;
  searchPeople: (search: string) => Promise<NewHolders | null>;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<{ key: string; found: NewHolders | null } | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const query = search.trim();
  // An answer to another text or attempt is never shown.
  const key = `${attempt}:${query}`;
  const current = answer?.key === key ? answer : null;
  const people = current?.found?.people ?? [];

  useEffect(() => {
    if (!open) return;
    let stale = false;
    const timer = setTimeout(async () => {
      const found = await searchPeople(query).catch(() => null);
      if (!stale) setAnswer({ key, found });
    }, query ? DEBOUNCE_MS : 0);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [open, query, key, searchPeople]);

  const name = value ? value.name ?? UNNAMED_HOLDER : "";
  return (
    <RegistrationField name={NAME} label={text.label} required>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (next) {
            setSearch("");
            setAnswer(null);
          }
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={`registration-${NAME}`}
            variant="outline"
            disabled={disabled}
            aria-label={text.field(name)}
            className="h-auto min-h-10 w-full justify-between gap-3 py-2.5 text-start font-normal"
          >
            <span className={cn("min-w-0 flex-1 whitespace-normal leading-5 wrap-anywhere", !value && "text-muted-foreground")}>{name || text.placeholder}</span>
            <ChevronDownIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          collisionPadding={12}
          aria-label={text.placeholder}
          className="flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) max-w-[calc(100vw-2rem)] flex-col gap-3 overflow-hidden rounded-control p-3 motion-reduce:animate-none"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            input.current?.focus();
          }}
        >
          <Input
            ref={input}
            type="search"
            aria-label={text.search}
            placeholder={`${text.search}…`}
            autoComplete="off"
            className="shrink-0 max-sm:h-10"
            maxLength={HOLDER_SEARCH_MAX}
            value={search}
            aria-controls={listId}
            onChange={(event) => setSearch(event.target.value)}
          />
          {/* One height, so the search does not jump to the other side of the field while the results change. */}
          <div className="h-60 min-h-0 space-y-3 overflow-y-auto overscroll-contain">
            <ul id={listId} aria-label={text.label} className="space-y-1">
              {people.map((person) => (
                <li key={person.id}>
                  <Button
                    variant="ghost"
                    aria-current={person.id === value?.id ? "true" : undefined}
                    className={cn("h-auto min-h-10 w-full justify-start px-3 py-2 text-left text-xs leading-5 whitespace-normal text-foreground", person.id === value?.id && "bg-accent")}
                    onClick={() => {
                      onChange(person);
                      setOpen(false);
                    }}
                  >
                    <span className="min-w-0 flex-1 wrap-anywhere">
                      <span className="block font-semibold">{person.name ?? UNNAMED_HOLDER}</span>
                      {person.jobTitle && <span className="block font-normal text-muted-foreground">{person.jobTitle}</span>}
                    </span>
                    {person.id === value?.id && <CheckIcon aria-hidden="true" className="size-4 shrink-0 text-accent-foreground" />}
                  </Button>
                </li>
              ))}
            </ul>
            {current && !current.found ? (
              <div role="alert" className="flex flex-wrap items-center gap-2 rounded-md bg-error-muted px-3 py-2.5 text-xs leading-5 text-t1-red-700">
                <p className="min-w-0 flex-1">{text.failed}</p>
                <Button
                  size="sm"
                  variant="outline"
                  className="max-sm:h-10"
                  onClick={() => {
                    // This button goes away, so the focus moves to the search first.
                    input.current?.focus();
                    setAttempt((count) => count + 1);
                  }}
                >
                  {TH_TRANSFER.retry}
                </Button>
              </div>
            ) : (
              <p role="status" className="px-3 text-xs leading-5 text-muted-foreground empty:hidden">
                {!current ? text.loading : current.found?.more ? text.more : people.length ? "" : query ? text.noMatch : text.nobody}
              </p>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </RegistrationField>
  );
}
