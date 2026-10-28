// Better Auth HTTP endpoints (sign-in, sign-up, session, admin).
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/auth";

export const { GET, POST } = toNextJsHandler(auth);
