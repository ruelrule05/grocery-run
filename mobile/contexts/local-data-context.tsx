import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { initLocalData } from "@/lib/db";

type LocalDataState =
  | { status: "loading" }
  | { status: "ready" }
  | { status: "error"; message: string };

const LocalDataContext = createContext<LocalDataState>({ status: "loading" });

export function useLocalData(): LocalDataState {
  return useContext(LocalDataContext);
}

export function LocalDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LocalDataState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    void initLocalData()
      .then(() => {
        if (!cancelled) setState({ status: "ready" });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            status: "error",
            message:
              error instanceof Error ? error.message : "Could not open local data.",
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <LocalDataContext.Provider value={state}>{children}</LocalDataContext.Provider>
  );
}