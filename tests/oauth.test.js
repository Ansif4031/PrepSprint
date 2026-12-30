import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { initial } from "../src/data.js";
import {
  register,
  approve,
  exchange,
  authorized,
  resource,
} from "../mcp/oauth.js";
test("Claude OAuth rejects other redirects, code replay, invalid PKCE and revoked tokens", async (t) => {
  process.env.MCP_SECRET = randomUUID();
  const uri = "https://claude.ai/api/mcp/auth_callback";
  await assert.rejects(register({ redirect_uris: ["https://example.org"] }));
  const { client_id } = await register({ redirect_uris: [uri] });
  let data = initial(),
    rev = 1;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.startsWith("https://securetoken.googleapis.com/"))
      return Response.json({
        user_id: "test",
        id_token: "fake",
        refresh_token: "refresh",
      });
    assert.match(url, /prepsprint\/test/);
    if (options.method === "PATCH") {
      const body = JSON.parse(options.body);
      data = JSON.parse(body.fields.payload.stringValue);
      rev++;
    }
    return Response.json({
      fields: {
        payload: { stringValue: JSON.stringify(data) },
        revision: { integerValue: String(rev) },
      },
      updateTime: "timestamp",
    });
  });
  const verifier = "x".repeat(48);
  const params = {
    response_type: "code",
    resource,
    client_id,
    redirect_uri: uri,
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    state: "example",
  };
  const result = new URL(await approve(params, "refresh"));
  assert.equal(result.searchParams.get("state"), "example");
  const req = {
    grant_type: "authorization_code",
    redirect_uri: uri,
    client_id,
    code: result.searchParams.get("code"),
    code_verifier: verifier,
  };
  await assert.rejects(exchange({ ...req, code_verifier: "a".repeat(48) }));
  await assert.rejects(exchange({ ...req, resource: "https://example.org" }));
  const tokens = await exchange(req);
  await assert.rejects(exchange(req));
  assert.equal((await authorized(tokens.access_token)).revision, 3);
  const refresh = {
    grant_type: "refresh_token",
    client_id,
    refresh_token: tokens.refresh_token,
  };
  const renewed = await exchange(refresh);
  await assert.rejects(exchange(refresh));
  await assert.rejects(authorized(tokens.refresh_token));
  data.claudeGrant = null;
  await assert.rejects(authorized(renewed.access_token));
});
