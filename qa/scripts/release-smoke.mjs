const adminUrl = (process.env.RELEASE_ADMIN_URL ?? "https://admin.pravnya.com").replace(/\/$/, "");
const parentUrl = (process.env.RELEASE_PARENT_URL ?? "https://app.pravnya.com").replace(/\/$/, "");
const apiOrigin = (process.env.RELEASE_API_URL ?? adminUrl).replace(/\/$/, "");
const timeoutMs = Number(process.env.RELEASE_SMOKE_TIMEOUT_MS ?? 15_000);

async function get(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { redirect: "follow", signal: controller.signal });
    return { url, status: response.status, body: await response.text() };
  } finally {
    clearTimeout(timeout);
  }
}

const checks = [
  { name: "API health", url: `${apiOrigin}/health`, test: (result) => result.status >= 200 && result.status < 300 },
  { name: "Admin login shell", url: `${adminUrl}/login`, test: (result) => result.status >= 200 && result.status < 300 && result.body.includes('id="root"') },
  { name: "Parent welcome shell", url: parentUrl, test: (result) => result.status >= 200 && result.status < 300 && result.body.includes('id="root"') }
];

let failed = false;
for (const check of checks) {
  try {
    const result = await get(check.url);
    if (!check.test(result)) {
      failed = true;
      console.error(`FAIL ${check.name}: HTTP ${result.status} (${result.url})`);
    } else {
      console.log(`PASS ${check.name}: HTTP ${result.status} (${result.url})`);
    }
  } catch (error) {
    failed = true;
    console.error(`FAIL ${check.name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failed) process.exit(1);
