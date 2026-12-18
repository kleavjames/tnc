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

export default function ResourcesLoading() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-6 lg:p-8 bg-background h-full">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
            Articles, Sermons, and more
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Resources</h1>
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-36" />
          <Skeleton className="h-8 w-40" />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Skeleton className="h-6 w-12" />
          <Skeleton className="h-6 w-14" />
          <Skeleton className="h-6 w-14" />
          <Skeleton className="h-6 w-20" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-8 w-36" />
        </div>
      </div>

      <div className="min-w-0 overflow-hidden rounded-md border bg-card">
        <Table className="border-separate border-spacing-0">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead
                colSpan={7}
                className="h-auto border-b bg-primary/15 py-2"
              >
                <Skeleton className="h-9 w-full rounded-md bg-card" />
              </TableHead>
            </TableRow>
            <TableRow className="hover:bg-transparent">
              {(
                [
                  "Title",
                  "Series",
                  "Type",
                  "Language",
                  "Status",
                  "Date uploaded",
                  "Actions",
                ] as const
              ).map((label) => (
                <TableHead
                  key={label}
                  className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase"
                >
                  {label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="[&_tr:last-child_td]:border-b-0">
            {Array.from({ length: ROW_COUNT }, (_, index) => (
              <TableRow key={index} className="hover:bg-transparent">
                <TableCell className="border-b bg-card">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-12 shrink-0 rounded-md" />
                    <div className="flex min-w-0 flex-col gap-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-28" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-5 w-16 rounded-full" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-5 w-14 rounded-full" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-20" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="size-9" />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-8 w-72" />
      </div>
    </div>
  );
}
