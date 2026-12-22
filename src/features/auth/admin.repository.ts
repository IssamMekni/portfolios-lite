import "server-only";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

const userBuckets = ["avatars", "project-images"] as const;
const storagePageSize = 1000;

function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Account deletion is not configured on this server.");
  }

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

async function removeUserFiles(
  client: ReturnType<typeof createAdminClient>,
  bucketName: (typeof userBuckets)[number],
  userId: string,
) {
  const bucket = client.storage.from(bucketName);
  const paths: string[] = [];

  async function collectFiles(folder: string) {
    let offset = 0;
    while (true) {
      const { data, error } = await bucket.list(folder, {
        limit: storagePageSize,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
      if (error) {
        throw error;
      }

      const entries = data ?? [];
      for (const entry of entries) {
        const path = `${folder}/${entry.name}`;
        if (entry.id === null) {
          await collectFiles(path);
        } else {
          paths.push(path);
        }
      }

      if (entries.length < storagePageSize) {
        break;
      }
      offset += storagePageSize;
    }
  }

  await collectFiles(userId);
  for (let index = 0; index < paths.length; index += storagePageSize) {
    const { error } = await bucket.remove(
      paths.slice(index, index + storagePageSize),
    );
    if (error) {
      throw error;
    }
  }
}

export async function deleteUserAndStorage(userId: string) {
  const client = createAdminClient();

  for (const bucket of userBuckets) {
    await removeUserFiles(client, bucket, userId);
  }

  const { error } = await client.auth.admin.deleteUser(userId);
  if (error) {
    throw error;
  }
}
