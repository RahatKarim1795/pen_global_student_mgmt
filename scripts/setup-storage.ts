import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE_BYTES } from "../src/lib/submissions";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
const bucket = process.env.SUPABASE_STORAGE_BUCKET ?? "submissions";

if (!url || !key) {
  console.error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env");
  process.exit(1);
}

const storage = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
}).storage;

const options = {
  public: false,
  fileSizeLimit: MAX_FILE_SIZE_BYTES,
  allowedMimeTypes: Object.keys(ALLOWED_FILE_TYPES),
};

async function main() {
  const { data: existing } = await storage.getBucket(bucket);

  const { error } = existing
    ? await storage.updateBucket(bucket, options)
    : await storage.createBucket(bucket, options);

  if (error) throw error;
  console.log(`Bucket "${bucket}" ${existing ? "updated" : "created"} (private, 10 MB, PDF/DOCX).`);
}

main().catch((error) => {
  console.error("Storage setup failed:", error.message ?? error);
  process.exit(1);
});
