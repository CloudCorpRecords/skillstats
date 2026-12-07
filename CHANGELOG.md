# Changelog

## 0.1.0 (2026-12-06)

- First release: a forwarding client for the hosted com.eoidata/skillselect-data MCP server (v1.0.0). All captured tools are answered locally for tools/list, and every tools/call is forwarded upstream over a streamable-HTTP JSON-RPC session (initialize, notifications/initialized, tools/call, honouring the Mcp-Session-Id header when the upstream issues one).
- Tools: `get_data_catalog`, `get_eoi_snapshot`, `get_eoi_history`, `get_score_distribution`, `rank_occupations`, `get_related_occupations`, `get_pathway_overview`, `compare_occupations`, `compare_pathways`, `get_score_position`, `get_candidate_profile`, `get_invitation_rounds`, `get_occupation_invitation_cutoffs`, `get_state_nomination_progress`, `get_processing_times`, `get_grant_profile`, `search_occupations`, `get_available_scope`, `get_latest_overview` — the full captured surface, 19 of 19 tools.
- Upstream results pass through verbatim, including the isError flag; upstream failures surface as `skillstats error:` text results.
- One bin serves the CLI (one subcommand per tool, plus `--version`) and the stdio MCP server (`mcp` subcommand). The registry record declares no headers on the remote, so no auth header is ever sent.
