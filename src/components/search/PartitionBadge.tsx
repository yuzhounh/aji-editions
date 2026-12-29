import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/i18n/provider";

const zones = {
  "1": "level1",
  "2": "level2",
  "3": "level3",
  "4": "level4",
} as const;

export function PartitionBadge({ partition }: { partition: string }) {
  const { t } = useTranslation();
  const zone = partition.split("[", 1)[0].match(/\d+/)?.[0];
  if (!partition.trim()) return <span className="text-muted-foreground">—</span>;
  if (!zone || !(zone in zones)) return <Badge variant="secondary">{partition}</Badge>;

  return (
    <Badge
      variant={zones[zone as keyof typeof zones]}
      className="min-w-11 justify-center whitespace-nowrap rounded-md px-2 text-sm tabular-nums"
    >
      {t(`cas.partitions.${zone}`)}
    </Badge>
  );
}
