import { setupWorker } from "msw/browser";
import { browserSession, createHandlers } from "./handlers";

export const worker = setupWorker(...createHandlers({ session: browserSession() }).handlers);
