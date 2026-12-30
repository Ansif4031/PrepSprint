import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "../mcp/server.js";
import { authorized, issuer, json } from "../mcp/oauth.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (
    req.headers.origin &&
    ![issuer, "https://claude.ai", "https://claude.com"].includes(
      req.headers.origin,
    )
  )
    return json(res, 403, { error: "forbidden" });
  let state;
  try {
    const token = req.headers.authorization?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw Error();
    state = await authorized(token);
  } catch {
    res.setHeader(
      "WWW-Authenticate",
      'Bearer resource_metadata="' +
        issuer +
        '/.well-known/oauth-protected-resource/api/mcp", scope="prepsprint"',
    );
    return json(res, 401, { error: "invalid_token" });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  const server = createServer(async () => state);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  res.on("close", () => server.close().catch(() => {}));
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
}
