import { EncryptJWT, jwtDecrypt } from "jose";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { cloud, firebaseSession } from "./storage.js";

export const issuer = "https://prepsprint-gamma.vercel.app";
export const resource = issuer + "/api/mcp";
const callbacks = [
  "https://claude.ai/api/mcp/auth_callback",
  "https://claude.com/api/mcp/auth_callback",
];
const hash = (value) => createHash("sha256").update(value).digest("base64url");
function key() {
  const secret = process.env.MCP_SECRET;
  if (secret && secret.length >= 32)
    return createHash("sha256").update(secret).digest();
  return readFileSync(join(process.cwd(), "mcp", "connector.key"));
}
function wrap(type, data, ttl) {
  return new EncryptJWT({ ...data, type })
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .setIssuer(issuer)
    .setAudience(resource)
    .setIssuedAt()
    .setExpirationTime(ttl)
    .encrypt(key());
}
async function unwrap(type, value) {
  const { payload } = await jwtDecrypt(value, key(), {
    issuer,
    audience: resource,
    keyManagementAlgorithms: ["dir"],
    contentEncryptionAlgorithms: ["A256GCM"],
  });
  if (payload.type !== type) throw Error("Wrong token type");
  return payload;
}
export function json(res, status, body) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  return res.status(status).send(JSON.stringify(body));
}
export function body(req) {
  if (typeof req.body === "string")
    return Object.fromEntries(new URLSearchParams(req.body));
  return req.body || {};
}
function ensure(ok) {
  if (!ok) throw Error("Invalid OAuth request");
}
function checkResource(value) {
  ensure(!value || value === resource);
}
export async function register(input) {
  const redirects = input.redirect_uris;
  ensure(
    Array.isArray(redirects) &&
      redirects.length > 0 &&
      redirects.length <= 2 &&
      redirects.every((uri) => callbacks.includes(uri)),
  );
  const method = input.token_endpoint_auth_method || "none";
  ensure(
    ["none", "client_secret_post", "client_secret_basic"].includes(method),
  );
  const secret = method === "none" ? undefined : randomUUID();
  const client_id = await wrap(
    "client",
    { redirects, secret: secret ? hash(secret) : null },
    "365d",
  );
  return {
    client_id,
    client_secret: secret,
    client_name: "Claude",
    redirect_uris: redirects,
    token_endpoint_auth_method: method,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    scope: "prepsprint",
  };
}
export async function validate(input) {
  const client = await unwrap("client", input.client_id);
  ensure(
    client.redirects.includes(input.redirect_uri) &&
      callbacks.includes(input.redirect_uri),
  );
  ensure(
    input.response_type === "code" &&
      input.code_challenge_method === "S256" &&
      /^[\w-]{43}$/.test(input.code_challenge),
  );
  checkResource(input.resource);
  return client;
}
export async function approve(input, refresh) {
  await validate(input);
  const auth = await firebaseSession(refresh);
  const state = await cloud(auth);
  const nonce = randomUUID();
  const code = await wrap(
    "code",
    {
      nonce,
      uid: auth.uid,
      refresh: auth.refresh,
      challenge: input.code_challenge,
      client: hash(input.client_id),
      redirect: input.redirect_uri,
    },
    "3m",
  );
  await state.save({ ...state.db, claudeGrant: { pending: nonce } });
  const redirect = new URL(input.redirect_uri);
  redirect.searchParams.set("code", code);
  if (input.state) redirect.searchParams.set("state", input.state);
  return redirect.href;
}
export async function exchange(input) {
  checkResource(input.resource);
  const client = await unwrap("client", input.client_id);
  if (client.secret) ensure(hash(input.client_secret) === client.secret);
  const first = input.grant_type === "authorization_code";
  ensure(first || input.grant_type === "refresh_token");
  const grant = first
    ? await unwrap("code", input.code)
    : await unwrap("refresh", input.refresh_token);
  ensure(grant.client === hash(input.client_id));
  if (first)
    ensure(
      grant.redirect === input.redirect_uri &&
        /^[\w.~\-]{43,128}$/.test(input.code_verifier) &&
        hash(input.code_verifier) === grant.challenge,
    );
  const auth = await firebaseSession(grant.refresh);
  ensure(auth.uid === grant.uid);
  const state = await cloud(auth);
  const current = state.db.claudeGrant;
  ensure(
    first
      ? current?.pending === grant.nonce
      : current?.rotation === grant.nonce,
  );
  const active = first ? randomUUID() : current.active;
  const nonce = randomUUID();
  const access_token = await wrap(
    "access",
    { active, uid: auth.uid, id: auth.id },
    "50m",
  );
  const refresh_token = await wrap(
    "refresh",
    { uid: auth.uid, nonce, refresh: auth.refresh, client: grant.client },
    "30d",
  );
  await state.save({ ...state.db, claudeGrant: { active, rotation: nonce } });
  return {
    access_token,
    refresh_token,
    expires_in: 3000,
    scope: "prepsprint",
    token_type: "Bearer",
  };
}
export async function authorized(token) {
  const auth = await unwrap("access", token);
  const state = await cloud(auth);
  ensure(state.db.claudeGrant?.active === auth.active);
  return state;
}
