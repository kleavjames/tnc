"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutGridIcon,
  ListIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import { Badge } from "@repo/ui/components/badge";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Modal } from "@repo/ui/modal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui/components/dropdown-menu";
import { Input } from "@repo/ui/components/input";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@repo/ui/components/pagination";
import { ChoiceGroup } from "@repo/ui/choice-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";
import { Tabs, TabsList, TabsTrigger } from "@repo/ui/components/tabs";
import { ToggleGroup, ToggleGroupItem } from "@repo/ui/components/toggle-group";
import { cn } from "@repo/ui/lib/utils";
import {
  ARTICLE_TYPE_LABELS,
  ARTICLE_LANGUAGE_LABELS,
  type Article,
  type ArticleType,
} from "../lib/articles";
import { presignDownload } from "../lib/storage";
import { useCanWrite } from "./write-access";

type TypeFilter = "all" | ArticleType;
type ViewMode = "list" | "covers";

const PAGE_SIZES = [25, 50, 75, 100] as const;

type PageSize = (typeof PAGE_SIZES)[number];

const sortItems = [
  { label: "Newest first", value: "newest" },
  { label: "Oldest first", value: "oldest" },
  { label: "Title A–Z", value: "title" },
];

function ResourceCover({
  imageKey,
  className,
}: {
  imageKey: string | null;
  className?: string;
}) {
  const [src, setSrc] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!imageKey) {
      setSrc(null);
      return;
    }
    let cancel = false;
    void presignDownload(imageKey)
      .then((url) => {
        if (!cancel) {
          setSrc(url);
        }
      })
      .catch(() => undefined);
    return () => {
      cancel = true;
    };
  }, [imageKey]);

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-md bg-muted",
        className,
      )}
    >
      {src ? (
        <img
          src={src}
          alt=""
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <Image
          src="/tnc-logo-v2-transparent.png"
          alt=""
          width={80}
          height={80}
          className="size-1/2 object-contain"
        />
      )}
    </div>
  );
}

