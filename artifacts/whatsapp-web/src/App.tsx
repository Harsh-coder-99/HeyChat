import { useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import LoginScreen from "./pages/LoginScreen";
import MainApp from "./pages/MainApp";
import { AuthContext, AuthUser } from "./types";

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);

  const isLoggedIn = user !== null;

  return (
    <TooltipProvider>
      <AuthContext.Provider value={{ user, setUser }}>
        {/* Only one view is ever mounted at a time */}
        {!isLoggedIn && <LoginScreen />}
        {isLoggedIn && <MainApp key={user.id} />}
        <Toaster />
      </AuthContext.Provider>
    </TooltipProvider>
  );
}

export default App;
