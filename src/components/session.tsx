"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/client/api";
import type { Me } from "@/lib/types";

interface Session {
  /** Null until the first answer from the server arrives. */
  me: Me | null;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SIGNED_OUT: Me = { user: null, progress: {}, practice: {}, total: 0, place: null, providers: [] };
/** Who is playing, or the signed-out answer if the server cannot be reached. */
const loadMe = () => api<Me>("/api/me").catch(() => SIGNED_OUT);

const SessionContext = createContext<Session>({ me: null, refresh: async () => {}, signOut: async () => {} });

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);

  const refresh = useCallback(async () => {
    setMe(await loadMe());
  }, []);

  const signOut = useCallback(async () => {
    await api("/api/auth/logout", {}).catch(() => undefined);
    setMe(SIGNED_OUT);
  }, []);

  useEffect(() => {
    let live = true;
    void loadMe().then((loaded) => {
      if (live) setMe(loaded);
    });
    return () => {
      live = false;
    };
  }, []);

  const value = useMemo(() => ({ me, refresh, signOut }), [me, refresh, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = (): Session => useContext(SessionContext);
