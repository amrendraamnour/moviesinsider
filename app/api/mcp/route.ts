import { NextRequest, NextResponse } from "next/server";
import {
  executeMcpTool,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_INFO,
  MCP_TOOLS,
} from "@/lib/mcp/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-mcp-api-key",
};

function isAuthorized(request: NextRequest): boolean {
  const configuredKey = process.env.MCP_API_KEY?.trim();
  if (!configuredKey) return false;

  const authHeader = request.headers.get("authorization") || "";
  const bearer = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  const headerKey = request.headers.get("x-mcp-api-key")?.trim() || "";
  const queryToken = request.nextUrl.searchParams.get("token")?.trim() || "";

  return (
    bearer === configuredKey ||
    headerKey === configuredKey ||
    queryToken === configuredKey
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: NextRequest) {
  const configured = Boolean(
    process.env.MCP_API_KEY?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );

  return NextResponse.json(
    {
      server: MCP_SERVER_INFO,
      protocolVersion: MCP_PROTOCOL_VERSION,
      transport: "streamable-http",
      configured,
      authorized: isAuthorized(request),
      tools: MCP_TOOLS.map((t) => t.name),
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(request: NextRequest) {
  if (!process.env.MCP_API_KEY?.trim()) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32000,
          message: "MCP_API_KEY is not configured on the server.",
        },
      },
      { status: 503, headers: CORS_HEADERS }
    );
  }

  if (!isAuthorized(request)) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32001,
          message:
            "Unauthorized. Pass Authorization: Bearer <MCP_API_KEY> or x-mcp-api-key.",
        },
      },
      { status: 401, headers: CORS_HEADERS }
    );
  }

  let body: {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: invalid JSON" },
      },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const id = body.id ?? null;
  const method = body.method;
  const params = body.params ?? {};

  // Notifications have no id and expect 202/204
  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }

  if (method === "initialize") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: MCP_PROTOCOL_VERSION,
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: MCP_SERVER_INFO,
        },
      },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "ping") {
    return NextResponse.json(
      { jsonrpc: "2.0", id, result: {} },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "tools/list") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: { tools: MCP_TOOLS },
      },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "tools/call") {
    const toolName = typeof params.name === "string" ? params.name : "";
    const toolArgs =
      params.arguments && typeof params.arguments === "object"
        ? (params.arguments as Record<string, unknown>)
        : {};

    if (!toolName) {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          error: { code: -32602, message: "Missing tool name in params.name" },
        },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const result = await executeMcpTool(toolName, toolArgs);
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result,
      },
      { headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(
    {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${String(method)}` },
    },
    { status: 404, headers: CORS_HEADERS }
  );
}
