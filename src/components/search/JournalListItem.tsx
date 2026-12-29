"use client";

import { type Journal } from "@/data/journals";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Crown, Medal, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { splitIssnDisplay } from "@/lib/issn";
import { formatImpactFactorDisplay } from "@/lib/journal-history";
import { useTranslation } from "@/i18n/provider";
import { useEdition } from "@/contexts/EditionContext";
import { usePartitionTerminology } from "@/hooks/use-partition-terminology";
import { Checkbox } from "../ui/checkbox";
import { PartitionBadge } from "./PartitionBadge";

interface JournalListItemProps {
  journal: Journal;
  onClick?: () => void;
  isEditing?: boolean;
  isSelected?: boolean;
  onSelectionChange?: (selected: boolean) => void;
}

function AuthorityBadge({ level }: { level: string }) {
  const { t } = useTranslation();
  const tier = level === "一级" ? 1 : level === "二级" ? 2 : level === "三级" ? 3 : null;
  if (!tier) return null;
  const Icon = tier === 1 ? Crown : tier === 2 ? Medal : Star;
  return (
    <Badge variant={`authority${tier}` as const} className="gap-1 whitespace-nowrap">
      <Icon aria-hidden />
      {t(`cas.authority.${tier}`)}
    </Badge>
  );
}

export default function JournalListItem({
  journal, onClick, isEditing, isSelected, onSelectionChange,
}: JournalListItemProps) {
  const { t } = useTranslation();
  const { currentEdition } = useEdition();
  const { partitionShort, hasPartition } = usePartitionTerminology();
  const { print, electronic } = splitIssnDisplay(journal.issn);

  return (
    <Card
      className={cn(
        "journal-result relative rounded-lg shadow-none ring-border/70 transition-colors",
        (isEditing || onClick) && "hover:bg-primary/5 hover:ring-primary/40 focus-within:ring-2 focus-within:ring-primary",
        isSelected && "bg-primary/5 ring-2 ring-primary hover:ring-primary"
      )}
    >
      <CardContent className="flex items-center gap-3 px-4 py-3 sm:px-5">
        {isEditing ? (
          <Checkbox
            checked={isSelected}
            onCheckedChange={onSelectionChange}
            className="h-5 w-5 after:absolute after:inset-0 after:cursor-pointer"
            aria-label={t("journal.selectJournal", { name: journal.journalName })}
          />
        ) : onClick ? (
          <button
            type="button"
            aria-label={journal.journalName}
            className="absolute inset-0 rounded-lg focus-visible:outline-none"
            onClick={onClick}
          />
        ) : null}
        <div className="journal-list-layout min-w-0 flex-1">
          <div className="min-w-0">
            <p className="font-headline text-base font-semibold leading-snug [overflow-wrap:anywhere] md:text-lg">
              {journal.journalName}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-code tabular-nums sm:text-sm">
                <span className="sr-only">ISSN </span>{print}
                <span aria-hidden className="opacity-60">/</span>
                <span className="sr-only">EISSN </span>{electronic}
              </span>
              <AuthorityBadge level={journal.authorityJournal} />
              {journal.openAccess === "是" && <Badge variant="openAccess">{t("journal.oa")}</Badge>}
            </div>
          </div>
          <dl className="journal-list-metrics tabular-nums">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">
                {t("journal.impactFactor")} {currentEdition.impactFactorYear}
              </dt>
              <dd className="text-lg font-semibold leading-7 [overflow-wrap:anywhere]">
                {formatImpactFactorDisplay(journal.impactFactor) || "—"}
              </dd>
            </div>
            {hasPartition && (
              <div>
                <dt className="text-xs font-medium text-muted-foreground">
                  {partitionShort} {currentEdition.partitionYear}
                </dt>
                <dd className="flex min-h-7 items-center">
                  <PartitionBadge partition={journal.majorCategoryPartition} />
                </dd>
              </div>
            )}
          </dl>
        </div>
      </CardContent>
    </Card>
  );
}
