import type { CSSProperties } from "react";
import { Skeleton } from "@repo/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { cn } from "@repo/ui/lib/utils";
import { defaultYear, monthsForYear, yearsThrough } from "@/lib/dgroup-weeks";

const MEMBER_COLUMN = "14rem";
const PROGRESS_COLUMN = "8rem";
const ROW_COUNT = 5;
const LEADER_CELL = "bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))]";
const NAME_WIDTHS = ["w-32", "w-28", "w-36", "w-24", "w-32"];

export default function DGroupsLoading() {
  const currentYear = new Date().getFullYear();
  const year = defaultYear(currentYear);
  const months = monthsForYear(year);
  const columns = months.flatMap((month, monthIndex) =>
    month.weeks.map((week, weekIndex) => ({
      id: week.id,
      number: week.number,
      startDay: week.startDay,
      endDay: week.endDay,
      monthIndex,
      lastInMonth: weekIndex === month.weeks.length - 1,
    })),
  );
  const nameWidth = `calc(${MEMBER_COLUMN} + ${PROGRESS_COLUMN})`;

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 bg-background p-6 lg:p-8 h-full">
      <div className="flex flex-col gap-1">
        <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
          DGroups
        </p>
        <h1 className="text-3xl font-bold tracking-tight">DGroups</h1>
        <p className="text-sm text-muted-foreground">
          Weekly attendance for the members in each dgroup.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Skeleton className="h-8 w-full max-w-sm rounded-md" />
        <div className="flex flex-wrap items-center gap-6">
          <FilterSkeleton label="Branch" pills={["w-14", "w-24", "w-24"]} />
          {yearsThrough(currentYear).length > 1 ? (
            <FilterSkeleton label="Year" pills={["w-14", "w-14"]} />
          ) : null}
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="overflow-hidden rounded-md border bg-card">
          <div className="md:hidden">
            <div className="bg-foreground px-3 py-2">
              <Skeleton className="h-6 w-40 bg-background/30" />
              <Skeleton className="mt-1 h-3 w-48 bg-background/20" />
            </div>
            <div className="border-b bg-primary/15 p-2">
              <Skeleton className="h-8 w-full rounded-md" />
            </div>
            <div className="flex flex-col gap-3 p-3">
              {Array.from({ length: ROW_COUNT }, (_, index) => {
                const leader = index === 0;
                return (
                  <div
                    key={index}
                    className={cn(
                      "flex flex-col gap-3 rounded-lg border p-3",
                      leader ? LEADER_CELL : "bg-card",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-8 shrink-0 rounded-full" />
                      <div className="flex min-w-0 flex-col gap-1.5">
                        <Skeleton
                          className={cn("h-4", NAME_WIDTHS[index] ?? "w-32")}
                        />
                        {leader ? <Skeleton className="h-3 w-12" /> : null}
                      </div>
                    </div>
                    {leader ? null : (
                      <>
                        <div className="flex flex-col gap-1">
                          <Skeleton className="h-4 w-10" />
                          <Skeleton className="h-1.5 w-full rounded-full" />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {Array.from({ length: 5 }, (_, week) => (
                            <div
                              key={week}
                              className="flex min-w-12 flex-col items-center gap-1"
                            >
                              <Skeleton className="h-3 w-10" />
                              <Skeleton className="h-2.5 w-8" />
                              <Skeleton className="size-4 rounded-[4px]" />
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="hidden md:block">
          <Table className="border-separate border-spacing-0">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead
                  colSpan={2}
                  style={lockedColumn(nameWidth)}
                  className="sticky left-0 z-30 border-r border-b border-foreground bg-foreground text-background"
                >
                  <span className="text-xs font-bold tracking-[0.16em] uppercase">
                    {year}
                  </span>
                </TableHead>
                {months.map((month) => (
                  <TableHead
                    key={month.id}
                    colSpan={month.weeks.length}
                    className="border-r border-b border-foreground/80 bg-foreground text-center text-background"
                  >
                    <span className="text-xs font-bold tracking-[0.14em] uppercase">
                      {month.name}
                    </span>
                  </TableHead>
                ))}
              </TableRow>
              <TableRow className="hover:bg-transparent">
                <TableHead
                  colSpan={2}
                  style={lockedColumn(nameWidth)}
                  className="sticky left-0 z-30 h-auto border-r border-b bg-primary/15 py-2"
                >
                  <Skeleton className="h-8 w-full rounded-md" />
                </TableHead>
                {columns.length > 0 ? (
                  <TableHead
                    colSpan={columns.length}
                    className="border-b bg-primary/15"
                  />
                ) : null}
              </TableRow>
              <TableRow className="hover:bg-transparent">
                <TableHead
                  style={lockedColumn(MEMBER_COLUMN)}
                  className="sticky left-0 z-20 border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase"
                >
                  Member
                </TableHead>
                <TableHead
                  style={{
                    ...lockedColumn(PROGRESS_COLUMN),
                    left: MEMBER_COLUMN,
                  }}
                  className="sticky z-20 border-r border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)]"
                >
                  Progress
                </TableHead>
                {columns.map((column) => (
                  <TableHead
                    key={column.id}
                    className={cn(
                      "min-w-16 border-b px-1 text-center text-xs font-medium whitespace-normal text-muted-foreground",
                      monthTone(column.monthIndex),
                      column.lastInMonth && "border-r",
                    )}
                  >
                    Week {column.number}
                    <span className="block">
                      {column.startDay}–{column.endDay}
                    </span>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {Array.from({ length: ROW_COUNT }, (_, index) => {
                const leader = index === 0;
                return (
                  <TableRow key={index} className="hover:bg-transparent">
                    <TableCell
                      style={lockedColumn(MEMBER_COLUMN)}
                      className={cn(
                        "sticky left-0 z-10",
                        leader ? LEADER_CELL : "bg-card",
                      )}
                    >
                      <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                        <Skeleton className="size-8 shrink-0 rounded-full" />
                        <div className="flex min-w-0 flex-col gap-1.5">
                          <Skeleton
                            className={cn("h-4", NAME_WIDTHS[index] ?? "w-32")}
                          />
                          {leader ? <Skeleton className="h-3 w-12" /> : null}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell
                      style={{
                        ...lockedColumn(PROGRESS_COLUMN),
                        left: MEMBER_COLUMN,
                      }}
                      className={cn(
                        "sticky z-10 border-r shadow-[4px_0_8px_-6px_rgba(0,0,0,0.28)]",
                        leader ? LEADER_CELL : "bg-card",
                      )}
                    >
                      {leader ? null : (
                        <div className="flex w-full flex-col gap-1">
                          <Skeleton className="h-4 w-10" />
                          <Skeleton className="h-1.5 w-full rounded-full" />
                        </div>
                      )}
                    </TableCell>
                    {columns.map((column) => (
                      <TableCell
                        key={column.id}
                        className={cn(
                          "text-center",
                          leader ? LEADER_CELL : monthTone(column.monthIndex),
                          column.lastInMonth && "border-r",
                        )}
                      >
                        {leader ? null : (
                          <Skeleton className="mx-auto size-4 rounded-[4px]" />
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-5 w-40" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24 rounded-md" />
          <Skeleton className="h-8 w-16 rounded-md" />
        </div>
      </div>
    </div>
  );
}

function FilterSkeleton({ label, pills }: { label: string; pills: string[] }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
        {label}
      </p>
      <div className="flex flex-wrap gap-2">
        {pills.map((width, index) => (
          <Skeleton
            key={`${label}-${index}`}
            className={cn("h-8 rounded-full", width)}
          />
        ))}
      </div>
    </div>
  );
}

function monthTone(index: number): string {
  return index % 2 === 0 ? "bg-white" : "bg-muted/10";
}

function lockedColumn(width: string): CSSProperties {
  return { width, minWidth: width, maxWidth: width };
}
