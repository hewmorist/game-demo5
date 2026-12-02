/* Dedicated browser worker for native DDS/WASM.
 * The native adapter is intentionally mandatory: no heuristic fallback.
 * Expected adapter module: ./dds-wasm/dds-adapter.mjs exporting createDDS().
 * createDDS() must return { solve(position) } with exact DDS choices.
 */
let enginePromise;
async function engine() {
  if (!enginePromise) enginePromise = import("./dds-wasm/dds-adapter.mjs")
    .then(module => {
      if (typeof module.createDDS !== "function")
        throw new Error("DDS WASM adapter missing createDDS");
      return module.createDDS();
    });
  return enginePromise;
}
self.addEventListener("message", async ({data}) => {
  if (!data || data.type !== "solve" || !Number.isSafeInteger(data.id)) return;
  const id = data.id;
  try {
    const dds = await engine();
    const result = await dds.solve(data.position);
    if (!result || result.exact !== true || !Array.isArray(result.choices))
      throw new Error("DDS adapter returned non-exact result");
    self.postMessage({id, result});
  } catch (error) {
    self.postMessage({id, error: String(error?.message || error)});
  }
});
