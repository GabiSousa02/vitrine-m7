import { useEffect, useState } from "react";
import { readStored } from "../utils/storage.js";

export function usePersistentState(key, fallback, validate) {
  const [initial] = useState(() => {
    try {
      return readStored(key, fallback, validate);
    } catch {
      return { value: fallback, failed: true };
    }
  });
  const [value, setValue] = useState(initial.value);
  const [failed, setFailed] = useState(initial.failed);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [key, value]);
  useEffect(() => {
    const sync = (event) => {
      if (event.key !== key && event.key !== null) return;
      try {
        setValue(
          event.newValue === null
            ? fallback
            : validate(JSON.parse(event.newValue)),
        );
      } catch {
        setFailed(true);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key, fallback, validate]);
  return [value, setValue, failed];
}
