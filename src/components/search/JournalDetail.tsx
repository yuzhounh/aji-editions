
"use client";

import { useState, useEffect } from "react";
import type { Journal } from "@/data/journals";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Barcode,
  Globe,
  BookMarked,
  Award,
  DollarSign,
  Search,
  Bot,
  BookCopy,
  Heart,
  LineChart,
} from "lucide-react";
import CasPartitionDisplay from "./CasPartitionDisplay";
import { Badge } from "../ui/badge";
import { getSummary } from "@/app/actions";
import type { JournalSummaryInfo } from "@/app/actions";
import ContentBlockRenderer from "./ContentBlockRenderer";
import RelatedJournals from "./RelatedJournals";
import { useFirebase } from "@/firebase";
import { useCollection } from "@/firebase/firestore/use-collection";
import { useMemoFirebase } from "@/firebase/provider";
import { useTranslation } from "@/i18n/provider";
import { useEdition } from "@/contexts/EditionContext";
import { usePartitionTerminology } from "@/hooks/use-partition-terminology";
import { formatIssnDisplay, getPrimaryIssn } from "@/lib/issn";
import AddToFavoritesDialog from "../favorites/AddToFavoritesDialog";
import { collection, query, where } from 'firebase/firestore';
import { Skeleton } from "../ui/skeleton";
import JournalHistoryDialog from "./JournalHistoryDialog";
import { EditionMetrics } from "./EditionMetrics";

interface JournalDetailProps {
  journal: Journal;
  onBack: () => void;
  onJournalSelect: (journalName: string) => void;
  isHistoryRoot: boolean;
  onLoginClick?: () => void;
}

type SummaryCache = {
  [cacheKey: string]: JournalSummaryInfo;
};

function summaryCacheKey(issn: string, locale: string, editionId: string) {
  return `${getPrimaryIssn(issn)}:${locale}:${editionId}`;
}

const InfoItem = ({ icon: Icon, label, value, isOA }: { icon: React.ElementType, label: string, value: React.ReactNode, isOA?: boolean }) => {
    const { t } = useTranslation();
    return (
        <div className="flex min-w-0 items-start gap-2.5">
            <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div className="min-w-0">
                <p className="text-sm text-muted-foreground">{label}</p>
                <div className="flex flex-wrap items-center gap-2">
                    <div className="font-medium tabular-nums [overflow-wrap:anywhere]">{value || "—"}</div>
                    {isOA && <Badge variant="openAccess">{t('journal.oa')}</Badge>}
                </div>
            </div>
        </div>
    );
};

