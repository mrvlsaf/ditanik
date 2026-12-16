import { getFileStorage } from "@/modules/files/infrastructure/get-file-storage";

/**
 * Removes stored files after their database rows are gone. A failure is logged and
 * skipped: the delete the person asked for has already happened, and a leftover file
 * is private and unreferenced.
 */
export async function deleteStoredFiles(
  fileKeys: ReadonlyArray<string | null | undefined>,
): Promise<void> {
  const keys = [...new Set(fileKeys.filter((key): key is string => Boolean(key)))];
  const storage = getFileStorage();
  const results = await Promise.allSettled(keys.map((key) => storage.delete(key)));
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error(`Could not delete stored file "${keys[index]}".`, result.reason);
    }
  });
}
