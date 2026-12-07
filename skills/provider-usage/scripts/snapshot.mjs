import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

const state = path.join(process.env.T3CODE_HOME || path.join(homedir(), ".t3"), "userdata");
const now = new Date();
const read = async (file) => JSON.parse(await readFile(file, "utf8"));
const iso = (seconds) => (seconds == null ? null : new Date(seconds * 1000).toISOString());
const window = (label, usedPercent, resetsAt) => ({ label, usedPercent, resetsAt });

async function codex() {
  const child = spawn("codex", ["app-server"], { stdio: ["pipe", "pipe", "ignore"] });
  const lines = createInterface({ input: child.stdout });
  const timer = setTimeout(() => child.kill(), 15000);
  child.stdin.on("error", () => {});
  const send = (data) => child.stdin.write(JSON.stringify(data) + "\n");
  try {
    return await new Promise((resolve, reject) => {
      child.on("error", reject);
      child.on("close", () => reject(new Error("no snapshot")));
      lines.on("line", (line) => {
        try {
          const msg = JSON.parse(line);
          if (msg.error && [1, 2].includes(msg.id)) return reject(new Error("RPC failed"));
          if (msg.id === 1) {
            send({ method: "initialized" });
            send({ method: "account/rateLimits/read", id: 2, params: null });
          } else if (msg.id === 2) {
            const { rateLimitsByLimitId, rateLimits } = msg.result;
            const groups = Object.values(rateLimitsByLimitId ?? {});
            if (!groups.length && rateLimits) groups.push(rateLimits);
            resolve(
              groups.flatMap((g) => {
                const prefix = g.limitName || g.limitId || "Codex";
                const result = [g.primary, g.secondary]
                  .filter(Boolean)
                  .map((w) =>
                    window(
                      prefix + " " + w.windowDurationMins + " minutes",
                      w.usedPercent,
                      iso(w.resetsAt),
                    ),
                  );
                if (g.individualLimit)
                  result.push(
                    window(
                      prefix + " monthly credits",
                      100 - g.individualLimit.remainingPercent,
                      iso(g.individualLimit.resetsAt),
                    ),
                  );
                return result;
              }),
            );
          }
        } catch (err) {
          reject(err);
        }
      });
      send({
        method: "initialize",
        id: 1,
        params: { clientInfo: { name: "provider_usage", version: "1" } },
      });
    });
  } finally {
    clearTimeout(timer);
    lines.close();
    child.kill();
  }
}

async function claude() {
  const checkout = process.env.T3_CHECKOUT;
  if (!checkout || !path.isAbsolute(checkout)) throw new Error("Trusted T3 checkout required");
  const require = createRequire(path.join(checkout, "apps/server/package.json"));
  const sdk = require.resolve("@anthropic-ai/claude-agent-sdk");
  const { query } = await import(pathToFileURL(sdk));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 18000);
  let finish;
  const end = new Promise((resolve) => {
    finish = resolve;
  });
  let q;
  try {
    q = query({
      prompt: (async function* () {
        await end;
      })(),
      options: {
        cwd: homedir(),
        pathToClaudeCodeExecutable: process.env.CLAUDE_BINARY || "claude",
        abortController: controller,
        persistSession: false,
        strictMcpConfig: true,
        mcpServers: {},
        tools: [],
      },
    });
    await q.initializationResult();
    const { rate_limits: rates } =
      await q.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true });
    return Object.entries(rates)
      .filter(([, v]) => Number.isFinite(v?.utilization))
      .map(([label, v]) =>
        window(label, v.utilization_precise ?? v.utilization, v.resets_at ?? null),
      );
  } finally {
    clearTimeout(timer);
    finish();
    q?.close();
  }
}

async function cursor() {
  const endpoint = "https://api2.cursor.sh";
  const post = async (route, token) => {
    const res = await fetch(endpoint + route, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        "connect-protocol-version": "1",
        "x-cursor-client-type": "cli",
      },
      body: "{}",
    });
    if (!res.ok) throw new Error("request failed");
    return res.json();
  };
  const settings = await read(path.join(state, "settings.json"));
  const instance = settings.providerInstances?.cursor;
  if (
    !instance ||
    instance.enabled === false ||
    instance.driver !== "cursor" ||
    (instance.config?.apiEndpoint && instance.config.apiEndpoint !== endpoint)
  )
    return [];
  const binding = createHash("sha256").update("6:cursorcursor").digest("hex");
  const { apiKey } = await read(path.join(state, "secrets", "provider-auth-" + binding + ".bin"));
  const { accessToken } = await post("/auth/exchange_user_api_key", apiKey);
  const data = await post("/aiserver.v1.DashboardService/GetCurrentPeriodUsage", accessToken);
  return ["totalPercentUsed", "autoPercentUsed", "apiPercentUsed"]
    .filter((k) => Number.isFinite(data.planUsage?.[k]))
    .map((k) => window(k, data.planUsage[k], iso(Number(data.billingCycleEnd) / 1000 || null)));
}

async function history(filename, cursorCache) {
  const file = path.join(state, filename);
  const cache = await read(file);
  if (cache.version !== (cursorCache ? 1 : 14)) throw new Error("unsupported format");
  const records = new Map();
  const totals = {};
  const add = (provider, r) => {
    const key = r[8] ?? Symbol();
    const prior = records.get(key);
    const counts = r.slice(3, 7);
    if (prior) prior.counts = prior.counts.map((n, i) => Math.max(n, counts[i]));
    else records.set(key, { provider, timestamp: r[0], counts });
  };
  if (cursorCache) {
    for (const account of Object.values(cache.accounts))
      for (const r of account.records) add("cursor", r);
  } else {
    for (const f of Object.values(cache.files))
      for (const rows of [f.r, f.t]) for (const r of rows) add(f.p, r);
  }
  for (const { provider, timestamp, counts } of records.values()) {
    if (new Date(timestamp).toDateString() === now.toDateString()) {
      totals[provider] = (totals[provider] ?? 0) + counts.reduce((a, b) => a + b, 0);
    }
  }
  const fetched = cursorCache ? Object.values(cache.accounts).map((a) => a.fetchedAtMs) : [];
  return {
    fileUpdatedAt: (await stat(file)).mtime.toISOString(),
    tokens: totals,
    ...(fetched.length
      ? { oldestAccountFetchAt: new Date(Math.min(...fetched)).toISOString() }
      : {}),
  };
}

const probes = {
  codexCli: codex,
  claudeCli: claude,
  cursorDefaultInstance: cursor,
  transcriptCache: () => history("usage-scan-cache-v14.json", false),
  cursorCache: () => history("usage-cursor-account-cache-v1.json", true),
};
const results = await Promise.all(
  Object.entries(probes).map(async ([key, probe]) => {
    try {
      const value = await probe();
      return [
        key,
        Array.isArray(value) && !value.length ? { status: "no reported windows" } : value,
      ];
    } catch {
      return [key, { status: "unavailable" }];
    }
  }),
);
console.log(
  JSON.stringify(
    {
      sampledAt: now.toISOString(),
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      ...Object.fromEntries(results),
    },
    null,
    2,
  ),
);
