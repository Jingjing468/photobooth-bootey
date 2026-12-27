/** Saved prints live in IndexedDB on this device and nowhere else. */
export type SavedPhoto = { id: string; blob: Blob; w: number; h: number; layout: string; caption: string; createdAt: number };

const STORE = "prints";
let opening: Promise<IDBDatabase> | undefined;

function open() {
  opening ??= new Promise<IDBDatabase>((ok, no) => {
    if (typeof indexedDB === "undefined") return no(new Error("No IndexedDB"));
    // keeps its first name on purpose: renaming it would hide everyone's saved prints
    const r = indexedDB.open("christmas-snap-room", 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); opening = undefined; }; ok(r.result); };
    r.onerror = () => no(r.error);
  }).catch((e) => { opening = undefined; throw e; });
  return opening;
}
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((ok, no) => {
    const tx = db.transaction(STORE, mode), r = fn(tx.objectStore(STORE));
    tx.oncomplete = () => ok(r.result);
    tx.onerror = tx.onabort = () => no(tx.error ?? r.error);
  });
}
export const savePhoto = (p: SavedPhoto) => run("readwrite", (s) => s.put(p));
export const deletePhoto = (id: string) => run("readwrite", (s) => s.delete(id));
export const allPhotos = async () => (await run<SavedPhoto[]>("readonly", (s) => s.getAll())).sort((a, b) => b.createdAt - a.createdAt);
