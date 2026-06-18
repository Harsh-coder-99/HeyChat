import { useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import LoginScreen from "./pages/LoginScreen";
import MainApp from "./pages/MainApp";
import { AuthContext, AuthUser } from "./types";

const AUTH_KEY = "heychat_auth";

function App() {
  const [user, setUserState] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_KEY);
      return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const setUser = (u: AuthUser | null) => {
    setUserState(u);
    if (u) {
      localStorage.setItem(AUTH_KEY, JSON.stringify(u));
    } else {
      localStorage.removeItem(AUTH_KEY);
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
