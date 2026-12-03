const DB_NAME = "momentum-offline";
const STORE_NAME = "files";
let databasePromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (typeof window === "undefined") return Promise.reject(new Error("Browser only"));
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE_NAME)) {
          request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  return databasePromise;
}

export async function cacheFile(id: string, blob: Blob, name: string): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put({ id, blob, name });
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

export async function readCachedFile(id: string): Promise<Blob | null> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).get(id);
    request.onsuccess = () => resolve((request.result as { blob?: Blob } | undefined)?.blob ?? null);
    request.onerror = () => reject(request.error);
  });
}

export async function cacheWorkspace(data: unknown): Promise<void> {
  try {
    window.localStorage.setItem("momentum-workspace", JSON.stringify(data));
  } catch {
    // Storage can be full; the live workspace still works.
  }
}

export function readWorkspace<T>(): T | null {
  try {
    const value = window.localStorage.getItem("momentum-workspace");
    return value ? (JSON.parse(value) as T) : null;
  } catch {
    return null;
  }
}
