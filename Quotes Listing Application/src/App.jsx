import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

const API_BASE =
  "https://api.freeapi.app/api/v1/public/quotes";

/**
 * @typedef {{ id: number; content: string; author: string; tags: string[] }} Quote
 * @typedef {{ page: number; limit: number; totalPages: number; totalItems: number; previousPage: boolean; nextPage: boolean; data: Quote[] }} QuotesPagePayload
 */

function pickSpotlight(quotes, page) {
  if (!quotes.length) return null;
  const idx = quotes.length > 1 ? (page % quotes.length) : 0;
  return quotes[idx];
}

function QuoteCard({ quote }) {
  return (
    <article className="quote-card">
      <p className="quote-card-body">&ldquo;{quote.content}&rdquo;</p>
      <div className="quote-card-footer">
        <cite className="quote-author">{quote.author}</cite>
        <div className="quote-tags">
          {quote.tags?.length ? (
            quote.tags.map((tag) => (
              <span key={tag} className="tag">
                {tag}
              </span>
            ))
          ) : (
            <span className="tag muted-tag">Untagged</span>
          )}
        </div>
      </div>
    </article>
  );
}

function App() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [payload, setPayload] = useState(
    /** @type {QuotesPagePayload | null} */ (null),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(/** @type {string | null} */ (null));

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
      });
      const res = await fetch(`${API_BASE}?${qs}`, { signal });
      if (!res.ok) {
        throw new Error(`Could not load quotes (${res.status})`);
      }
      const json = await res.json();
      if (!json?.success || !json?.data) {
        throw new Error(json?.message || "Unexpected response from quotes API.");
      }
      const d = json.data;
      setPayload({
        page: d.page,
        limit: d.limit,
        totalPages: d.totalPages,
        totalItems: d.totalItems,
        previousPage: d.previousPage,
        nextPage: d.nextPage,
        data: d.data ?? [],
      });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setPayload(null);
    } finally {
      setLoading(false);
    }
  }, [page, limit]);

  useEffect(() => {
    const ac = new AbortController();
    load(ac.signal);
    return () => ac.abort();
  }, [load]);

  const spotlight = useMemo(
    () => (payload?.data?.length ? pickSpotlight(payload.data, page) : null),
    [payload, page],
  );

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">Quiet Quotes</h1>
        <p className="app-subtitle">
          Browse excerpts from history and literature—made for calm reading.
        </p>
      </header>

      {loading && !payload && (
        <div className="skeleton-grid" aria-busy="true" aria-live="polite">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-card" />
          ))}
        </div>
      )}

      {error && (
        <div className="state-panel error" role="alert">
          <p>{error}</p>
          <button type="button" className="retry-button" onClick={() => load()}>
            Try again
          </button>
        </div>
      )}

      {!error && spotlight && (
        <section className="spotlight" aria-labelledby="spotlight-heading">
          <p id="spotlight-heading" className="spotlight-label">
            In focus
          </p>
          <blockquote className="spotlight-quote">
            &ldquo;{spotlight.content}&rdquo;
          </blockquote>
          <p className="spotlight-author">
            &mdash; <span>{spotlight.author}</span>
          </p>
        </section>
      )}

      {!error && payload && (
        <>
          <div className="controls">
            <p className="controls-meta">
              Showing page {payload.page} of {payload.totalPages} (
              {payload.totalItems} quotes total)
            </p>
            <div className="page-size">
              <label htmlFor="per-page">Per page</label>
              <select
                id="per-page"
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={6}>6</option>
                <option value={12}>12</option>
                <option value={18}>18</option>
              </select>
            </div>
          </div>

          {loading && payload && (
            <p className="controls-meta" aria-live="polite">
              Refreshing&hellip;
            </p>
          )}

          <div className="quotes-grid">
            {payload.data.map((q) => (
              <QuoteCard key={q.id} quote={q} />
            ))}
          </div>

          <nav className="pagination" aria-label="Quote pages">
            <button
              type="button"
              disabled={loading || !payload.previousPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span>
              Page {payload.page} / {payload.totalPages}
            </span>
            <button
              type="button"
              disabled={loading || !payload.nextPage}
              onClick={() =>
                setPage((p) => Math.min(payload.totalPages, p + 1))
              }
            >
              Next
            </button>
          </nav>
        </>
      )}
    </div>
  );
}

export default App;
