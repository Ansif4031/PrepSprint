import { register, json, body } from "../mcp/oauth.js";
export default async function handler(req, res) {
  if (req.method !== "POST")
    return json(res, 405, { error: "invalid_request" });
  try {
    return json(res, 201, await register(body(req)));
  } catch {
    return json(res, 400, { error: "invalid_client_metadata" });
  }
}
