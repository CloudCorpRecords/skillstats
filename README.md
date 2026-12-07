# skillstats

SkillSelect EOI statistics: snapshots, history, score distributions, invitation rounds, cutoffs. skillstats is a local forwarding client for the hosted MCP service at eoidata.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`get_data_catalog`** — Describe the datasets and boundaries available from eoidata.com without returning detailed data.
- **`get_eoi_snapshot`** — Return bounded aggregate submitted, invited and lodged counts plus score ranges.
- **`get_eoi_history`** — Return up to 24 months of aggregate submitted, invited and lodged history for optional visa, state or occupation filters.
- **`get_score_distribution`** — Return aggregate counts by SkillSelect score for one status and a bounded published scope. Required: `status`.
- **`rank_occupations`** — Return only the top 20 occupations by submitted EOI count for a published month and optional visa/state filters.
- **`get_related_occupations`** — Return at most six occupations related by ANZSCO unit or minor group, with aggregate submitted counts. Required: `occupation`.
- **`get_pathway_overview`** — Compare the published visa and state pathways for one occupation in one month using aggregate counts and score summaries. Required: `occupation`.
- **`compare_occupations`** — Compare aggregate EOI snapshot counts for two to five occupations in the same scope. Required: `occupations`.
- **`compare_pathways`** — Compare two to five visa/state pathways for one occupation using aggregate snapshot counts. Required: `occupation`, `pathways`.
- **`get_score_position`** — Return the aggregate number of submitted EOIs at or above a score in one pathway. Required: `score`, `visa`.
- **`get_candidate_profile`** — Return one aggregate profile dimension for submitted or invited EOIs in one occupation pathway. Required: `population`, `dimension`, `occupation`, `visa`, `state`.
- **`get_invitation_rounds`** — Return up to 12 published invitation rounds and aggregate visa outcomes.
- **`get_occupation_invitation_cutoffs`** — Search published occupation invitation cutoff observations. Required: `query`.
- **`get_state_nomination_progress`** — Return the latest published aggregate state nomination progress, optionally filtered by state or visa subclass.
- **`get_processing_times`** — Return existing eoidata aggregate invite-to-lodge and lodge-to-close duration statistics.
- **`get_grant_profile`** — Return the existing aggregate closed-EOI lodged-month and score profile for one exact pathway. Required: `month`, `visa`, `state`, `occupation`.
- **`search_occupations`** — Find up to 10 occupations by ANZSCO code or occupation name. Required: `query`.
- **`get_available_scope`** — List the currently available EOI months, visas, states and statuses so another query can stay within published scope.
- **`get_latest_overview`** — Return the latest EOI snapshot month, official invitation round date, processing data publication and coverage counts.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/skillstats mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "skillstats": {
      "command": "npx",
      "args": ["-y", "@reneturcios/skillstats", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/skillstats
docker run --rm ghcr.io/cloudcorprecords/skillstats get_data_catalog '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
skillstats get_data_catalog '{}'
skillstats get_eoi_snapshot '{}'
skillstats --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `SKILLSTATS_MCP_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://eoidata.com/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so skillstats sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `skillstats error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The full captured surface is 19 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
