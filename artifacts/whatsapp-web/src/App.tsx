import { useState } from "react";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import LoginScreen from "./pages/LoginScreen";
import MainApp from "./pages/MainApp";
import { AuthContext, AuthUser } from "./types";

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);

  return (
    <TooltipProvider>
      <AuthContext.Provider value={{ user, setUser }}>
        {user ? <MainApp /> : <LoginScreen />}
        <Toaster />
      </AuthContext.Provider>
    </TooltipProvider>
  );
}

export default App;
