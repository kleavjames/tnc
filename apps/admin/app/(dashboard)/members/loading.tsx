import Link from "next/link";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Skeleton } from "@repo/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";

const ROW_COUNT = 8;

const FILTERS = [
  { label: "Branch", pills: ["w-14", "w-24", "w-24"] },
  { label: "Gender", pills: ["w-14", "w-16", "w-20"] },
  { label: "Dgroup leader", pills: ["w-14", "w-14", "w-14"] },
  {
    label: "Civil status",
    pills: ["w-14", "w-16", "w-20", "w-20", "w-24"],
  },
] as const;

export default function MembersLoading() {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-6 p-6 lg:p-8 bg-background h-full">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
            Church directory
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Members</h1>
        </div>
        <Button
          size="lg"
          className="shrink-0"
          nativeButton={false}
          render={<Link href="/members/pending" />}
        >
          Pending registrations
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-x-10 gap-y-4">
          {FILTERS.map((filter) => (
            <div key={filter.label} className="flex min-w-0 flex-col gap-2">
              <p className="text-sm font-medium">{filter.label}</p>
              <div className="flex flex-wrap gap-2">
                {filter.pills.map((width, index) => (
                  <Skeleton
                    key={`${filter.label}-${index}`}
                    className={`h-8 rounded-full ${width}`}
                  />
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="min-w-0 overflow-hidden rounded-md border bg-card">
        <Table className="border-separate border-spacing-0">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead
                colSpan={6}
                className="h-auto border-b bg-primary/15 py-2"
              >
                <Skeleton className="h-9 w-full rounded-md bg-card" />
              </TableHead>
            </TableRow>
            <TableRow className="hover:bg-transparent">
              <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Member
              </TableHead>
              <TableHead className="border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase">
                DGroup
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
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="[&_tr:last-child_td]:border-b-0">
            {Array.from({ length: ROW_COUNT }, (_, index) => (
              <TableRow key={index} className="hover:bg-transparent">
                <TableCell className="border-b bg-card">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-8 rounded-full" />
                    <Skeleton className="h-4 w-36" />
                  </div>
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-16" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-28" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-28" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="h-4 w-44" />
                </TableCell>
                <TableCell className="border-b bg-card">
                  <Skeleton className="size-8" />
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
