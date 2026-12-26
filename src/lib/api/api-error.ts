/**
 * The API layer used to collapse every failure into `new Error(string)`, which
 * left the UI unable to tell "retry this" from "fix your input" from "this
 * already succeeded". `ApiError` keeps the status code so it can.
 */
import { classifyCoreRefusal, programPart, type ProgramPart, type RefusalReason } from "./core-refusal-rules.ts";
import type { PublishCause } from "./publish-cause.ts";
import { shellTr, type Tr, type Words } from "../shell-tr.ts";

export {
  deletedChannelMessage,
  deletedFileMessage,
  deletedFileNames,
  inactiveChannelMessage,
  layoutNotReadyMessage,
  scheduleEndedMessage,
  trashedAssetMessage,
  trashedAssetNames,
  type PublishCause,
} from "./publish-cause.ts";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** The session is over: nothing works, a retry included, until the person signs in again. */
export const isSignedOut = (err: unknown): boolean => err instanceof ApiError && err.status === 401;

/** Another tab, because this one holds what the person has typed. */
export const signedOutMessage = (tr: Tr) =>
  tr("ล็อกอินหมดอายุแล้ว กรุณาล็อกอินใหม่ในอีกแท็บ แล้วกลับมาทำต่อที่หน้านี้", "Your sign-in has expired. Sign in again in another tab, then continue here.");

/** Text written by the frontend for the user; `classifyApiError` shows it as-is. */
export class UserFacingError extends Error {
  /** Set when the text was given in both languages. */
  readonly words?: Words;

  constructor(text: string | Words) {
    super(typeof text === "string" ? text : shellTr(...text));
    if (typeof text !== "string") this.words = text;
  }
}

export type ApiErrorKind =
  | "forbidden"
  /** The draft is gone or the id is wrong — retrying cannot help. */
  | "not-found"
  /** The draft changed underneath us — reloading is the only way forward. */
  | "conflict"
  /** The publication is already live; a retried publish is a success, not a failure. */
  | "already-active"
  /** Bad input or a rejected command — retrying the same request won't help. */
  | "rejected"
  /** Server-side or transport failure — the same request may well succeed. */
  | "retryable";

export interface ClassifiedError {
  kind: ApiErrorKind;
  /** In the shell's language, ready to show with the next action spelled out; never Core's own text. */
  message: string;
  /** Set only where a caller acts differently from showing `message` (ADR 0126 §4). */
  reason?: RefusalReason;
  /** Names a caller needs apart from `message` (today: the Program a Publish changes refusal names). */
  names?: string[];
  /** The `[details]`/`[content]`/... tag Core puts on a Program edit refusal. */
  part?: ProgramPart;
  /** Set for a publish-time refusal the page can turn into a button (ADR 0114). */
  cause?: PublishCause;
}

/**
 * A request that never got a response — the browser is offline, the host is
 * unreachable, or it timed out. Axios reports it as `code: "ERR_NETWORK"` (or
 * `"ECONNABORTED"` on timeout) with the bare English `message` "Network Error",
 * none of which an operator should see: the retryable line says the same
 * thing and names the next action.
 */
function isTransportFailure(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const code = (err as { code?: string }).code;
  return code === "ERR_NETWORK" || code === "ECONNABORTED" || err.message === "Network Error";
}

/** Words an error once, for a message shown right away. It also logs what the app did not expect. */
export function classifyApiError(err: unknown, fallback: string | Words, tr: Tr = shellTr): ClassifiedError {
  return describe(err, fallback, tr, console.error);
}

/** An error held in state: each render words it, so it follows a language switch. */
export type KeptError = { say: (tr: Tr) => ClassifiedError };

/** For an error that stays on screen. Logs once, here. */
export function keepApiError(err: unknown, fallback: string | Words): KeptError {
  classifyApiError(err, fallback);
  return { say: (tr) => describeApiError(err, fallback, tr) };
}

/** `classifyApiError` without the log. */
export function describeApiError(err: unknown, fallback: string | Words, tr: Tr): ClassifiedError {
  return describe(err, fallback, tr, () => {});
}

function describe(err: unknown, fallback: string | Words, tr: Tr, log: (err: unknown) => void): ClassifiedError {
  if (err instanceof UserFacingError) return { kind: "rejected", message: err.words ? tr(...err.words) : err.message };

  const fallbackText = typeof fallback === "string" ? fallback : tr(...fallback);
  const message = err instanceof Error && err.message ? err.message : fallbackText;
  const classified = classifyMessage(err, message, fallbackText, tr, log);
  const part = programPart(message);
  return part ? { ...classified, part } : classified;
}

function classifyMessage(err: unknown, message: string, fallback: string, tr: Tr, log: (err: unknown) => void): ClassifiedError {
  if (isSignedOut(err)) return { kind: "rejected", message: signedOutMessage(tr), cause: "signed-out" };

  // ADR 0126: one table for what Core refuses, ahead of the generic `Invalid input:` and status branches.
  const refusal = classifyCoreRefusal(message, tr);
  if (refusal) return refusal;

  // Everything the API rejects on shape — zod schema failures and the remaining
  // `Invalid input:` RPC guards — arrives worded for whoever wrote the schema
  // ("Too small: expected string to have >=1 characters"). The specific cases worth
  // naming are in the table; this keeps the rest off the screen. The raw text is
  // still in the network response for anyone debugging.
  if (message.startsWith("Invalid input:")) {
    return {
      kind: "rejected",
      message: tr("ข้อมูลที่กรอกยังไม่ครบหรือไม่ถูกต้อง กรุณาตรวจสอบแล้วลองใหม่", "Some details are missing or not valid. Check them and try again."),
    };
  }

  if (err instanceof ApiError && err.status === 403) {
    return {
      kind: "forbidden",
      message: tr("บัญชีนี้ไม่มีสิทธิ์เข้าถึงข้อมูลนี้ ติดต่อผู้ดูแลระบบหากคิดว่าไม่ถูกต้อง", "This account cannot access this. Contact your administrator if you think this is wrong."),
    };
  }

  if (err instanceof ApiError && err.status === 404) {
    return { kind: "not-found", message: tr("ไม่พบเนื้อหานี้ อาจถูกลบไปแล้วหรือลิงก์ไม่ถูกต้อง", "This content was not found. It may have been deleted, or the link is wrong.") };
  }

  if (!(err instanceof ApiError)) {
    // Without a status a transport failure is the only thing a retry can fix. Anything else
    // (a thrown string, a TypeError from a malformed payload) is a frontend bug.
    if (isTransportFailure(err)) {
      return {
        kind: "retryable",
        message: tr("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่อีกครั้ง", "Could not reach the server. Check your connection and try again."),
      };
    }
    log(err);
    return { kind: "rejected", message: fallback };
  }

  log(err);
  if (err.status >= 400 && err.status < 500) {
    return { kind: "rejected", message: fallback };
  }

  return { kind: "retryable", message: fallback };
}
