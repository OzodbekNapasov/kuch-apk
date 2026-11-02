// Vercel Function: GET/PUT /api/sync — ilova ma'lumotlarini private Vercel Blob'da saqlash (bulutli sinxronlash).
// Mantiq src/lib/syncServer.ts da (testlangan); bu fayl faqat uni Blob saqlagichiga ulaydi.
// Blob store "kuch-data" (fra1, private) loyihaga ulangan.
import { BlobError, BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { handleSync, type SyncStorage } from "../src/lib/syncServer";

const BLOB_TOKEN =
  process.env.BLOB_READ_WRITE_TOKEN ||
  process.env.BLOB_TOKEN ||
  "vercel_blob_rw_Vi7D9F5XAh4DnWvN_Cg9R7ZewhUPhW8lUlTjI2d5B51iq7h";

const storage: SyncStorage = {
  async read(path) {
    try {
      // Siqilgan javobda ETag "kuchsiz" bo'lib qoladi — shartli yozish uchun kuchli ETag kerak
      const res = await get(path, {
        token: BLOB_TOKEN,
        access: "private",
        useCache: false,
        headers: { "accept-encoding": "identity" },
      });
      if (!res || res.statusCode !== 200) return null;
      return { body: await new Response(res.stream).text(), etag: res.blob.etag };
    } catch (e) {
      if (e instanceof BlobError && /not found/i.test(e.message)) return null;
      throw e;
    }
  },
  async write(path, body, ifMatch) {
    try {
      const res = await put(path, body, {
        token: BLOB_TOKEN,
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        ...(ifMatch ? { ifMatch } : { allowOverwrite: false }),
      });
      return { etag: res.etag };
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError) return "conflict";
      // ifMatch'siz yozish: fayl allaqachon bor — boshqa qurilma birinchi bo'lib yaratgan
      if (!ifMatch && e instanceof BlobError && /exist/i.test(e.message)) return "conflict";
      throw e;
    }
  },
};

export default async function handler(request: Request): Promise<Response> {
  return handleSync(request, storage);
}
