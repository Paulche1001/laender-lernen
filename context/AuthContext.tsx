import { onAuthStateChanged, User } from "firebase/auth";
import { createContext, ReactNode, useEffect, useState } from "react";

import { auth } from "../firebase/config";
import { DEFAULT_CARD_LAYOUT, normalizeCardLayout, type CardLayout } from "../learning/cardLayout";

type AuthContextType = {
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  guestCardCount: number;
  startGuestMode: () => void;
  endGuestMode: () => void;
  setGuestCardCount: (count: number) => void;
  guestCardLayout: CardLayout;
  setGuestCardLayout: (layout: CardLayout) => void;
};

export const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isGuest: false,
  guestCardCount: 10,
  startGuestMode: () => {},
  endGuestMode: () => {},
  setGuestCardCount: () => {},
  guestCardLayout: DEFAULT_CARD_LAYOUT,
  setGuestCardLayout: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const [guestCardCount, setGuestCardCountState] = useState(10);
  const [guestCardLayout, setGuestCardLayoutState] = useState<CardLayout>(DEFAULT_CARD_LAYOUT);

  function setGuestCardLayout(layout: CardLayout) {
    setGuestCardLayoutState(normalizeCardLayout(layout));
  }

  function startGuestMode() {
    setGuestCardCountState(10);
    setGuestCardLayoutState(DEFAULT_CARD_LAYOUT);
    setGuestMode(true);
  }

  function endGuestMode() {
    setGuestMode(false);
    setGuestCardCountState(10);
    setGuestCardLayoutState(DEFAULT_CARD_LAYOUT);
  }

  function setGuestCardCount(count: number) {
    if (Number.isFinite(count)) {
      setGuestCardCountState(Math.max(1, Math.min(100, Math.trunc(count))));
    }
  }

  useEffect(() => {
    console.log("AuthProvider gestartet");

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      console.log("Auth geändert:", firebaseUser?.email ?? "kein Benutzer");

      setUser(firebaseUser);
      if (firebaseUser) {
        setGuestMode(false);
        setGuestCardCountState(10);
        setGuestCardLayoutState(DEFAULT_CARD_LAYOUT);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isGuest: guestMode && !user,
        guestCardCount,
        startGuestMode,
        endGuestMode,
        setGuestCardCount,
        guestCardLayout,
        setGuestCardLayout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
