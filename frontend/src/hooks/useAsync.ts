import { useEffect, useState } from "react";

export function useAsync<T>(loader: () => Promise<T>, dependencies: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = async () => {
    setLoading(true);
    setError("");
    try { setData(await loader()); } catch (reason) { setError(reason instanceof Error ? reason.message : "Something went wrong"); }
    finally { setLoading(false); }
  };
  useEffect(() => { void refresh(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
  return { data, error, loading, refresh };
}
