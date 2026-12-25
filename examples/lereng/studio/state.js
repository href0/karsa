/* Studio state (S), prototype state (P) and current token values. Plain JSON so a session can be restored. */
const S = { mode: "canvas", theme: 0, tok: {}, undo: [], sel: { k: "board", id: "scr-01" }, trace: "", wires: true, tool: "v", st: {}, ex: {}, file: "PRD.md", cam: null };
let P = null;
const tokVal = (k, d = S.theme) => (TOK[k] ? (S.tok[k] && S.tok[k][d]) || TOK[k][d] : S.tok[k] ?? DIM[k][0]);
const baseVal = (k, d = S.theme) => (TOK[k] ? TOK[k][d] : DIM[k][0]);
const changed = (k) => S.tok[k] !== undefined;
