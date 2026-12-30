import { valid } from "../src/data.js";
const conflict = "Plan changed. Refresh and try again.";
function checked(db) {
  if (!valid(db))
    throw Error(
      "Invalid PrepSprint data. Open PrepSprint and check your backup.",
    );
  return db;
}
export async function firebaseSession(refresh) {
  const key = process.env.VITE_FIREBASE_API_KEY;
  const result = await fetch(
    "https://securetoken.googleapis.com/v1/token?key=" +
      encodeURIComponent(key),
    {
      method: "POST",
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refresh,
      }),
      signal: AbortSignal.timeout(15000),
    },
  );

  if (!result.ok) throw Error("Invalid session");
  const data = await result.json();
  if (!data.id_token || !data.user_id || !data.refresh_token)
    throw Error("Invalid session");
  return { id: data.id_token, uid: data.user_id, refresh: data.refresh_token };
}
export async function cloud(auth) {
  const url =
    "https://firestore.googleapis.com/v1/projects/" +
    encodeURIComponent(process.env.VITE_FIREBASE_PROJECT_ID) +
    "/databases/(default)/documents/prepsprint/" +
    encodeURIComponent(auth.uid);
  async function request(suffix = "", options = {}) {
    const response = await fetch(url + suffix, {
      ...options,
      headers: {
        Authorization: "Bearer " + auth.id,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15000),
    });
    if (response.status === 404)
      throw Error(
        "Sign in to the PrepSprint app once to initialize your plan.",
      );
    if (!response.ok)
      throw Error(
        [409, 412].includes(response.status)
          ? conflict
          : "Firestore rejected the request (" +
              response.status +
              "). Reload the plan and verify access.",
      );
    return response.json();
  }
  const doc = await request();
  const revision = Number(doc.fields.revision.integerValue);
  return {
    db: checked(JSON.parse(doc.fields.payload.stringValue)),
    revision,
    async save(db) {
      const payload = JSON.stringify(checked(db));
      if (Buffer.byteLength(payload) > 1048000)
        throw Error("Plan exceeds Firestore document size.");
      await request(
        "?currentDocument.updateTime=" + encodeURIComponent(doc.updateTime),
        {
          method: "PATCH",
          body: JSON.stringify({
            fields: {
              payload: { stringValue: payload },
              revision: { integerValue: String(revision + 1) },
            },
          }),
        },
      );
    },
  };
}
