"use client";

import * as React from "react";
import { UploadIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@repo/ui/components/field";
import { Input } from "@repo/ui/components/input";
import { Modal } from "@repo/ui/modal";
import { formatBytes, uploadMedia, type MediaItem } from "../lib/media";

export function UploadMediaDialog({
  open,
  onOpenChange,
  onUploaded,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploaded: (item: MediaItem) => void;
}) {
  const [file, setFile] = React.useState<File | null>(null);
  const [name, setName] = React.useState("");
  const [progress, setProgress] = React.useState<number | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const uploading = progress !== null;

  function changeOpen(next: boolean) {
    onOpenChange(next);
    if (!next) {
      setFile(null);
      setName("");
      setError(null);
    }
  }

  function chooseFile(next: File | null) {
    setFile(next);
    setError(null);
    if (next && !name.trim()) {
      setName(next.name.replace(/\.[^.]+$/, ""));
    }
  }

  async function upload() {
    const title = name.trim();
    if (!file || !title) {
      return;
    }
    setProgress(0);
    setError(null);
    try {
      const item = await uploadMedia(title, file, (loaded, total) =>
        setProgress(Math.round((loaded / total) * 100)),
      );
      toast.success(`${item.name} uploaded.`);
      onUploaded(item);
      changeOpen(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not upload that file.",
      );
    } finally {
      setProgress(null);
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={changeOpen}
      icon={<UploadIcon />}
      title="Upload file"
      description="Add a file to the media library."
      confirmLabel={uploading ? `Uploading ${progress}%` : "Upload"}
      confirmVariant="default"
      confirmDisabled={!file || !name.trim()}
      pending={uploading}
      onConfirm={() => void upload()}
    >
      <Field>
        <FieldLabel htmlFor="media-file">File</FieldLabel>
        <Input
          id="media-file"
          type="file"
          disabled={uploading}
          onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
        />
        {file ? (
          <FieldDescription>{formatBytes(file.size)}</FieldDescription>
        ) : null}
      </Field>
      <Field>
        <FieldLabel htmlFor="media-name">Name</FieldLabel>
        <Input
          id="media-name"
          value={name}
          maxLength={200}
          disabled={uploading}
          placeholder="Prayer and Fasting guide"
          onChange={(event) => setName(event.target.value)}
        />
        <FieldDescription>
          Shown in the media library and used for search.
        </FieldDescription>
      </Field>
      {error ? (
        <p className="text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </Modal>
  );
}
