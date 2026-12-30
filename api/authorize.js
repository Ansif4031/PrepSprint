import { approve, validate, json, issuer } from "../mcp/oauth.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Referrer-Policy", "no-referrer");
  try {
    if (req.method === "GET") {
      const params = new URL(req.url, issuer).searchParams;
      await validate(Object.fromEntries(params));
      params.set("connect", "claude");
      res.setHeader("Location", issuer + "/?" + params);
      return res.status(302).end();
    }
    if (
      req.method !== "POST" ||
      req.headers.origin !== issuer ||
      !req.headers["content-type"]?.startsWith("application/json")
    )
      return json(res, 403, { error: "access_denied" });
    const { params, refresh } = req.body;
    return json(res, 200, { redirect: await approve(params, refresh) });
  } catch {
    return json(res, 400, { error: "invalid_request" });
  }
}
