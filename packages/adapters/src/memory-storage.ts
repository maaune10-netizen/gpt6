import type { StorageProvider } from "@ai-experience/core";

export interface MemoryStorageProviderOptions {
  id?: string;
}

/**
 * Session-scoped storage backed by object URLs.
 * Files survive component remounts but not a page reload; that limitation is
 * explicit so hosts do not mistake it for durable storage.
 */
export function createMemoryStorageProvider(
  options: MemoryStorageProviderOptions = {},
): StorageProvider {
  const files = new Map<string, { url: string; name: string; type: string; size: number }>();
  let sequence = 0;

  return {
    id: options.id ?? "memory",
    async upload(file, uploadOptions) {
      uploadOptions?.onProgress?.(0);
      if (uploadOptions?.signal?.aborted) {
        throw new DOMException("Upload aborted", "AbortError");
      }
      const key = `memory:${++sequence}`;
      const name = file instanceof File ? file.name : `upload-${sequence}`;
      const url = URL.createObjectURL(file);
      files.set(key, { url, name, type: file.type, size: file.size });
      uploadOptions?.onProgress?.(100);
      return { key, url, name, size: file.size, mimeType: file.type };
    },
    async remove(key) {
      const record = files.get(key);
      if (record) URL.revokeObjectURL(record.url);
      files.delete(key);
    },
    async getUrl(key) {
      return files.get(key)?.url ?? null;
    },
  };
}
