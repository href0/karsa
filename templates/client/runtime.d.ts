/** The server did what was asked. */
export type Ok<Status, Body> = { kind: "ok"; status: Status; body: Body };
/** The server answered with an error that the contract names. By the contract nothing was changed. */
export type Refused<Status, Code, Body> = { kind: "refused"; status: Status; code: Code; body: Body };
/** No answer that the contract knows. A command may have been carried out or not. Read the record before sending it again. */
export type Unknown = { kind: "unknown"; reason: "timeout" | "network" | "unexpected"; status?: number };

export interface Options {
  /** Address in front of every path. The first server of the contract if left out. */
  baseUrl?: string;
  /** Headers for every request, such as the sign-in. Read again for each request. */
  headers?: () => HeadersInit | Promise<HeadersInit>;
  /** Milliseconds until an answer counts as lost. 10000 if left out. */
  timeout?: number;
  /** Replaces fetch, for example by a server inside the page. It has to end when the signal does. */
  fetch?: (url: string, init: RequestInit) => Promise<Response>;
}

export interface State<Body> {
  /** What the server last said. Undefined before the first read. */
  record: Body | undefined;
  /** False when the server may hold something newer than `record`. */
  fresh: boolean;
  /** "read" or the name of the command that is on its way. */
  busy: string | null;
  /** The command whose result nobody knows yet. Nothing else can be sent until refresh() has read the record. */
  doubt: { name: string; open: (record: Body) => boolean } | null;
}

export type Failure = Refused<number, string | undefined, unknown> | Unknown;
export type Read<Body> =
  /** The record was read. */
  | { result: "read"; answer: Ok<number, Body> }
  /** The record was read after a lost or contradictory answer, and the command is not stored. It may be sent again. */
  | { result: "open"; answer: Ok<number, Body> | Unknown }
  /** The record was read after a lost answer, and the command no longer fits. This one or somebody else's was stored. */
  | { result: "changed"; answer: Ok<number, Body> | Unknown }
  /** The record could not be read, so the result of the command stays unknown. */
  | { result: "unknown"; answer?: Failure }
  /** The record could not be read. No command is in doubt. */
  | { result: "failed"; answer: Failure }
  /** Something else is on its way. Nothing was sent. */
  | { result: "busy" };
export type Sent<Answer> =
  | { result: "done"; answer: Extract<Answer, { kind: "ok" }> }
  /** The server refused. After a conflict (409 or 412) the record was read again. */
  | { result: "refused"; answer: Extract<Answer, { kind: "refused" }> }
  | { result: "open" | "changed"; answer: Unknown }
  | { result: "unknown"; answer?: Unknown }
  | { result: "busy" };

export interface Followed<Body> {
  readonly state: State<Body>;
  /** Called after every change. Returns a function that ends it. */
  subscribe(listener: (state: State<Body>) => void): () => void;
  refresh(): Promise<Read<Body>>;
  /**
   * `open` tells whether the command still fits a record. It has to turn false once the command is stored, because it decides after a lost answer.
   * `done` tells whether the record in a successful answer shows the command. Without it, that `open` is false is enough. It is only asked with `returns`.
   */
  send<Answer extends { kind: string }>(name: string, command: () => Promise<Answer>, rules: { open: (record: Body) => boolean; done?: (record: Body) => boolean }): Promise<Sent<Answer>>;
}

type Good<Answer> = Answer extends { kind: "ok"; body: infer Body } ? Body : never;
/**
 * Keep one record in step with the server. Set `returns` if every command answers with the whole record. Otherwise it is read again.
 * `is` tells whether a record is the one that is followed. An answer with another record counts as no answer.
 */
export function follow<Answer extends { kind: string }>(read: () => Promise<Answer>, options?: { returns?: boolean; is?: (record: Good<Answer>) => boolean }): Followed<Good<Answer>>;
