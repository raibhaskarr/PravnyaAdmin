import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const qaDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = path.resolve(qaDir, "..");
const e2eDir = path.join(repoDir, "e2e");

function run(command, args, cwd = e2eDir) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit", env: process.env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const suite = process.argv[2] ?? "full";

switch (suite) {
  case "full":
    run("npm", ["test"]);
    break;
  case "admin":
    run("npm", ["run", "test:admin"]);
    break;
  case "parent":
    run("npm", ["run", "test:parent"]);
    break;
  case "parent-desktop":
    run("npx", ["playwright", "test", "--project=parent-desktop", "tests/parent"]);
    break;
  case "cross-role":
    run("npx", ["playwright", "test", "--project=cross-role-desktop", "tests/cross-role"]);
    break;
  case "release-smoke":
    run("node", ["scripts/release-smoke.mjs"], qaDir);
    break;
  case "smoke":
    // Each Playwright invocation resets the isolated E2E database through globalSetup.
    run("npx", ["playwright", "test", "--project=admin-desktop", "tests/admin/superadmin.spec.ts"]);
    run("npx", ["playwright", "test", "--project=parent-mobile", "tests/parent/auth.spec.ts"]);
    run("npx", ["playwright", "test", "--project=cross-role-desktop", "tests/cross-role"]);
    break;
  case "check":
    run("npx", ["tsc", "--noEmit", "-p", "tsconfig.json"]);
    break;
  default:
    console.error(`Unknown QA suite: ${suite}`);
    console.error("Use full, smoke, admin, parent, parent-desktop, cross-role, release-smoke, or check.");
    process.exit(2);
}
