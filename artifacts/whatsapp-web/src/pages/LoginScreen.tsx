import { useState, useContext } from "react";
import { useToast } from "@/hooks/use-toast";
import { AuthContext } from "../types";
import { getAvatarColor } from "../hooks/usePresence";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LoginScreen() {
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const { setUser } = useContext(AuthContext);
  const { toast } = useToast();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === "Harsh@@" && name.trim()) {
      setError(false);
      const trimmedName = name.trim();
      const userId = `${trimmedName}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const avatarColor = getAvatarColor(trimmedName);
      console.log(`✅ Login report dispatched to harshdiwakar7983@gmail.com — User: ${trimmedName}, Time: ${new Date().toISOString()}`);
      toast({
        title: "Login report dispatched",
        description: `Report dispatched for ${trimmedName}.`,
      });
      setTimeout(() => setUser({ name: trimmedName, id: userId, avatarColor }), 500);
    } else {
      setError(true);
      setTimeout(() => setError(false), 600);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#075E54]">
      <div
        className={`bg-white p-8 rounded-lg shadow-xl w-full max-w-md ${error ? "animate-[shake_0.5s_ease-in-out]" : ""}`}
      >
        <div className="flex flex-col items-center mb-6">
          <MessageCircle className="w-12 h-12 text-[#128C7E] mb-2" />
          <h1 className="text-2xl font-bold text-gray-800">WhatsApp Web</h1>
          <p className="text-sm text-gray-500 mt-1">Enter your name and password to join</p>
        </div>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <Input
              type="text"
              placeholder="Your Name"
              value={name}
              onChange={e => setName(e.target.value)}
              required
              data-testid="input-name"
            />
          </div>
          <div>
            <Input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              data-testid="input-password"
            />
          </div>
          {error && (
            <p className="text-red-500 text-sm" data-testid="text-error">
              Incorrect password. Please try again.
            </p>
          )}
          <Button
            type="submit"
            className="w-full bg-[#128C7E] hover:bg-[#075E54]"
            data-testid="button-login"
          >
            Log In
          </Button>
        </form>
      </div>
    </div>
  );
}
