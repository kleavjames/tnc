import { Card, CardContent } from "@repo/ui/components/card";
import { Skeleton } from "@repo/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";

const ROW_COUNT = 6;

export default function BndcLoading() {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 bg-background p-6 lg:p-8 h-full">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
            BNDC
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            Confirmed participants
          </h1>
          <p className="text-sm text-muted-foreground">
            Members confirmed to join Beyond the Numbers Discipleship Conference.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <StatSkeleton label="Confirmed" />
          <StatSkeleton label="Slots left" />
        </div>
      </div>

      <Skeleton className="h-8 w-full max-w-sm" />

      <div className="min-w-0 overflow-hidden rounded-md border bg-card">
        <Table className="border-separate border-spacing-0">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Member
              </TableHead>
              <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Membership ID
              </TableHead>
              <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Mobile
              </TableHead>
              <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Email
              </TableHead>
              <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Branch
              </TableHead>
              <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Confirmed
              </TableHead>
              <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="[&_tr:last-child_td]:border-b-0">
            {Array.from({ length: ROW_COUNT }, (_, index) => (
              <TableRow key={index} className="hover:bg-transparent">
                <TableCell className="border-b bg-card">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 shrink-0 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-28" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-28" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-40" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-32" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="size-8" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function StatSkeleton({ label }: { label: string }) {
  return (
    <Card size="sm" className="min-w-28">
      <CardContent className="flex flex-col gap-1">
        <p className="text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
          {label}
        </p>
        <Skeleton className="h-9 w-12" />
      </CardContent>
    </Card>
  );
}
