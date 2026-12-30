import { exchange, json, body } from "../mcp/oauth.js";
export default async function handler(req, res) {
  if (req.method !== "POST")
    return json(res, 405, { error: "invalid_request" });
  try {
    const params = body(req);
    const basic = req.headers.authorization;
    if (basic?.startsWith("Basic ")) {
      const [id, secret] = Buffer.from(basic.slice(6), "base64")
        .toString()
        .split(":");
      params.client_id = decodeURIComponent(id);
      params.client_secret = decodeURIComponent(secret);
    }
    return json(res, 200, await exchange(params));
  } catch {
    return json(res, 400, { error: "invalid_grant" });
  }
}
