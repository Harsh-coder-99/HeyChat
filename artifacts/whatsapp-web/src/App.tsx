import { useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import LoginScreen from "./pages/LoginScreen";
import MainApp from "./pages/MainApp";
import { AuthContext, AuthUser } from "./types";

/**
 * Session isolation strategy
 * ─────────────────────────────────────────────────────────────────────────────
 * SESSION_KEY  → sessionStorage  (per browser-tab; unique userId each tab)
 *                 Allows two tabs in the same browser to be different users.
 *                 Survives page refresh within the same tab.
 *
 * IDENTITY_KEY → localStorage    (cross-tab hint: just name + avatarColor)
 *                 Pre-fills the name field on the login screen in a new tab.
 *                 Does NOT auto-login — the user must click Sign In.
 *
 * This mirrors how WhatsApp Web works: each browser session needs its own login.
 */

const SESSION_KEY  = "heychat_session";   // sessionStorage
const IDENTITY_KEY = "heychat_identity";  // localStorage (name hint only)

function App() {
  const [user, setUserState] = useState<AuthUser | null>(() => {
    try {
      // Only auto-login from this tab's own sessionStorage
      const saved = sessionStorage.getItem(SESSION_KEY);
      return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const setUser = (u: AuthUser | null) => {
    setUserState(u);
    if (u) {
      // Persist this tab's session (survives F5, not new tabs)
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(u));
      // Save name hint so the next tab's login form is pre-filled
      localStorage.setItem(IDENTITY_KEY, JSON.stringify({ name: u.name, avatarColor: u.avatarColor }));
    } else {
      // Logout: clear this tab's session only (keep name hint for convenience)
      sessionStorage.removeItem(SESSION_KEY);
    }
  };

  return (
    <TooltipProvider>
      <AuthContext.Provider value={{ user, setUser }}>
        {!user && <LoginScreen />}
        {user && <MainApp key={user.id} />}
        <Toaster />
      </AuthContext.Provider>
    </TooltipProvider>
  );
}

export default App;
