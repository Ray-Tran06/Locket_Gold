import { spawnSync } from "node:child_process";
import process from "node:process";

const npmCli = process.env.npm_execpath;
if (!npmCli) {
  console.error("Unable to locate the npm CLI for the build workflow.");
  process.exit(1);
}

function redactSecrets(output) {
  const databaseUrl = process.env.DATABASE_URL;
  const withExactUrlRedacted = databaseUrl
    ? output.replaceAll(databaseUrl, "[REDACTED DATABASE_URL]")
    : output;
  return withExactUrlRedacted.replace(
    /postgres(?:ql)?:\/\/[^\s"'<>]+/gi,
    "[REDACTED DATABASE_URL]"
  );
}

function runCommand(args, label, options = {}) {
  const result = spawnSync(process.execPath, args, {
    cwd: process.cwd(),
    encoding: "utf8",
    env: process.env,
    maxBuffer: 20 * 1024 * 1024,
  });

  const stdout = result.stdout ? redactSecrets(result.stdout) : "";
  const stderr = result.stderr ? redactSecrets(result.stderr) : "";

  if (options.captureOnly) {
    return { ...result, stdout, stderr };
  }

  if (stdout) process.stdout.write(stdout);
  if (stderr) process.stderr.write(stderr);

  if (result.error) {
    console.error(`Failed to run ${label}: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
  return { ...result, stdout, stderr };
}

function runNpmScript(scriptName, options = {}) {
  return runCommand([npmCli, "run", scriptName], `npm script "${scriptName}"`, options);
}

function runProductionMigration() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is required for the production database migration.");
    process.exit(1);
  }

  const deployResult = runNpmScript("db:deploy", { captureOnly: true });
  const combinedOutput = `${deployResult.stdout}\n${deployResult.stderr}`;
  if (!deployResult.error && deployResult.status === 0) {
    if (deployResult.stdout) process.stdout.write(deployResult.stdout);
    if (deployResult.stderr) process.stderr.write(deployResult.stderr);
    return;
  }

  // If tables were previously created without Prisma's _prisma_migrations table (P3005),
  // fall back to the idempotent CREATE TABLE IF NOT EXISTS schema script.
  if (combinedOutput.includes("P3005")) {
    console.log("Applying idempotent payment schema migration for existing database.");
    runCommand(
      [
        npmCli,
        "exec",
        "--",
        "prisma",
        "db",
        "execute",
        "--file",
        "prisma/migrations/20261217170000_ensure_payment_schema/migration.sql",
        "--schema",
        "prisma/schema.prisma",
      ],
      "idempotent schema execution"
    );
    return;
  }

  if (deployResult.stdout) process.stdout.write(deployResult.stdout);
  if (deployResult.stderr) process.stderr.write(deployResult.stderr);
  if (deployResult.error) {
    console.error(`Failed to run npm script "db:deploy": ${deployResult.error.message}`);
    process.exit(1);
  }
  process.exit(deployResult.status ?? 1);
}

if (process.env.VERCEL_ENV === "production") {
  runProductionMigration();
} else {
  console.log("Skipping database migrations because VERCEL_ENV is not production.");
}

runNpmScript("db:generate");
runNpmScript("build:next");
