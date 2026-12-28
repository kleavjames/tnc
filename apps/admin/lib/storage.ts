type SignedUpload = {
  key: string;
  url: string;
  expiresAt: string;
};

export async function uploadFile(
  file: File,
  options?: {
    /** Route that issues the signed upload URL. Defaults to article files. */
    endpoint?: string;
    onProgress?: (loaded: number, total: number) => void;
    signal?: AbortSignal;
  },
): Promise<{ key: string }> {
  const contentType = file.type || "application/octet-stream";
  const endpoint = options?.endpoint ?? "/api/storage/uploads";
  const ticket = await requestJson<SignedUpload>(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ filename: file.name, contentType }),
  });

  await putFile(ticket.url, file, contentType, options);
  return { key: ticket.key };
}

export function describeObject(
  key: string,
): Promise<{ size: number; contentType: string }> {
  return requestJson(
    `/api/storage/objects/details?key=${encodeURIComponent(key)}`,
  );
}

export async function presignDownload(key: string): Promise<string> {
  const ticket = await requestJson<{ url: string }>(
    `/api/storage/downloads?key=${encodeURIComponent(key)}`,
  );
  return ticket.url;
}

export async function downloadObject(key: string): Promise<void> {
  window.location.assign(await presignDownload(key));
}

export function deleteObject(key: string): Promise<{ deleted: true }> {
  return requestJson(`/api/storage/objects?key=${encodeURIComponent(key)}`, {
    method: "DELETE",
  });
}

function putFile(
  url: string,
  file: File,
  contentType: string,
  options?: {
    onProgress?: (loaded: number, total: number) => void;
    signal?: AbortSignal;
  },
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("content-type", contentType);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        options?.onProgress?.(event.loaded, event.total);
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(new Error("Upload to storage failed"));
    };
    xhr.onerror = () => reject(new Error("Upload to storage failed"));
    xhr.onabort = () =>
      reject(new DOMException("Upload canceled", "AbortError"));
    options?.signal?.addEventListener("abort", () => xhr.abort(), {
      once: true,
    });
    if (options?.signal?.aborted) {
      xhr.abort();
      return;
    }
    xhr.send(file);
  });
}

/** Calls a same-origin `/api` route and throws the API's message on failure. */
export async function requestJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const body = (await response.json()) as { message?: unknown };
      if (typeof body.message === "string") {
        detail = body.message;
      }
    } catch {
      // The status line is enough when the body is not JSON.
    }
    throw new Error(detail);
  }

  return response.json() as Promise<T>;
}
