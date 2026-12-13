import { callOwner, methodNotAllowed } from "../lib/owner-api.mjs";

export default async (req) => {
  if (req.method !== "GET") return methodNotAllowed("GET");
  return callOwner("/methods");
};

export const config = { path: "/api/methods" };