function formatUploaded(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function TypeBadge({ type }: { type: ArticleType }) {
  return <Badge variant="secondary">{ARTICLE_TYPE_LABELS[type]}</Badge>;
}

function LanguageBadges({ article }: { article: Article }) {
  return article.locales.map((locale) => (
    <Badge key={locale.language} variant="outline">
      {ARTICLE_LANGUAGE_LABELS[locale.language]}
    </Badge>
  ));
}

const STATUS_LABELS: Record<Article["articleStatus"], string> = {
  draft: "Draft",
  published: "Published",
  unpublish: "Unpublished",
};

function ResourceActions({ article }: { article: Article }) {
  const router = useRouter();
  const canWrite = useCanWrite();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function onOpenChange(open: boolean) {
    if (deleting) {
      return;
    }
    setConfirmOpen(open);
    if (!open) {
      setError(null);
    }
  }

  async function remove() {
    setDeleting(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/articles/${encodeURIComponent(article.id)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        setError("Could not delete this article. Please try again.");
        return;
      }
      setConfirmOpen(false);
      router.refresh();
    } catch {
      setError("Could not delete this article. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <Modal
        open={confirmOpen}
        onOpenChange={onOpenChange}
        icon={<Trash2Icon />}
        title="Delete article"
        description="This action cannot be undone."
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        pending={deleting}
        onConfirm={() => void remove()}
      >
        <p>
          You are about to permanently delete{" "}
          <span className="font-semibold text-foreground">
            “{article.title}”
          </span>
          . It will no longer be available to readers.
        </p>
        {error ? <p className="text-destructive">{error}</p> : null}
      </Modal>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon" />}>
          <MoreHorizontalIcon />
          <span className="sr-only">Open actions for {article.title}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-40">
          <DropdownMenuGroup>
            <DropdownMenuItem
              onClick={() => router.push(`/resources/${article.id}`)}
            >
              {canWrite ? "Edit" : "View"}
            </DropdownMenuItem>
            {canWrite ? (
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setConfirmOpen(true)}
              >
                Delete
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

function filterResources(
  articles: Article[],
  {
    type,
    query,
    series,
    sort,
  }: {
    type: TypeFilter;
    query: string;
    series: string;
    sort: string;
  },
) {
  const normalized = query.trim().toLowerCase();

  const filtered = articles.filter((article) => {
    const matchesType = type === "all" || article.type === type;
    const matchesSeries = series === "all" || article.series === series;
    const matchesQuery =
      normalized.length === 0 ||
      article.title.toLowerCase().includes(normalized) ||
      article.subtitle.toLowerCase().includes(normalized) ||
      article.verse.toLowerCase().includes(normalized);

    return matchesType && matchesSeries && matchesQuery;
  });

  return [...filtered].sort((a, b) => {
    if (sort === "title") {
      return a.title.localeCompare(b.title);
    }

    const aTime = Date.parse(a.uploadedAt);
    const bTime = Date.parse(b.uploadedAt);
    return sort === "oldest" ? aTime - bTime : bTime - aTime;
  });
}

export function ResourcesView({ articles }: { articles: Article[] }) {
  const canWrite = useCanWrite();
  const [type, setType] = React.useState<TypeFilter>("all");
  const [view, setView] = React.useState<ViewMode>("list");
  const [query, setQuery] = React.useState("");
  const [series, setSeries] = React.useState("all");
  const [sort, setSort] = React.useState("newest");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState<PageSize>(25);

  const typeTabs = [
    { value: "all" as const, label: "All", count: articles.length },
    ...(["glc", "lnl", "sermon"] as const).map((value) => ({
      value,
      label: ARTICLE_TYPE_LABELS[value],
      count: articles.filter((article) => article.type === value).length,
    })),
  ];
  const seriesNames = [
    ...new Set(
      articles.flatMap((article) => (article.series ? [article.series] : [])),
    ),
  ].sort((a, b) => a.localeCompare(b));
  const seriesItems = [
    { label: "Series: All", value: "all" },
    ...seriesNames.map((name) => ({ label: name, value: name })),
  ];
  const visibleArticles = filterResources(articles, {
    type,
    query,
    series,
    sort,
  });
  const pageCount = Math.max(1, Math.ceil(visibleArticles.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * pageSize;
  const pageArticles = visibleArticles.slice(pageStart, pageStart + pageSize);

  function showPage(nextPage: number) {
    setPage(Math.min(Math.max(nextPage, 1), pageCount));
  }

  function changePageSize(nextSize: string) {
    const size = PAGE_SIZES.find((item) => String(item) === nextSize);
    if (!size) {
      return;
    }
    setPageSize(size);
    setPage(1);
  }

  function changeQuery(value: string) {
    setQuery(value);
    setPage(1);
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-6 lg:p-8 bg-background">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-xs font-bold tracking-[0.18em] text-primary uppercase">
            Articles, Sermons, and more
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Resources</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {canWrite ? (
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/resources/new" />}
            >
              <PlusIcon data-icon="inline-start" />
              New article
            </Button>
          ) : null}
          <ToggleGroup
            variant="outline"
            spacing={0}
            value={[view]}
            onValueChange={(value) => {
              if (value[0]) {
                setView(value[0] as ViewMode);
              }
            }}
          >
            <ToggleGroupItem value="list">
              <ListIcon data-icon="inline-start" />
              List
            </ToggleGroupItem>
            <ToggleGroupItem value="covers">
              <LayoutGridIcon data-icon="inline-start" />
              Covers
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          value={type}
          onValueChange={(value) => {
            setType(value as TypeFilter);
            setPage(1);
          }}
        >
          <TabsList variant="line" className="gap-2">
            {typeTabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
                <Badge variant="default" className="text-[0.625rem]">
                  {tab.count}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            items={seriesItems}
            value={series}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setSeries(value);
                setPage(1);
              }
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} align="end">
              <SelectGroup>
                {seriesItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            items={sortItems}
            value={sort}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setSort(value);
                setPage(1);
              }
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} align="end">
              <SelectGroup>
                {sortItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </div>

      {articles.length === 0 ? (
        <p className="rounded-md border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          No articles yet.
        </p>
      ) : view === "list" ? (
        <ResourcesTable
          articles={pageArticles}
          query={query}
          onQueryChange={changeQuery}
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="rounded-md border bg-primary/15 p-2">
            <ResourceSearch query={query} onQueryChange={changeQuery} />
          </div>
          {pageArticles.length === 0 ? (
            <p className="rounded-md border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
              No articles match these filters.
            </p>
          ) : (
            <ResourcesCoverGrid articles={pageArticles} />
          )}
        </div>
      )}

      {visibleArticles.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            Showing {pageStart + 1}–{pageStart + pageArticles.length} of{" "}
            {visibleArticles.length} articles
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <p className="text-sm text-muted-foreground">Rows</p>
              <ChoiceGroup
                id="resource-page-size"
                label="Rows per page"
                size="xs"
                value={String(pageSize)}
                options={PAGE_SIZES.map((size) => ({
                  value: String(size),
                  label: String(size),
                }))}
                onChange={changePageSize}
              />
            </div>
            <ResourcesPagination
              page={currentPage}
              pageCount={pageCount}
              onPageChange={showPage}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ResourcesPagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <Pagination className="mx-0 w-auto justify-end">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#"
            aria-disabled={page === 1}
            className={
              page === 1 ? "pointer-events-none opacity-50" : undefined
            }
            onClick={(event) => {
              event.preventDefault();
              onPageChange(page - 1);
            }}
          />
        </PaginationItem>
        {pageList(page, pageCount).map((item, index) => (
          <PaginationItem
            key={item === "ellipsis" ? `ellipsis-${index}` : item}
          >
            {item === "ellipsis" ? (
              <PaginationEllipsis />
            ) : (
              <PaginationLink
                href="#"
                isActive={item === page}
                onClick={(event) => {
                  event.preventDefault();
                  onPageChange(item);
                }}
              >
                {item}
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext
            href="#"
            aria-disabled={page === pageCount}
            className={
              page === pageCount ? "pointer-events-none opacity-50" : undefined
            }
            onClick={(event) => {
              event.preventDefault();
              onPageChange(page + 1);
            }}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

function pageList(page: number, pageCount: number): Array<number | "ellipsis"> {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const items: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pageCount - 1, page + 1);
  if (start > 2) {
    items.push("ellipsis");
  }
  for (let number = start; number <= end; number += 1) {
    items.push(number);
  }
  if (end < pageCount - 1) {
    items.push("ellipsis");
  }
  items.push(pageCount);
  return items;
}

const COLUMN_COUNT = 7;

const headerClassName =
  "border-b bg-card text-xs font-bold tracking-wide text-muted-foreground uppercase";

const cellClassName = "border-b bg-card group-hover:bg-muted/50";

function ResourceSearch({
  query,
  onQueryChange,
}: {
  query: string;
  onQueryChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Search title or scripture..."
        aria-label="Search articles"
        className="bg-card pl-8"
      />
    </div>
  );
}

function ResourcesTable({
  articles,
  query,
  onQueryChange,
}: {
  articles: Article[];
  query: string;
  onQueryChange: (value: string) => void;
}) {
  return (
    <div className="min-w-0 overflow-hidden rounded-md border bg-card">
      <Table className="border-separate border-spacing-0">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead
              colSpan={COLUMN_COUNT}
              className="h-auto border-b bg-primary/15 py-2"
            >
              <ResourceSearch query={query} onQueryChange={onQueryChange} />
            </TableHead>
          </TableRow>
          <TableRow className="hover:bg-transparent">
            <TableHead className={headerClassName}>Title</TableHead>
            <TableHead className={headerClassName}>Series</TableHead>
            <TableHead className={headerClassName}>Type</TableHead>
            <TableHead className={headerClassName}>Language</TableHead>
            <TableHead className={headerClassName}>Status</TableHead>
            <TableHead className={headerClassName}>Date uploaded</TableHead>
            <TableHead className={headerClassName}>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="[&_tr:last-child_td]:border-b-0">
          {articles.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={COLUMN_COUNT}
                className="bg-card py-8 text-center text-sm text-muted-foreground"
              >
                No articles match these filters.
              </TableCell>
            </TableRow>
          ) : (
            articles.map((article) => (
              <TableRow key={article.id} className="group hover:bg-transparent">
                <TableCell className={cn(cellClassName, "whitespace-normal")}>
                  <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                    <ResourceCover
                      imageKey={article.imageKey}
                      className="size-12 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="block truncate font-semibold">
                        {article.title}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {article.verse}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className={cellClassName}>
                  {article.series ?? "No series"}
                </TableCell>
                <TableCell className={cellClassName}>
                  <TypeBadge type={article.type} />
                </TableCell>
                <TableCell className={cellClassName}>
                  <div className="flex flex-wrap gap-1">
                    <LanguageBadges article={article} />
                  </div>
                </TableCell>
                <TableCell className={cellClassName}>
                  {STATUS_LABELS[article.articleStatus]}
                </TableCell>
                <TableCell className={cellClassName}>
                  {formatUploaded(article.uploadedAt)}
                </TableCell>
                <TableCell className={cellClassName}>
                  <ResourceActions article={article} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

function ResourcesCoverGrid({ articles }: { articles: Article[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {articles.map((article) => (
        <Card key={article.id}>
          <ResourceCover
            imageKey={article.imageKey}
            className="mx-4 aspect-[4/3]"
          />
          <CardHeader>
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 flex-col gap-1">
                <CardTitle>{article.title}</CardTitle>
                <span className="text-sm text-muted-foreground">
                  {article.verse}
                </span>
              </div>
              <ResourceActions article={article} />
            </div>
            {article.subtitle ? (
              <CardDescription>{article.subtitle}</CardDescription>
            ) : null}
            <div className="flex flex-wrap items-center gap-1">
              <TypeBadge type={article.type} />
              <LanguageBadges article={article} />
            </div>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}
