import { badRequest, callOwner, methodNotAllowed, readJsonBody } from "../lib/owner-api.mjs";

const USERNAME_RE = /^[A-Za-z0-9_]{4,32}$/;

export default async (req) => {
  if (req.method !== "POST") return methodNotAllowed("POST");
  const body = await readJsonBody(req);
  const username = String((body && body.username) || "").trim().replace(/^@/, "");
  if (!USERNAME_RE.test(username)) {
    return badRequest("Username должен содержать от 4 до 32 символов: латиница, цифры и «_»");
  }
  return callOwner("/check-recipient", { method: "POST", body: { username } });
};

export const config = { path: "/api/check-recipient" };
