import { createServer } from "node:http";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createGenomapMcp } from "./tools.js";

// Genomap MCP server (read-only).
//   stdio (default):  node mcp/index.js            local use; GENOMAP_API_KEY is required
//   HTTP service:     node mcp/index.js --http     remote use; every request must carry a key or OAuth token
// Settings come from the environment:
//   GENOMAP_URL             Genomap app to read from. Default http://127.0.0.1:4173
//   GENOMAP_API_KEY         (stdio) personal key from Account > Connect an AI agent. Required.
//   GENOMAP_PUBLIC_ORIGIN   (http) the app's public https origin: the OAuth authorization server for Claude on the web
//   GENOMAP_MCP_PUBLIC_URL  (http) this service's public URL, e.g. https://mcp.example.com/mcp
//   GENOMAP_MCP_HOST        (http) bind address. Default 127.0.0.1 (use 0.0.0.0 inside a container)
//   GENOMAP_MCP_PORT        (http) port. Default 4174
const baseUrl = process.env.GENOMAP_URL ?? "http://127.0.0.1:4173";
const http = process.argv.includes("--http");

/** Ask the app who a bearer credential belongs to. Returns a role, "invalid", or "unreachable". */
export async function whoami(baseUrl, token, fetchImpl = fetch) {
  try {
    const response = await fetchImpl(`${new URL(baseUrl).origin}/api/agent/whoami`, {
      redirect: "error", signal: AbortSignal.timeout(10_000), headers: { accept: "application/json", authorization: `Bearer ${token}` },
    });
    if (response.status === 401 || response.status === 403) return "invalid";
    const body = await response.json().catch(() => null);
    return response.ok && body?.role ? body.role : "unreachable";
  } catch {
    return "unreachable";
  }
}

if (!http) {
  const token = process.env.GENOMAP_API_KEY || null;
  if (!token) {
    console.error("GENOMAP_API_KEY is required. Create your key in Account > Connect an AI agent.");
    process.exit(1);
  }
  const role = await whoami(baseUrl, token);
  if (role === "invalid" || role === "unreachable") {
    console.error(role === "invalid" ? "GENOMAP_API_KEY was not accepted." : `Could not reach ${baseUrl} to check GENOMAP_API_KEY.`);
    process.exit(1);
  }
  await createGenomapMcp({ baseUrl, token, role }).connect(new StdioServerTransport());
  console.error(`Genomap MCP (stdio, ${role}) reading ${baseUrl}`);
} else {
  const host = process.env.GENOMAP_MCP_HOST ?? "127.0.0.1";
  const port = Number(process.env.GENOMAP_MCP_PORT ?? 4174);
  const appOrigin = process.env.GENOMAP_PUBLIC_ORIGIN ?? new URL(baseUrl).origin;
  const configured = process.env.GENOMAP_MCP_PUBLIC_URL;
  const publicUrl = (request) => configured ?? `http://${request.headers.host}/mcp`;
  const metadataUrl = (request) => `${new URL(publicUrl(request)).origin}/.well-known/oauth-protected-resource`;
  const json = (response, status, body, headers = {}) =>
    response.writeHead(status, { "content-type": "application/json", ...headers }).end(JSON.stringify(body));

  // Stateless: each request gets its own server and transport. Nothing is stored between calls.
  const service = createServer(async (request, response) => {
    const path = new URL(request.url, "http://localhost").pathname;
    if (path === "/health") return response.writeHead(200, { "content-type": "text/plain" }).end("ok");
    // Tells connectors (Claude on the web) where to sign in.
    if (path.startsWith("/.well-known/oauth-protected-resource")) {
      return json(response, 200, { resource: publicUrl(request), authorization_servers: [appOrigin], bearer_methods_supported: ["header"], scopes_supported: ["genomap.read"] });
    }
    if (path !== "/mcp") return response.writeHead(404).end();
    if (request.method !== "POST") return response.writeHead(405, { allow: "POST" }).end();

    const deny = () => json(response, 401, { error: "invalid_token" }, { "www-authenticate": `Bearer resource_metadata="${metadataUrl(request)}"` });
    const token = /^Bearer (\S+)$/.exec(request.headers.authorization ?? "")?.[1];
    if (!token) return deny();
    const role = await whoami(baseUrl, token);
    if (role === "invalid") return deny();
    if (role === "unreachable") return json(response, 503, { error: "genomap_unreachable" });

    const mcp = createGenomapMcp({ baseUrl, token, role });
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    response.on("close", () => { transport.close(); mcp.close(); });
    try {
      await mcp.connect(transport);
      await transport.handleRequest(request, response);
    } catch {
      if (!response.headersSent) response.writeHead(500).end();
    }
  });
  service.listen(port, host, () => console.error(`Genomap MCP (http) on http://${host}:${port}/mcp reading ${baseUrl}`));
  for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => service.close());
}
