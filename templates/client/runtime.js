/** Call the operations of a contract. A wrong call throws. Everything a server or the network can do is an answer. */
function connect(operations, server, options = {}) {
  const { baseUrl = server, headers, timeout = 10000, fetch: send = (url, init) => fetch(url, init) } = options;

  async function call(name, op, request = {}) {
    const wrong = (text) => { throw new TypeError(`${name}: ${text}`); };
    for (const key of Object.keys(request)) if (!Object.hasOwn(op.params, key) && !(key === "body" && op.body)) wrong(`unknown field ${key}`);
    const values = (place) => Object.keys(op.params).filter((key) => op.params[key] === place && request[key] !== undefined);
    for (const key of op.needs) if (request[key] === undefined) wrong(`needs ${key}`);
    const path = op.path.replace(/\{([^}]+)\}/g, (_, key) => (/^(null|\.{0,2})$/.test(String(request[key])) ? wrong(`${key} cannot be "${request[key]}"`) : encodeURIComponent(request[key])));
    const query = new URLSearchParams(values("query").flatMap((key) => [request[key]].flat().map((value) => [key, String(value)]))).toString();
    const head = new Headers(await headers?.());
    for (const key of values("header")) head.set(key, String(request[key]));
    head.set("Accept", "application/json");
    const body = request.body === undefined ? undefined : JSON.stringify(request.body);
    if (body !== undefined) head.set("Content-Type", "application/json");

    // From here on the server may have acted, so nothing throws. Reads skip the browser cache, because they settle doubts.
    const signal = AbortSignal.timeout(timeout);
    let status, raw;
    try {
      const response = await send(baseUrl.replace(/\/$/, "") + path + (query && `?${query}`), { method: op.method, headers: head, body, signal, cache: "no-store", redirect: "error" });
      status = response.status;
      raw = await response.text();
    } catch { return { kind: "unknown", reason: signal.aborted ? "timeout" : "network", status }; }
    return judge(op, status, raw);
  }

  /** An answer counts only if the contract knows it. A proxy page or another program on the same address is no answer. */
  function judge(op, status, raw) {
    const known = op.answers[status] || op.answers[`${Math.floor(status / 100)}XX`] || op.answers.default, unknown = { kind: "unknown", reason: "unexpected", status };
    if (!known || (known.errors && status < 400)) return unknown;
    let body;
    if (known.json) {
      try { body = JSON.parse(raw); } catch { return unknown; }
      if (known.json !== "any" && (Array.isArray(body) ? "array" : body === null ? "null" : typeof body) !== known.json) return unknown;
      if (known.needs.some((key) => !Object.hasOwn(body, key))) return unknown;
    }
    if (status < 400) return { kind: "ok", status, body };
    const code = typeof body?.code === "string" ? body.code : undefined;
    return known.codes.length && !known.codes.includes(code) ? unknown : { kind: "refused", status, code, body };
  }

  return Object.fromEntries(Object.entries(operations).map(([name, op]) => [name, (request) => call(name, op, request)]));
}

/**
 * Keep one record in step with the server and send its commands one at a time.
 * After a lost answer it reads the record before anything is sent again, so that nobody pays twice.
 */
function follow(read, { returns = false } = {}) {
  let state = { record: undefined, fresh: false, busy: null, doubt: null };
  const listeners = new Set();
  const set = (change) => { state = { ...state, ...change }; for (const listener of [...listeners]) listener(state); };

  /** Read the record. If the result of a command was in doubt, the record decides whether the command may be sent again. */
  async function look() {
    const answer = await read(), { doubt } = state;
    if (answer.kind !== "ok") { set({ fresh: false }); return { result: doubt ? "unknown" : "failed", answer }; }
    set({ record: answer.body, fresh: true, doubt: null });
    return { result: !doubt ? "read" : doubt.open(answer.body) ? "open" : "changed", answer };
  }
  async function alone(name, run) {
    if (state.busy) return { result: "busy" };
    set({ busy: name });
    try { return await run(); } finally { set({ busy: null }); }
  }

  return {
    get state() { return state; },
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    refresh: () => alone("read", look),
    send(name, command, { open }) {
      if (typeof open !== "function") throw new TypeError(`${name}: say when this command may be sent with { open: (record) => … }`);
      if (state.doubt) return Promise.resolve({ result: "unknown" });
      return alone(name, async () => {
        const answer = await command();
        if (answer.kind === "unknown") { set({ fresh: false, doubt: { name, open } }); return { ...(await look()), answer }; }
        if (answer.kind === "refused") {
          if (answer.status === 409 || answer.status === 412) await look();
          return { result: "refused", answer };
        }
        if (returns) set({ record: answer.body, fresh: true }); else await look();
        return { result: "done", answer };
      });
    },
  };
}
