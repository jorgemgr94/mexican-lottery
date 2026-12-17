import type { Page } from "@playwright/test";

export function committedLanguage(page: Page) {
  return page.evaluate(() => new Promise<string | undefined>((resolve, reject) => {
    const request = indexedDB.open("loteria", 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction("preferences", "readonly");
      const read = transaction.objectStore("preferences").get("interface");
      transaction.oncomplete = () => { database.close(); resolve(read.result?.language); };
      transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  }));
}
