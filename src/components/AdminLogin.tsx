import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Lock, LogOut } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface AdminLoginProps {
  isAdmin: boolean;
  onLogin: (username: string, password: string) => boolean;
  onLogout: () => void;
}

export const AdminLogin = ({ isAdmin, onLogin, onLogout }: AdminLoginProps) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const success = onLogin(username, password);
    if (success) {
      toast({
        title: "Access Granted",
        description: "Welcome to admin panel",
      });
      setUsername("");
      setPassword("");
    } else {
      toast({
        title: "Access Denied",
        description: "Incorrect username or password",
        variant: "destructive",
      });
    }
  };

  if (isAdmin) {
    return (
      <Card className="p-3 bg-gradient-to-r from-success/10 to-info/10 border-success/20">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-success" />
            <span className="text-sm font-medium text-success">Admin Mode Active</span>
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onLogout}
            className="h-8 gap-2"
          >
            <LogOut className="w-3 h-3" />
            Logout
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4 bg-card/50 backdrop-blur-sm">
      <form onSubmit={handleLogin} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex items-center gap-2 flex-shrink-0">
          <Lock className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Admin Access:</span>
        </div>
        <Input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="h-9 w-full sm:w-40"
        />
        <Input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-9 w-full sm:w-40"
        />
        <Button type="submit" size="sm" className="h-9">
          Login
        </Button>
      </form>
    </Card>
  );
};
