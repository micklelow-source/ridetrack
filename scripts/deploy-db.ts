// Applies migrations and seeds the park dataset at deploy time.
//
// The park/ride data is app content, not user data: it lives in
// prisma/seed-data.ts and the seed is idempotent (it upserts, and prunes
// anything removed from the file). Running it on deploy keeps the deployed
// database in step with the repo without anyone running a command by hand.
//
// Guarded, because a build also runs for preview deployments and for local
// `npm run build`, and neither should write to the production database.
import { execFileSync } from "child_process";

const onVercelProduction = process.env.VERCEL_ENV === "production";
const forced = process.env.SEED_ON_BUILD === "true";

if (!onVercelProduction && !forced) {
  console.log(
    `[deploy-db] skipped (VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"}). ` +
      `Set SEED_ON_BUILD=true to force.`
  );
  process.exit(0);
}

if (!process.env.DATABASE_URL || !process.env.DIRECT_URL) {
  // Failing here is deliberate: shipping a build that cannot reach its
  // database just moves the error to the first visitor.
  console.error("[deploy-db] DATABASE_URL and DIRECT_URL must both be set.");
  process.exit(1);
}

const run = (cmd: string, args: string[]) => {
  console.log(`[deploy-db] ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { stdio: "inherit" });
};

run("npx", ["prisma", "migrate", "deploy"]);
run("npx", ["tsx", "prisma/seed.ts"]);
console.log("[deploy-db] database is up to date");
