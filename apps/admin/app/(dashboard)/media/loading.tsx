import { Skeleton } from "@repo/ui/components/skeleton";
import { Table, TableBody } from "@repo/ui/components/table";
import { MediaSkeletonRows } from "../../../components/media-library";

export default function MediaLoading() {
  return (
    <div className="flex flex-1 flex-col gap-6 bg-background p-6 lg:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
            Content
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Media library</h1>
          <p className="max-w-lg text-muted-foreground">
            Files to share or link from the website. Anyone with a copied link
            can download the file.
          </p>
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="min-w-0 overflow-hidden rounded-md border bg-card">
        <div className="border-b bg-primary/15 p-2">
          <Skeleton className="h-9 w-full" />
        </div>
        <Table className="border-separate border-spacing-0">
          <TableBody className="[&_tr:last-child_td]:border-b-0">
            <MediaSkeletonRows />
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
