// Guards /.netlify/functions/products against stale eventual-consistency reads
// immediately after a save, which previously caused manual Save or rapid edits
// to overwrite newly saved banner fields (like imageUrl) with older data.
(function installProductsSaveGuard() {
  if (typeof window === "undefined" || typeof window.fetch !== "function") return;
  if (window.__hdProductsSaveGuardInstalled) return;
  window.__hdProductsSaveGuardInstalled = true;

  const originalFetch = window.fetch.bind(window);
  let lastSavedPayload = null;
  let lastSavedUpdatedAt = "";
  let lastSavedTs = 0;
  let writeQueue = Promise.resolve();

  const isProductsEndpoint = (input) => {
    const url = typeof input === "string" ? input : input?.url || "";
    return url.includes("/.netlify/functions/products");
  };

  const parseTimestamp = (value) => {
    const ts = Date.parse(String(value || ""));
    return Number.isFinite(ts) ? ts : 0;
  };

  window.fetch = (input, init = {}) => {
    if (!isProductsEndpoint(input)) {
      return originalFetch(input, init);
    }

    const method = String(init?.method || (typeof input !== "string" ? input?.method : "") || "GET").toUpperCase();

    if (method === "PUT" || method === "POST") {
      let parsedBody = null;
      if (typeof init?.body === "string") {
        try {
          parsedBody = JSON.parse(init.body);
        } catch {
          parsedBody = null;
        }
      }

      const runWrite = async () => {
        const res = await originalFetch(input, init);
        if (res.ok && parsedBody && typeof parsedBody === "object") {
          try {
            const clone = res.clone();
            const result = await clone.json();
            const updatedAt = String(result?.updatedAt || new Date().toISOString());
            const ts = parseTimestamp(updatedAt);
            if (ts >= lastSavedTs) {
              lastSavedPayload = {
                ...parsedBody,
                updatedAt,
                count: Array.isArray(parsedBody.products) ? parsedBody.products.length : result?.count || 0
              };
              lastSavedUpdatedAt = updatedAt;
              lastSavedTs = ts;
            }
          } catch {
            // Ignore JSON parse issues on cloned response.
          }
        }
        return res;
      };

      const queued = writeQueue.then(runWrite, runWrite);
      writeQueue = queued.then(() => {}, () => {});
      return queued;
    }

    if (method === "GET") {
      return writeQueue.then(async () => {
        const res = await originalFetch(input, init);
        if (!res.ok || !lastSavedPayload || !lastSavedTs) return res;
        try {
          const clone = res.clone();
          const data = await clone.json();
          const serverTs = parseTimestamp(data?.updatedAt);
          if (serverTs < lastSavedTs) {
            return new Response(JSON.stringify(lastSavedPayload), {
              status: 200,
              headers: {
                "Content-Type": "application/json",
                "Cache-Control": "no-store",
                "X-HD-Save-Guard": lastSavedUpdatedAt
              }
            });
          }
        } catch {
          // Return original response if cloning/parsing fails.
        }
        return res;
      });
    }

    return originalFetch(input, init);
  };
})();