const ApcInfoItem = ({ journalName }: { journalName: string }) => {
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(journalName)}+article+processing+charge`;
    const { t } = useTranslation();

    return (
        <div className="flex items-start gap-2.5">
            <DollarSign aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div>
                <p className="text-sm font-medium text-muted-foreground">{t('journal.apc')}</p>
                 <a 
                    href={searchUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-base font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                    {t('journal.googleSearch')} <Search className="h-4 w-4"/>
                </a>
            </div>
        </div>
    );
};

const formatIssn = (issn: string) => formatIssnDisplay(issn);

export default function JournalDetail({ journal, onBack, onJournalSelect, isHistoryRoot, onLoginClick }: JournalDetailProps) {
  const [summaryCache, setSummaryCache] = useState<SummaryCache>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { user, firestore } = useFirebase();
  const { t, locale } = useTranslation();
  const { currentEditionId, hasHistory } = useEdition();
  const { partition, hasPartition } = usePartitionTerminology();
  const [isFavoritesDialogOpen, setIsFavoritesDialogOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const journalId = getPrimaryIssn(journal.issn);
  const showHistoryButton = hasHistory(journalId);
  const cacheKey = summaryCacheKey(journal.issn, locale, currentEditionId);
  const summaryInfo = summaryCache[cacheKey];

  const favoritesQuery = useMemoFirebase(
    () =>
      user && firestore
        ? query(
            collection(firestore, `users/${user.uid}/favorite_journals`),
            where("journalId", "==", journalId)
          )
        : null,
    [user, firestore, journalId]
  );

  const { data: favoriteEntries, isLoading: isFavoriteLoading } = useCollection(favoritesQuery);

  const isFavorited = favoriteEntries ? favoriteEntries.length > 0 : false;

  useEffect(() => {
    if (!journal) return;

    if (summaryCache[cacheKey]) {
      setIsLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    getSummary(journal, locale, currentEditionId)
      .then((result) => {
        if (cancelled) return;
        setSummaryCache((prev) => ({ ...prev, [cacheKey]: result }));
      })
      .catch((e) => {
        if (cancelled) return;
        setError(t("journal.summaryError"));
        console.error(e);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [journal, locale, currentEditionId, cacheKey, t]);

  const handleFavoriteClick = () => {
    if (!user) {
        onLoginClick?.();
        return;
    }
    setIsFavoritesDialogOpen(true);
  };


  return (
    <div className="space-y-4 animate-in fade-in-50 duration-300">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-3">
        <Button 
          variant="outline" 
          size="icon" 
          onClick={onBack} 
          aria-label={t('journal.back')}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
          <h2 className="col-span-full row-start-2 min-w-0 font-headline text-2xl font-bold leading-tight tracking-tight [overflow-wrap:anywhere] sm:col-span-1 sm:col-start-2 sm:row-start-1 md:text-3xl">
            {journal.journalName}
          </h2>
          <div className="col-start-3 row-start-1 flex items-center gap-2">
            {showHistoryButton && (
              <Button
                type="button"
                variant="outline"
                className="px-3"
                aria-label={t("journal.viewHistory")}
                title={t("journal.viewHistory")}
                onClick={() => setIsHistoryOpen(true)}
              >
                <LineChart aria-hidden />
                <span>{t("journal.viewHistory")}</span>
              </Button>
            )}
            <Button
              variant={isFavorited ? "default" : "outline"}
              size="icon"
              onClick={handleFavoriteClick}
              disabled={!!user && isFavoriteLoading}
              aria-pressed={isFavorited}
              aria-label={t('journal.favorite')}
            >
              <Heart className={`h-5 w-5 ${user && isFavorited ? "fill-current" : ""}`} />
            </Button>
            {user && (
              <AddToFavoritesDialog
                open={isFavoritesDialogOpen}
                onOpenChange={setIsFavoritesDialogOpen}
                journal={journal}
              />
            )}
          </div>
      </div>

      <EditionMetrics journal={journal} />
      <JournalHistoryDialog
        journal={journal}
        open={isHistoryOpen}
        onOpenChange={setIsHistoryOpen}
      />

      <div className="space-y-4">
        <div className={`grid grid-cols-1 ${hasPartition ? "journal-detail-grid lg:grid-cols-3" : ""} gap-4`}>
            <Card className={hasPartition ? "lg:col-span-1" : ""}>
                <CardHeader className="p-5 pb-4">
                    <CardTitle className="flex items-center gap-2 text-lg font-headline">
                        <BookOpen aria-hidden className="h-5 w-5 text-primary"/>
                        {t('journal.basicInfo')}
                    </CardTitle>
                </CardHeader>
                <CardContent className={`grid gap-3 p-5 pt-0 ${hasPartition ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
                    <InfoItem
                      icon={CalendarDays}
                      label={t(hasPartition ? 'journal.partitionTableYear' : 'journal.impactFactorYear')}
                      value={journal.year}
                    />
                    <InfoItem icon={Barcode} label="ISSN/EISSN" value={formatIssn(journal.issn)} />
                    <InfoItem icon={BookCopy} label={t('journal.review')} value={journal.review === '是' ? t('yes') : t('no')} />
                    <InfoItem icon={BookMarked} label="Web of Science" value={journal.webOfScience} />
                    <InfoItem icon={Globe} label={t('journal.openAccess')} value={journal.openAccess === '是' ? t('yes') : t('no')} isOA={journal.openAccess === '是'} />
                    {journal.openAccess === '是' && <ApcInfoItem journalName={journal.journalName} />}
                </CardContent>
            </Card>
            
            {hasPartition && (
            <Card className="journal-detail-partition lg:col-span-2">
                <CardHeader className="p-5 pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg font-headline">
                        <Award aria-hidden className="h-5 w-5 text-primary"/>
                        {partition}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                    <CasPartitionDisplay journal={journal} />
                </CardContent>
            </Card>
            )}
        </div>
        
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl font-headline">
                    <Bot className="text-primary"/>
                    {t('journal.aiSummary')}
                </CardTitle>
                <CardDescription className="pt-2">{t('journal.aiDisclaimer')}</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading && !summaryInfo && (
                  <div className="space-y-4">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-full" />
                  </div>
                )}
                {error && <p className="text-destructive">{error}</p>}
                {!isLoading && !error && summaryInfo?.summary && (
                  <ContentBlockRenderer blocks={summaryInfo.summary} />
                )}
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl font-headline">
                    <BookCopy className="text-primary"/>
                    {t('journal.relatedJournals')}
                </CardTitle>
                <CardDescription>{t('journal.relatedDisclaimer')}</CardDescription>
            </CardHeader>
            <CardContent>
                <RelatedJournals
                    relatedJournals={summaryInfo?.relatedJournals ?? null}
                    isLoading={isLoading && !summaryInfo}
                    error={error}
                    onJournalSelect={onJournalSelect}
                />
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
