"use client";

import { CalendarRange } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEdition } from "@/contexts/EditionContext";
import { useTranslation } from "@/i18n/provider";
import { sortEditionsByYearDesc } from "@/data/edition-utils";
import { getEditionDisplayLabel } from "@/lib/edition-label";
import { cn } from "@/lib/utils";

type EditionSwitcherProps = {
  className?: string;
  compact?: boolean;
};

export default function EditionSwitcher({
  className,
  compact = false,
}: EditionSwitcherProps) {
  const { editions, currentEdition, currentEditionId, setEditionId } = useEdition();
  const { locale, t } = useTranslation();
  const currentLabel = currentEdition.label[locale];

  return (
    <Select value={currentEditionId} onValueChange={setEditionId}>
      <SelectTrigger
        className={cn(
          "h-10 gap-1.5 rounded-lg border-primary/30 bg-primary/5 px-2.5 py-0 font-semibold tabular-nums transition-colors hover:border-primary/60 data-[state=open]:border-primary [&>svg]:shrink-0",
          compact ? "w-[140px]" : "w-[148px] sm:w-[158px]",
          className
        )}
        aria-label={`${t("edition.switcherLabel")} · ${currentLabel} · ${getEditionDisplayLabel(currentEdition)}`}
      >
        <CalendarRange aria-hidden className="h-4 w-4 text-primary" />
        <SelectValue>{currentLabel}</SelectValue>
      </SelectTrigger>
      <SelectContent
        align="end"
        collisionPadding={10}
        className="w-[17rem] max-w-[calc(100vw-1.5rem)] rounded-xl"
      >
        {sortEditionsByYearDesc(editions).map((edition) => (
          <SelectItem
            key={edition.id}
            value={edition.id}
            textValue={edition.label[locale]}
            className="cursor-pointer rounded-md py-2 pl-8 pr-3 tabular-nums focus:bg-muted focus:text-foreground data-[state=checked]:bg-primary/10 data-[state=checked]:text-primary data-[state=checked]:focus:ring-1 data-[state=checked]:focus:ring-inset data-[state=checked]:focus:ring-primary/50 [&>span:last-child]:flex-1"
          >
            <span className="flex items-baseline justify-between gap-2 font-semibold">
              {edition.label[locale]}
              <span className="text-xs font-medium">JIF {edition.impactFactorYear}</span>
            </span>
            <span className="mt-0.5 block text-xs leading-4 text-muted-foreground">
              {getEditionDisplayLabel(edition)}
              {edition.partitionType === "jcr-only" && (
                <> · {locale === "zh" ? "暂无分区" : "No partition"}</>
              )}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
