"use client";
import { useCallback, useEffect, useState } from "react";
import { allPhotos, deletePhoto, savePhoto, type SavedPhoto } from "./db";

export type PhotoView = SavedPhoto & { url: string };

/** Loads saved prints with object URLs, and revokes them on the way out. */
export function usePhotos() {
  const [photos, setPhotos] = useState<PhotoView[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true, mine: PhotoView[] = [];
    allPhotos().then((list) => {
      if (!live) return;
      mine = list.map((p) => ({ ...p, url: URL.createObjectURL(p.blob) }));
      setPhotos(mine);
    }).catch(() => live && setError(true));
    return () => { live = false; mine.forEach((p) => URL.revokeObjectURL(p.url)); };
  }, []);
  const remove = useCallback(async (id: string) => { await deletePhoto(id); setPhotos((l) => l?.filter((p) => p.id !== id) ?? l); }, []);
  const rename = useCallback(async ({ url: _, ...p }: PhotoView, caption: string) => { await savePhoto({ ...p, caption }); setPhotos((l) => l?.map((q) => (q.id === p.id ? { ...q, caption } : q)) ?? l); }, []);
  return { photos, error, remove, rename };
}
