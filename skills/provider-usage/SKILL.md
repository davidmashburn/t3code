---
name: provider-usage
description: Check or monitor AI provider usage, subscription quota remaining, reset times, and today's token consumption across providers in T3 Code. Use for usage snapshots, quota threshold checks, and allowance monitoring.
---

# Provider usage

The paired usage controls below require the fork’s [integration branch](https://github.com/davidmashburn/t3code/tree/david/upstream-plus-features) or a build exposing the same RPCs. Check the running build before using them.

For “check my provider usage,” take one snapshot. Give the measurement time and timezone, provider and account coverage, percent remaining by window, and reset times. Include today's recorded tokens separately. Subscription percentages have different denominators. Each cache has its own timestamp.

Prefer a paired T3 client when available. **Usage → Limits** covers connected environments, configured accounts and hubs. **Usage** covers historical token use. A client with authenticated RPC access can use `server.refreshProviders` and `server.getUsageSummary` (sinceDay, untilDay and IANA timeZone). The composer command `/usage-limits` shows only the current model's snapshot to the human.

For a shell snapshot on a T3 host, run the bundled helper by its installed path:

```sh
node /path/to/provider-usage/scripts/snapshot.mjs
```

Use Node 22+. For the Claude probe, set `T3_CHECKOUT` to the absolute path of a trusted T3 checkout with its SDK installed. Otherwise that probe is unavailable. `T3CODE_HOME` selects the T3 home (default ~/.t3). The helper checks the active CLI profiles for Codex and Claude and the default Cursor instance. Its cache fallback covers T3 transcript cache v14 and Cursor account cache v1. Use the paired client for additional instances, providers, other environments, fresh history, or model-filtered totals. Report missing readings as unknown. A failed probe does not imply exhaustion. Show only the summary, never authentication material.

For an explicit monitoring request, follow the requested cadence, threshold, window, destination and end condition. Use the host's scheduling facility for checks that must survive the turn. Persist only the monitored account/window, sample time, threshold state and reset time when needed to detect crossings. Alert once per crossing, re-arm after recovery, and treat an unavailable or stale reading as unknown. If recurring execution is unavailable, distinguish a one-time reading from an active monitor.
