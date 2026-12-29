"use client";

import { useEffect, useMemo, useState } from "react";
import type { Journal, JournalDataset } from "@/data/journals";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import { EditionMetrics } from "./EditionMetrics";
import { PartitionBadge } from "./PartitionBadge";
import {
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ReferenceLine,
  XAxis,
  YAxis,
} from "recharts";
import { useEdition } from "@/contexts/EditionContext";
import { useTranslation } from "@/i18n/provider";
import { getMajorCategoryName, getMinorCategoryName } from "@/i18n/categories";
import {
  buildJournalHistory,
  type JournalIfHistoryPoint,
} from "@/lib/journal-history";
import { getPrimaryIssn } from "@/lib/issn";
import { getJcrReleaseYear } from "@/lib/edition-label";
import { cn } from "@/lib/utils";

type JournalHistoryDialogProps = {
  journal: Journal;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const ifChartConfig = {
  impactFactor: {
    label: "IF",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

function formatAuthority(level: string, t: (key: string) => string): string {
  if (level === "一级") return t("cas.authority.1");
  if (level === "二级") return t("cas.authority.2");
  if (level === "三级") return t("cas.authority.3");
  return level;
}

function IfHistoryChart({
  points,
  currentEditionId,
}: {
  points: JournalIfHistoryPoint[];
  currentEditionId: string;
}) {
  const { t, locale } = useTranslation();
  const { editions } = useEdition();
  // Pad only the chart. History counts, tab availability and partition rows use real records.
  const timeline: { ifYear: number; edition?: (typeof editions)[number] }[] = [];
  const ordered = [...editions].sort((a, b) => a.impactFactorYear - b.impactFactorYear);
  for (const edition of ordered) {
    const previous = timeline[timeline.length - 1];
    if (previous) {
      for (let year = previous.ifYear + 1; year < edition.impactFactorYear; year++) {
        timeline.push({ ifYear: year });
      }
    }
    timeline.push({ ifYear: edition.impactFactorYear, edition });
  }

  const chartData = timeline.map(({ ifYear, edition }) => {
    const point = points.find(({ editionId }) => editionId === edition?.id);
    const impactFactor = point?.impactFactor ?? null;
    return {
      editionId: edition?.id ?? `gap-${ifYear}`,
      editionLabel: edition?.label[locale],
      ifYear,
      jcrLabel: point?.jcrLabel ?? `JCR ${getJcrReleaseYear(ifYear)}`,
      impactFactor,
      impactFactorDisplay: point?.impactFactorDisplay ??
        t(edition ? "journal.historyNotListed" : "journal.historyNoEdition"),
      display: impactFactor === null ? null : point?.impactFactorDisplay,
      isCurrent: edition?.id === currentEditionId,
    };
  });
  const current = chartData.find((point) => point.isCurrent);
  const unplotted = chartData.filter((point) => point.impactFactor === null);
  const hasValues = unplotted.length < chartData.length;

  return (
    <div className="space-y-3">
      {hasValues ? (
        <>
          <ChartContainer
            config={ifChartConfig}
            className="aspect-auto h-[clamp(12rem,34dvh,19rem)] w-full tabular-nums"
          >
            <LineChart
              data={chartData}
              margin={{ top: 30, right: 22, left: 0, bottom: 2 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 4" />
              <XAxis
                dataKey="jcrLabel"
                tickLine={false}
                axisLine={false}
                tickMargin={9}
                interval="preserveStartEnd"
                minTickGap={6}
                tickFormatter={(v: string) => v.replace(/^JCR\s*/, "")}
              />
              <YAxis tickLine={false} axisLine={false} tickMargin={6} width={38} />
              {current && current.impactFactor !== null && (
                <ReferenceLine x={current.jcrLabel} stroke="var(--color-impactFactor)" strokeOpacity={0.5} strokeDasharray="4 4" />
              )}
              <ChartTooltip
                filterNull={false}
                content={({ active, payload }) => {
                  const point = payload?.[0]?.payload as (typeof chartData)[number] | undefined;
                  if (!active || !point) return null;
                  return (
                    <div className="rounded-lg border bg-popover px-3 py-2 text-popover-foreground shadow-md">
                      <p className="text-muted-foreground">{[point.editionLabel, point.jcrLabel].filter(Boolean).join(" · ")}</p>
                      <p className="mt-1 flex items-baseline justify-between gap-4">
                        JIF {point.ifYear}
                        <strong className={point.impactFactor === null ? "text-xs" : "text-base"}>{point.impactFactorDisplay || "—"}</strong>
                      </p>
                    </div>
                  );
                }}
              />
              <Line
                type="linear"
                dataKey="impactFactor"
                stroke="var(--color-impactFactor)"
                strokeWidth={2.5}
                connectNulls={false}
                isAnimationActive={false}
                dot={({ cx, cy, payload }) => {
                  const point = payload as (typeof chartData)[number];
                  if (cx == null || cy == null || point.impactFactor === null) return <g key={point.editionId} />;
                  return (
                    <circle
                      key={point.editionId}
                      cx={cx}
                      cy={cy}
                      r={point.isCurrent ? 6 : 4}
                      fill={point.isCurrent ? "hsl(var(--primary))" : "hsl(var(--background))"}
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                    />
                  );
                }}
                activeDot={{ r: 6 }}
              >
                <LabelList
                  dataKey="display"
                  position="top"
                  offset={12}
                  className="fill-foreground text-[11px] font-semibold tabular-nums sm:text-xs"
                />
              </Line>
            </LineChart>
          </ChartContainer>
          <ul className="sr-only">
            {chartData.map((point) => (
              <li key={point.editionId} aria-current={point.isCurrent || undefined}>
                {[point.editionLabel, point.jcrLabel].filter(Boolean).join(" · ")} · JIF {point.ifYear} — {point.impactFactorDisplay || "—"}
              </li>
            ))}
          </ul>
          <p className="text-xs leading-5 text-muted-foreground">{t("journal.historyIfFootnote")}</p>
        </>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">{t("journal.historyNoIfData")}</p>
      )}
      {unplotted.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums">
          <span className="text-muted-foreground">{t("journal.historyUnplotted")}</span>
          {unplotted.map((point) => (
            <span key={point.editionId}>
              {point.jcrLabel} · JIF {point.ifYear} <strong>{point.impactFactorDisplay || "—"}</strong>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default function JournalHistoryDialog({
  journal,
  open,
  onOpenChange,
}: JournalHistoryDialogProps) {
  const { loadHistory, currentEditionId } = useEdition();
  const { t, locale } = useTranslation();
  const primaryIssn = getPrimaryIssn(journal.issn);
  const [loaded, setLoaded] = useState<{ issn: string; editions: JournalDataset[] } | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(false);
    loadHistory(primaryIssn).then(editions => {
      if (!cancelled) setLoaded({ issn: primaryIssn, editions });
    }).catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [open, primaryIssn, loadHistory, attempt]);
  const editions = loaded?.issn === primaryIssn ? loaded.editions : null;

  const { ifHistory, partitionHistory } = useMemo(
    () => buildJournalHistory(editions || [], primaryIssn),
    [editions, primaryIssn]
  );

  const partitionHistoryDesc = useMemo(
    () =>
      [...partitionHistory].sort(
        (a, b) =>
          b.partitionYear - a.partitionYear ||
          b.jcrReleaseYear - a.jcrReleaseYear
      ),
    [partitionHistory]
  );

  const defaultTab =
    ifHistory.length > 1
      ? "if"
      : partitionHistory.length > 0
        ? "partition"
        : "if";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="journal-history w-[calc(100vw-1.5rem)] max-w-3xl grid-cols-[minmax(0,1fr)] content-start gap-3 rounded-xl p-4 sm:gap-4 sm:p-6">
        <DialogHeader className="space-y-1 text-left">
          <DialogTitle className="text-lg leading-snug sm:pr-10">{t("journal.historyTitle")}</DialogTitle>
          <DialogDescription className="pr-9 text-left font-medium text-foreground [overflow-wrap:anywhere]">
            {journal.journalName}
          </DialogDescription>
        </DialogHeader>
        <EditionMetrics journal={journal} />

        {error ? (
          <div className="space-y-3 py-6 text-center" role="alert">
            <p className="text-sm text-destructive">{t("edition.loadError")}</p>
            <button type="button" className="min-h-10 rounded-md border px-4 text-sm" onClick={() => setAttempt(value => value + 1)}>{t("edition.retry")}</button>
          </div>
        ) : !editions ? <p className="py-8 text-center text-sm text-muted-foreground" role="status">{t("edition.loading")}</p> : (
          <Tabs defaultValue={defaultTab} className="min-w-0">
            <TabsList className="grid h-auto w-full grid-cols-2 gap-2 rounded-lg">
              <TabsTrigger className="min-h-10 whitespace-normal px-1 data-[state=active]:text-primary" value="if" disabled={!ifHistory.length}>
                {t("journal.historyIfTab")}
              </TabsTrigger>
              <TabsTrigger className="min-h-10 whitespace-normal px-1 data-[state=active]:text-primary" value="partition" disabled={!partitionHistory.length}>
                {t("journal.historyPartitionTab")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="if" className="mt-3">
              <IfHistoryChart points={ifHistory} currentEditionId={currentEditionId} />
            </TabsContent>

            <TabsContent value="partition" className="mt-3 space-y-3">
              {!partitionHistory.length ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {t("journal.historyNoPartitionData")}
                </p>
              ) : (
                <>
                  <p className="text-xs leading-5 text-muted-foreground">{t("journal.historyPartitionFootnote")}</p>
                  <div className="journal-history-table">
                    <table className="w-full text-left text-sm tabular-nums">
                      <thead className="bg-muted text-xs text-muted-foreground">
                        <tr>
                          <th scope="col">AJI · {t("journal.historyJcrColumn")}</th>
                          <th scope="col">{t("journal.historyPartitionSource")}</th>
                          <th scope="col">{t("journal.historyMajorCategory")}</th>
                          <th scope="col">{t("journal.historyMajorPartition")}</th>
                          <th scope="col">{t("journal.historyAuthority")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {partitionHistoryDesc.map((row) => {
                          const selected = row.editionId === currentEditionId;
                          const edition = editions.find(({ id }) => id === row.editionId);
                          return (
                            <tr key={row.editionId} aria-current={selected || undefined}
                              className={cn("border-b last:border-0", selected && "bg-primary/5")}>
                              <th scope="row" className={cn("font-semibold", selected && "text-primary")}>
                                <span className="inline-flex flex-wrap items-center gap-x-1">
                                  {edition?.label[locale]}
                                  {selected && <span aria-label={t("edition.currentLabel")}>✓</span>}
                                </span>
                                <span className="block whitespace-nowrap text-xs font-normal text-muted-foreground">{row.jcrLabel}</span>
                              </th>
                              <td className="whitespace-nowrap font-medium">{row.partitionLabel}</td>
                              <td className="[overflow-wrap:anywhere]">{getMajorCategoryName(row.majorCategory, locale) || "—"}</td>
                              <td><PartitionBadge partition={row.majorCategoryPartition} /></td>
                              <td>
                                <span className="journal-authority-label text-xs text-muted-foreground">{t("journal.historyAuthority")} </span>
                                {formatAuthority(row.authorityJournal, t) || "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {partitionHistory.some((row) => row.minorCategories.length > 0) && (
                    <section className="pt-2">
                      <h3 className="mb-1 font-semibold">{t("journal.historyMinorCategories")}</h3>
                      <div className="divide-y">
                        {partitionHistoryDesc.map((row) => row.minorCategories.length > 0 && (
                          <div
                            key={row.editionId}
                            className={cn(
                              "grid items-start gap-2 px-2 py-3 text-sm sm:grid-cols-[9rem_minmax(0,1fr)]",
                              row.editionId === currentEditionId && "bg-primary/5"
                            )}
                          >
                            <div className="flex flex-wrap items-baseline gap-x-2 tabular-nums sm:block">
                              <p className="font-semibold">{row.partitionLabel}</p>
                              <p className="text-xs text-muted-foreground">{row.jcrLabel}</p>
                            </div>
                            <ul className="space-y-2">
                              {row.minorCategories.map((minor, index) => (
                                <li className="flex items-center justify-between gap-3" key={index}>
                                  <span className="min-w-0 [overflow-wrap:anywhere]">{getMinorCategoryName(minor.name, locale)}</span>
                                  <PartitionBadge partition={minor.partition} />
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </>
              )}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
