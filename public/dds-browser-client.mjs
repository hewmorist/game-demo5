/* Browser-side DDS worker transport. No solver is bundled yet.
 * Protocol: {id, type:"solve", position} -> {id, result} or {id, error}.
 * A worker must use native DDS compiled to WASM; never silently substitute
 * the 12-card JavaScript endgame solver for a full-hand DDS answer.
 */
export class DDSUnavailableError extends Error {
  constructor(message) { super(message); this.name = "DDSUnavailableError"; }
}
export function validatePosition(position) {
  if (!position || !Array.isArray(position.hands) || position.hands.length !== 4)
    throw new TypeError("Expected four hands");
  if (!["S","H","D","C","N"].includes(position.trump))
    throw new TypeError("Invalid trump denomination");
  if (!Number.isInteger(position.turn) || position.turn < 0 || position.turn > 3)
    throw new TypeError("Invalid turn");
  const trick = position.trick ?? [];
  if (!Array.isArray(trick) || trick.length > 3)
    throw new TypeError("Invalid partial trick");
  const seen = new Set();
  for (const hand of position.hands) {
    if (!Array.isArray(hand)) throw new TypeError("Invalid hand");
    for (const card of hand) {
      if (!/^[SHDC][2-9TJQKA]$/.test(card) || seen.has(card))
        throw new TypeError("Invalid or duplicate card");
      seen.add(card);
    }
  }
  for (const play of trick) {
    if (!play || !Number.isInteger(play.seat) || play.seat < 0 || play.seat > 3 ||
        !/^[SHDC][2-9TJQKA]$/.test(play.card) || seen.has(play.card))
      throw new TypeError("Invalid partial trick card");
    seen.add(play.card);
  }
  if (seen.size > 52 || seen.size % 4 !== 0)
    throw new TypeError("Inconsistent remaining card count");
  return true;
}
export class BrowserDDS {
  constructor(worker, {timeoutMs = 15000} = {}) {
    this.worker = worker;
    this.timeoutMs = timeoutMs;
    this.nextId = 1;
    this.pending = new Map();
    this.onMessage = event => {
      const {id, result, error} = event.data ?? {};
      const task = this.pending.get(id);
      if (!task) return;
      clearTimeout(task.timer);
      this.pending.delete(id);
      if (error) task.reject(new DDSUnavailableError(String(error)));
      else if (!result || result.exact !== true || !Array.isArray(result.choices))
        task.reject(new DDSUnavailableError("Worker did not return verified exact DDS choices"));
      else task.resolve(result);
    };
    worker.addEventListener("message", this.onMessage);
  }
  solve(position) {
    validatePosition(position);
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new DDSUnavailableError("DDS worker timed out"));
      }, this.timeoutMs);
      this.pending.set(id, {resolve, reject, timer});
      try { this.worker.postMessage({id, type:"solve", position}); }
      catch (error) { clearTimeout(timer); this.pending.delete(id); reject(error); }
    });
  }
  close() {
    this.worker.removeEventListener("message", this.onMessage);
    for (const task of this.pending.values()) {
      clearTimeout(task.timer);
      task.reject(new DDSUnavailableError("DDS worker closed"));
    }
    this.pending.clear();
    this.worker.terminate();
  }
}
