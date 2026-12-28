"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@repo/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@repo/ui/components/card";
import { Label } from "@repo/ui/components/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import type { MediaItem } from "@/lib/media";
import { requestJson } from "@/lib/storage";
import { useCanWrite } from "./write-access";

const NONE = "none";

export function PrayerFastingCard({
  mediaId,
  pdfs,
}: {
  mediaId: string | null;
  pdfs: MediaItem[];
}) {
  const canWrite = useCanWrite();
  const [selected, setSelected] = useState(mediaId ?? NONE);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = [
    { value: NONE, label: "None (hide the button)" },
    ...pdfs.map((pdf) => ({ value: pdf.id, label: pdf.name })),
  ];

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await requestJson("/api/content", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          prayerFastingMediaId: selected === NONE ? null : selected,
        }),
      });
      toast.success("Prayer and Fasting PDF saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the PDF.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Prayer and Fasting PDF
        </CardTitle>
        <CardDescription>
          File behind the “Download PDF” button on the Prayer and Fasting page.
          PDFs come from the Media library.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="prayer-fasting-pdf">PDF</Label>
          <Select
            items={items}
            value={selected}
            disabled={!canWrite}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setSelected(value);
              }
            }}
          >
            <SelectTrigger id="prayer-fasting-pdf" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {items.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {canWrite ? (
          <Button type="button" disabled={saving} onClick={() => void save()}>
            Save
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
