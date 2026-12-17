import Link from "next/link";
import { useAppLocale } from "@/lib/use-app-locale";
import { trFor } from "../../delivery-copy";
import { MoreIcon } from "@/components/ui/icons";
import { Button } from "@/components/ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/lovable/dropdown-menu";

type Props = {
  isDraft: boolean;
  isEnded: boolean;
  detailHref: string;
  onDuplicate: () => void;
  onDelete: () => void;
  onEnd: () => void;
};

/** The editor's ⋮ menu: Duplicate / View Published Version for published Programs, Delete for Drafts, End when live. */
export function ProgramEditMenu({ isDraft, isEnded, detailHref, onDuplicate, onDelete, onEnd }: Props) {
  const tr = trFor(useAppLocale());
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="h-8 w-8"
          aria-label={tr("เมนูเพิ่มเติม", "More actions")}
        >
          <MoreIcon className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {!isDraft && <DropdownMenuItem onSelect={onDuplicate}>{tr("ทำสำเนา Program", "Duplicate Program")}</DropdownMenuItem>}
        {!isDraft && (
          <DropdownMenuItem asChild>
            <Link href={detailHref}>{tr("ดูเวอร์ชันที่เผยแพร่", "View Published Version")}</Link>
          </DropdownMenuItem>
        )}
        {isDraft && (
          <DropdownMenuItem
            className="text-error focus:text-error"
            onSelect={onDelete}
          >
            {tr("ลบ Program", "Delete Program")}
          </DropdownMenuItem>
        )}
        {!isDraft && !isEnded && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-error focus:text-error"
              onSelect={onEnd}
            >
              {tr("จบ Program", "End program")}
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
