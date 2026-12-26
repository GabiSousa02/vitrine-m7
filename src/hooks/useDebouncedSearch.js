import { useEffect, useRef, useState } from "react";

export function useDebouncedSearch(value, valid = true, delay = 400) {
  const [request, setRequest] = useState({ query: value.trim(), revision: 0 });
  const timer = useRef(null);
  useEffect(() => {
    if (!valid) return;
    timer.current = setTimeout(() => {
      setRequest((previous) =>
        previous.query === value.trim()
          ? previous
          : { query: value.trim(), revision: previous.revision + 1 },
      );
    }, delay);
    return () => clearTimeout(timer.current);
  }, [value, valid, delay]);
  const flush = (next = value) => {
    clearTimeout(timer.current);
    setRequest((previous) => ({
      query: next.trim(),
      revision: previous.revision + 1,
    }));
  };
  return { request, flush, pending: valid && request.query !== value.trim() };
}
