import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  engine: "classic",
  datasource: {
    // Migrations must bypass PgBouncer (transaction pooler), so the CLI uses the session/direct URL.
    url: env("DIRECT_URL"),
  },
});
