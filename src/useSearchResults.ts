import { useEffect, useMemo, useRef, useState } from 'react';
import { filterRows, searchRows, type SearchRow } from './menuSearch';
import type { MenuItem, SelectionOptions } from './menuItems';
import type { MenuSearchOptions } from './withMenuSearch';

interface Response {
  request: { query: string };
  items?: readonly MenuItem[];
}

export function useSearchResults(
  rows: SearchRow[],
  query: string,
  options: MenuSearchOptions,
  selection: SelectionOptions
): { matches: SearchRow[]; message?: string; retry?: () => void } {
  const { onSearch, scopeKey, debounceMs = 300, minQueryLength = 1 } = options;
  // Parent renders can recreate the callback while the user is typing.
  const search = useRef(onSearch);
  useEffect(() => {
    search.current = onSearch;
  }, [onSearch]);

  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<Response>();
  const text = query.trim();
  const minimum = Math.max(0, Math.floor(minQueryLength));
  const ready = !!onSearch && Array.from(text).length >= minimum;
  // A new request has its own identity even if the user retypes an old query.
  const request = useMemo(
    () =>
      ready
        ? { query: text, delay: Math.max(0, debounceMs), attempt, scopeKey }
        : null,
    [ready, text, debounceMs, attempt, scopeKey]
  );

  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      if (!search.current || signal.aborted) return;
      try {
        const items = await search.current(request.query, signal);
        if (!signal.aborted) setResponse({ request, items });
      } catch {
        if (!signal.aborted) setResponse({ request });
      }
    }, request.delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [request]);

  if (!onSearch) return { matches: filterRows(rows, query, options) };
  if (!request) {
    return {
      matches: text ? [] : rows,
      message:
        options.promptText ||
        (minimum === 1
          ? 'Type to search'
          : `Enter at least ${minimum} characters`),
    };
  }
  if (response?.request !== request)
    return { matches: [], message: options.loadingText || 'Searching…' };
  if (!response.items)
    return {
      matches: [],
      message: options.errorText || 'Could not load results',
      retry: () => setAttempt((n) => n + 1),
    };
  return { matches: searchRows(response.items, selection) };
}
