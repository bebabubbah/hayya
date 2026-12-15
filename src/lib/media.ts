"use client";

// Photos and voice recordings people attach to contributions are kept in this browser's IndexedDB
// (localStorage is too small for media). Records refer to them as "idb:<id>". Nothing is uploaded:
// this prototype has no media server, so a contribution's media is only visible on the device that made it.

import { useEffect, useState } from "react";

const DB = "hayya-media";
const STORE = "blobs";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("IndexedDB unavailable"));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = run(t.objectStore(STORE));
        t.oncomplete = () => {
          resolve(req.result);
          db.close();
        };
        t.onerror = t.onabort = () => {
          reject(t.error ?? req.error);
          db.close();
        };
      }),
  );
}

/** Store a blob and return its "idb:" reference. Throws if the device's storage is full. */
export async function putMedia(blob: Blob): Promise<string> {
  const id = `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  await tx("readwrite", (s) => s.put(blob, id));
  return `idb:${id}`;
}

export async function getMedia(ref: string): Promise<Blob | null> {
  if (!ref.startsWith("idb:")) return null;
  const b = await tx<Blob | undefined>("readonly", (s) => s.get(ref.slice(4)) as IDBRequest<Blob | undefined>);
  return b ?? null;
}

export async function deleteMedia(ref: string) {
  if (ref.startsWith("idb:")) await tx("readwrite", (s) => s.delete(ref.slice(4)));
}

/**
 * A usable src for a media reference: /public paths and data URLs pass through; "idb:" references
 * become object URLs (revoked on unmount). Returns null while loading and "missing" if the media
 * isn't on this device.
 */
export function useMediaSrc(ref: string | undefined): string | null | "missing" {
  const direct = ref && !ref.startsWith("idb:") ? ref : null;
  const [state, setState] = useState<{ ref: string; url: string | "missing" } | null>(null);
  useEffect(() => {
    if (!ref || !ref.startsWith("idb:")) return;
    let url: string | null = null;
    let live = true;
    getMedia(ref)
      .then((b) => {
        if (!live) return;
        if (!b) return setState({ ref, url: "missing" });
        url = URL.createObjectURL(b);
        setState({ ref, url });
      })
      .catch(() => live && setState({ ref, url: "missing" }));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [ref]);
  if (!ref) return null;
  if (direct) return direct;
  return state && state.ref === ref ? state.url : null;
}

/** Resize an image file on the device (longest side ≤ max) and return it as a JPEG blob. */
export async function resizeImage(file: File, max = 1400, quality = 0.84): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k);
  const h = Math.round(bmp.height * k);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", quality));
}
