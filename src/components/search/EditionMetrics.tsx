import type { Journal } from "@/data/journals";
import { useEdition } from "@/contexts/EditionContext";
import { usePartitionTerminology } from "@/hooks/use-partition-terminology";
import { useTranslation } from "@/i18n/provider";
import { getJcrReleaseYear } from "@/lib/edition-label";
import { formatImpactFactorDisplay } from "@/lib/journal-history";
import { PartitionBadge } from "./PartitionBadge";

export function EditionMetrics({ journal }: { journal: Journal }) {
  const { currentEdition } = useEdition();
  const { locale, t } = useTranslation();
  const { hasPartition, majorPartition } = usePartitionTerminology();

  return (
    <dl className="grid grid-cols-2 items-center gap-x-3 gap-y-2 rounded-lg bg-primary/5 px-4 py-3 tabular-nums sm:grid-cols-[1fr_1fr_1.2fr] sm:gap-x-5">
      <div className="col-span-full flex flex-wrap items-baseline gap-x-2 border-b border-primary/15 pb-2 sm:col-span-1 sm:block sm:border-b-0 sm:pb-0">
        <dt className="sr-only">{t("edition.currentLabel")}</dt>
        <dd className="font-semibold text-primary">AJI {currentEdition.label[locale]}</dd>
        <dd className="text-sm text-muted-foreground">JCR {getJcrReleaseYear(currentEdition.impactFactorYear)}</dd>
      </div>
      <div>
        <dt className="text-xs font-medium text-muted-foreground">{t("journal.impactFactor")} {currentEdition.impactFactorYear}</dt>
        <dd className="mt-1 text-2xl font-semibold leading-7 [overflow-wrap:anywhere]">
          {formatImpactFactorDisplay(journal.impactFactor) || "—"}
        </dd>
      </div>
      {hasPartition ? (
        <div>
          <dt className="text-xs font-medium text-muted-foreground">{majorPartition} {currentEdition.partitionYear}</dt>
          <dd className="mt-1 flex min-h-7 items-center"><PartitionBadge partition={journal.majorCategoryPartition} /></dd>
        </div>
      ) : (
        <div className="text-xs leading-5 text-muted-foreground">
          <dt className="sr-only">{t("journal.historyPartitionTab")}</dt>
          <dd>{t("edition.jcrOnlyNote")}</dd>
        </div>
      )}
    </dl>
  );
}
