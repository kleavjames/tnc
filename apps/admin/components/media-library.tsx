"use client";

import * as React from "react";
import {
  CopyIcon,
  DownloadIcon,
  SearchIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Skeleton } from "@repo/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { Modal } from "@repo/ui/modal";
import {
  deleteMedia,
  downloadMedia,
  formatBytes,
  listMedia,
  type MediaItem,
} from "../lib/media";
import { UploadMediaDialog } from "./upload-media-dialog";
import { useCanWrite } from "./write-access";

const COLUMN_COUNT = 4;

const headerClassName =
  "border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase";

const cellClassName = "border-b bg-card group-hover:bg-muted/50";

export function MediaLibrary() {
  const canWrite = useCanWrite();
  const [items, setItems] = React.useState<MediaItem[] | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState<MediaItem | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    void listMedia()
      .then((list) => {
        if (!cancelled) {
          setItems(list);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFailed(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const search = query.trim().toLowerCase();
  const visible = (items ?? []).filter(
    (item) =>
      item.name.toLowerCase().includes(search) ||
      item.fileName.toLowerCase().includes(search),
  );

  async function copyLink(item: MediaItem) {
    try {
      await navigator.clipboard.writeText(item.link);
      toast.success("Link copied.");
    } catch {
      toast.error("Could not copy the link.");
    }
  }

  async function download(item: MediaItem) {
    try {
      await downloadMedia(item.id);
    } catch {
      toast.error("Could not download that file.");
    }
  }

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
        {canWrite ? (
          <Button size="lg" onClick={() => setUploadOpen(true)}>
            <UploadIcon data-icon="inline-start" />
            Upload file
          </Button>
        ) : null}
      </div>

      <div className="min-w-0 overflow-hidden rounded-md border bg-card">
        <Table className="border-separate border-spacing-0">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead
                colSpan={COLUMN_COUNT}
                className="h-auto border-b bg-primary/15 py-2"
              >
                <div className="relative">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search files..."
                    aria-label="Search files"
                    className="bg-card pl-8"
                  />
                </div>
              </TableHead>
            </TableRow>
            <TableRow className="hover:bg-transparent">
              <TableHead className={headerClassName}>Name</TableHead>
              <TableHead className={headerClassName}>Size</TableHead>
              <TableHead className={headerClassName}>Date uploaded</TableHead>
              <TableHead className={headerClassName}>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="[&_tr:last-child_td]:border-b-0">
            {failed ? (
              <MessageRow>
                Could not load files. Refresh the page to try again.
              </MessageRow>
            ) : items === null ? (
              <MediaSkeletonRows />
            ) : visible.length === 0 ? (
              <MessageRow>
                {items.length === 0
                  ? "No files yet."
                  : "No files match your search."}
              </MessageRow>
            ) : (
              visible.map((item) => (
                <TableRow key={item.id} className="group hover:bg-transparent">
                  <TableCell className={cellClassName}>
                    <div className="max-w-xs">
                      <span className="block truncate font-semibold">
                        {item.name}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {item.fileName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className={cellClassName}>
                    {formatBytes(item.size)}
                  </TableCell>
                  <TableCell className={cellClassName}>
                    {formatDate(item.createdAt)}
                  </TableCell>
                  <TableCell className={cellClassName}>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Copy link to ${item.name}`}
                        onClick={() => void copyLink(item)}
                      >
                        <CopyIcon data-icon="inline-start" />
                        Copy link
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        aria-label={`Download ${item.name}`}
                        onClick={() => void download(item)}
                      >
                        <DownloadIcon data-icon="inline-start" />
                        Download
                      </Button>
                      {canWrite ? (
                        <Button
                          variant="destructive"
                          size="icon-sm"
                          aria-label={`Delete ${item.name}`}
                          onClick={() => setDeleting(item)}
                        >
                          <Trash2Icon />
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <UploadMediaDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onUploaded={(item) =>
          setItems((current) => [item, ...(current ?? [])])
        }
      />
      {deleting ? (
        <DeleteMediaDialog
          item={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={(id) =>
            setItems(
              (current) => current?.filter((item) => item.id !== id) ?? null,
            )
          }
        />
      ) : null}
    </div>
  );
}

function DeleteMediaDialog({
  item,
  onClose,
  onDeleted,
}: {
  item: MediaItem;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function remove() {
    setPending(true);
    setError(null);
    try {
      await deleteMedia(item.id);
      toast.success(`${item.name} deleted.`);
      onDeleted(item.id);
      onClose();
    } catch {
      setError("Could not delete that file. Please try again.");
      setPending(false);
    }
  }

  return (
    <Modal
      open
      onOpenChange={onClose}
      icon={<Trash2Icon />}
      title="Delete file"
      description="This action cannot be undone."
      confirmLabel={pending ? "Deleting..." : "Delete"}
      pending={pending}
      onConfirm={() => void remove()}
    >
      <p>
        You are about to permanently delete{" "}
        <span className="font-semibold text-foreground">“{item.name}”</span>.
        Links to it will stop working, including any download button on the
        website that uses it.
      </p>
      {error ? (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}

function MessageRow({ children }: { children: React.ReactNode }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell
        colSpan={COLUMN_COUNT}
        className="bg-card py-8 text-center text-sm text-muted-foreground"
      >
        {children}
      </TableCell>
    </TableRow>
  );
}

export function MediaSkeletonRows() {
  return Array.from({ length: 5 }, (_, index) => (
    <TableRow key={index} className="hover:bg-transparent">
      <TableCell className={cellClassName}>
        <Skeleton className="h-8 w-56" />
      </TableCell>
      <TableCell className={cellClassName}>
        <Skeleton className="h-4 w-16" />
      </TableCell>
      <TableCell className={cellClassName}>
        <Skeleton className="h-4 w-24" />
      </TableCell>
      <TableCell className={cellClassName}>
        <Skeleton className="h-8 w-52" />
      </TableCell>
    </TableRow>
  ));
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
