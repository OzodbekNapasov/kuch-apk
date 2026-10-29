// Vercel Function: GET/PUT /api/sync — ilova ma'lumotlarini private Vercel Blob'da saqlash (bulutli sinxronlash).
// Mantiq src/lib/syncServer.ts da (testlangan); bu fayl faqat uni Blob saqlagichiga ulaydi.
// Blob store "kuch-data" (fra1, private) loyihaga ulangan — OIDC / BLOB_READ_WRITE_TOKEN avtomatik.
import { BlobError, BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { handleSync, type SyncStorage } from "../src/lib/syncServer.js"; // ESM: kengaytma shart (TS .ts ga moslaydi)

const storage: SyncStorage = {
  async read(path) {
    // Siqilgan javobda ETag "kuchsiz" bo'lib qoladi — shartli yozish uchun kuchli ETag kerak
    const res = await get(path, { access: "private", useCache: false, headers: { "accept-encoding": "identity" } });
    if (!res || res.statusCode !== 200) return null;
    return { body: await new Response(res.stream).text(), etag: res.blob.etag };
  },
  async write(path, body, ifMatch) {
    try {
      const res = await put(path, body, {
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

const handler = {
  fetch(request: Request) {
    return handleSync(request, storage);
  },
};

export default handler;
