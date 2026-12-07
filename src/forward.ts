/**
 * skillstats core: a forwarding client for the hosted
 * MCP server at https://eoidata.com/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://eoidata.com/mcp
 * and may be replaced with the SKILLSTATS_MCP_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `skillstats error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://eoidata.com/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/eoidata-tools.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "description": "Describe the datasets and boundaries available from eoidata.com without returning detailed data.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "get_data_catalog",
    "title": "Get eoidata data catalog"
  },
  {
    "description": "Return bounded aggregate submitted, invited and lodged counts plus score ranges. Free accounts can query any single occupation for the latest exact pathway; VIP unlocks historical and broader scope.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "visa": {
          "type": "string",
          "minLength": 3,
          "maxLength": 12,
          "description": "The visa argument for get_eoi_snapshot. Type: string."
        },
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for get_eoi_snapshot. Type: string."
        },
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for get_eoi_snapshot. Type: string."
        },
        "month": {
          "type": "string",
          "pattern": "^(0[1-9]|1[0-2])\\/\\d{4}$",
          "description": "The month argument for get_eoi_snapshot. Type: string."
        }
      }
    },
    "name": "get_eoi_snapshot",
    "title": "Get an EOI snapshot"
  },
  {
    "description": "Return up to 24 months of aggregate submitted, invited and lodged history for optional visa, state or occupation filters. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "visa": {
          "type": "string",
          "minLength": 3,
          "maxLength": 12,
          "description": "The visa argument for get_eoi_history. Type: string."
        },
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for get_eoi_history. Type: string."
        },
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for get_eoi_history. Type: string."
        },
        "months": {
          "type": "integer",
          "minimum": 1,
          "maximum": 24,
          "description": "The months argument for get_eoi_history. Type: integer."
        }
      }
    },
    "name": "get_eoi_history",
    "title": "Get EOI history"
  },
  {
    "description": "Return aggregate counts by SkillSelect score for one status and a bounded published scope. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "visa": {
          "type": "string",
          "minLength": 3,
          "maxLength": 12,
          "description": "The visa argument for get_score_distribution. Type: string."
        },
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for get_score_distribution. Type: string."
        },
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for get_score_distribution. Type: string."
        },
        "month": {
          "type": "string",
          "pattern": "^(0[1-9]|1[0-2])\\/\\d{4}$",
          "description": "The month argument for get_score_distribution. Type: string."
        },
        "status": {
          "type": "string",
          "enum": [
            "SUBMITTED",
            "INVITED",
            "LODGED"
          ],
          "description": "The status argument for get_score_distribution. Type: string. One of: SUBMITTED, INVITED, LODGED."
        }
      },
      "required": [
        "status"
      ]
    },
    "name": "get_score_distribution",
    "title": "Get an EOI score distribution"
  },
  {
    "description": "Return only the top 20 occupations by submitted EOI count for a published month and optional visa/state filters. No pagination or bulk export. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "visa": {
          "type": "string",
          "minLength": 3,
          "maxLength": 12,
          "description": "The visa argument for rank_occupations. Type: string."
        },
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for rank_occupations. Type: string."
        },
        "month": {
          "type": "string",
          "pattern": "^(0[1-9]|1[0-2])\\/\\d{4}$",
          "description": "The month argument for rank_occupations. Type: string."
        }
      }
    },
    "name": "rank_occupations",
    "title": "Rank occupations in an EOI snapshot"
  },
  {
    "description": "Return at most six occupations related by ANZSCO unit or minor group, with aggregate submitted counts. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for get_related_occupations. Type: string."
        }
      },
      "required": [
        "occupation"
      ]
    },
    "name": "get_related_occupations",
    "title": "Get related occupations"
  },
  {
    "description": "Compare the published visa and state pathways for one occupation in one month using aggregate counts and score summaries. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for get_pathway_overview. Type: string."
        },
        "month": {
          "type": "string",
          "pattern": "^(0[1-9]|1[0-2])\\/\\d{4}$",
          "description": "The month argument for get_pathway_overview. Type: string."
        }
      },
      "required": [
        "occupation"
      ]
    },
    "name": "get_pathway_overview",
    "title": "Get occupation pathway overview"
  },
  {
    "description": "Compare aggregate EOI snapshot counts for two to five occupations in the same scope. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "occupations": {
          "minItems": 2,
          "maxItems": 5,
          "type": "array",
          "items": {
            "type": "string",
            "pattern": "^\\d{6}$"
          },
          "description": "The occupations argument for compare_occupations. Type: array."
        },
        "visa": {
          "type": "string",
          "minLength": 3,
          "maxLength": 12,
          "description": "The visa argument for compare_occupations. Type: string."
        },
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for compare_occupations. Type: string."
        },
        "month": {
          "type": "string",
          "pattern": "^(0[1-9]|1[0-2])\\/\\d{4}$",
          "description": "The month argument for compare_occupations. Type: string."
        }
      },
      "required": [
        "occupations"
      ]
    },
    "name": "compare_occupations",
    "title": "Compare occupations"
  },
  {
    "description": "Compare two to five visa/state pathways for one occupation using aggregate snapshot counts. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for compare_pathways. Type: string."
        },
        "month": {
          "type": "string",
          "pattern": "^(0[1-9]|1[0-2])\\/\\d{4}$",
          "description": "The month argument for compare_pathways. Type: string."
        },
        "pathways": {
          "minItems": 2,
          "maxItems": 5,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "visa": {
                "type": "string",
                "minLength": 3,
                "maxLength": 12
              },
              "state": {
                "type": "string",
                "minLength": 2,
                "maxLength": 5
              }
            },
            "required": [
              "visa"
            ]
          },
          "description": "The pathways argument for compare_pathways. Type: array."
        }
      },
      "required": [
        "occupation",
        "pathways"
      ]
    },
    "name": "compare_pathways",
    "title": "Compare visa and state pathways"
  },
  {
    "description": "Return the aggregate number of submitted EOIs at or above a score in one pathway. Free accounts can query any single occupation in the latest exact pathway.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "score": {
          "type": "integer",
          "minimum": 0,
          "maximum": 150,
          "description": "The score argument for get_score_position. Type: integer."
        },
        "visa": {
          "type": "string",
          "minLength": 3,
          "maxLength": 12,
          "description": "The visa argument for get_score_position. Type: string."
        },
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for get_score_position. Type: string."
        },
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for get_score_position. Type: string."
        }
      },
      "required": [
        "score",
        "visa"
      ]
    },
    "name": "get_score_position",
    "title": "Get score position in the EOI pool"
  },
  {
    "description": "Return one aggregate profile dimension for submitted or invited EOIs in one occupation pathway. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "population": {
          "type": "string",
          "enum": [
            "submitted",
            "invited"
          ],
          "description": "The population argument for get_candidate_profile. Type: string. One of: submitted, invited."
        },
        "dimension": {
          "type": "string",
          "enum": [
            "english",
            "partner",
            "prof_year",
            "naati",
            "aus_study",
            "regional_study",
            "specialist_edu",
            "pool_age"
          ],
          "description": "The dimension argument for get_candidate_profile. Type: string. One of: english, partner, prof_year, naati, aus_study, regional_study, specialist_edu, pool_age."
        },
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for get_candidate_profile. Type: string."
        },
        "visa": {
          "type": "string",
          "minLength": 3,
          "maxLength": 12,
          "description": "The visa argument for get_candidate_profile. Type: string."
        },
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for get_candidate_profile. Type: string."
        },
        "month": {
          "type": "string",
          "pattern": "^(0[1-9]|1[0-2])\\/\\d{4}$",
          "description": "The month argument for get_candidate_profile. Type: string."
        }
      },
      "required": [
        "population",
        "dimension",
        "occupation",
        "visa",
        "state"
      ]
    },
    "name": "get_candidate_profile",
    "title": "Get an aggregate EOI candidate profile"
  },
  {
    "description": "Return up to 12 published invitation rounds and aggregate visa outcomes. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "limit": {
          "default": 5,
          "type": "integer",
          "minimum": 1,
          "maximum": 12,
          "description": "The limit argument for get_invitation_rounds. Type: integer. Default: 5."
        }
      }
    },
    "name": "get_invitation_rounds",
    "title": "Get invitation rounds"
  },
  {
    "description": "Search published occupation invitation cutoff observations. Free accounts get the latest matching observation for any one occupation; VIP gets up to 50 results.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "query": {
          "type": "string",
          "minLength": 2,
          "maxLength": 120,
          "description": "The query argument for get_occupation_invitation_cutoffs. Type: string."
        }
      },
      "required": [
        "query"
      ]
    },
    "name": "get_occupation_invitation_cutoffs",
    "title": "Get occupation invitation cutoffs"
  },
  {
    "description": "Return the latest published aggregate state nomination progress, optionally filtered by state or visa subclass. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for get_state_nomination_progress. Type: string."
        },
        "visaSubclass": {
          "type": "string",
          "minLength": 3,
          "maxLength": 3,
          "description": "The visaSubclass argument for get_state_nomination_progress. Type: string."
        }
      }
    },
    "name": "get_state_nomination_progress",
    "title": "Get state nomination progress"
  },
  {
    "description": "Return existing eoidata aggregate invite-to-lodge and lodge-to-close duration statistics. Free accounts get the latest summary for any one occupation and exact pathway; VIP unlocks the full breakdown.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "month": {
          "type": "string",
          "pattern": "^\\d{4}-(0[1-9]|1[0-2])$",
          "description": "The month argument for get_processing_times. Type: string."
        },
        "visa": {
          "type": "string",
          "minLength": 3,
          "maxLength": 12,
          "description": "The visa argument for get_processing_times. Type: string."
        },
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for get_processing_times. Type: string."
        },
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for get_processing_times. Type: string."
        }
      }
    },
    "name": "get_processing_times",
    "title": "Get observed EOI processing times"
  },
  {
    "description": "Return the existing aggregate closed-EOI lodged-month and score profile for one exact pathway. VIP required.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "month": {
          "type": "string",
          "pattern": "^(0[1-9]|1[0-2])\\/\\d{4}$",
          "description": "The month argument for get_grant_profile. Type: string."
        },
        "visa": {
          "type": "string",
          "minLength": 3,
          "maxLength": 12,
          "description": "The visa argument for get_grant_profile. Type: string."
        },
        "state": {
          "type": "string",
          "minLength": 2,
          "maxLength": 5,
          "description": "The state argument for get_grant_profile. Type: string."
        },
        "occupation": {
          "type": "string",
          "pattern": "^\\d{6}$",
          "description": "The occupation argument for get_grant_profile. Type: string."
        }
      },
      "required": [
        "month",
        "visa",
        "state",
        "occupation"
      ]
    },
    "name": "get_grant_profile",
    "title": "Get an aggregate grant profile"
  },
  {
    "description": "Find up to 10 occupations by ANZSCO code or occupation name. A non-empty query is required; this tool cannot enumerate the full catalog.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {
        "query": {
          "type": "string",
          "minLength": 2,
          "maxLength": 120,
          "description": "The query argument for search_occupations. Type: string."
        }
      },
      "required": [
        "query"
      ]
    },
    "name": "search_occupations",
    "title": "Search ANZSCO occupations"
  },
  {
    "description": "List the currently available EOI months, visas, states and statuses so another query can stay within published scope.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "get_available_scope",
    "title": "Get available eoidata scope"
  },
  {
    "description": "Return the latest EOI snapshot month, official invitation round date, processing data publication and coverage counts.",
    "inputSchema": {
      "$schema": "http://json-schema.org/draft-07/schema#",
      "type": "object",
      "properties": {}
    },
    "name": "get_latest_overview",
    "title": "Get latest eoidata overview"
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `skillstats error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class SkillstatsClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).SKILLSTATS_MCP_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "skillstats", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: args ?? {} },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): SkillstatsClient {
  return new SkillstatsClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new SkillstatsClient(deps).callTool(name, args);
}
