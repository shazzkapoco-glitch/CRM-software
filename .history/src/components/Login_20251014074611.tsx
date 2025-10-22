import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LogIn, KeyRound, CheckCircle2, BarChart3, Users, Zap, Sparkles } from "lucide-react";
import { supabase } from "@/lib/supabase";
import napolloLogo from "@/assets/napollo-logo.webp";

export const Login = ({ onSwitchToSignUp }: { onSwitchToSignUp: () => void }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);
  const { signIn } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !password) {
      toast({
        title: "Error",
        description: "Please enter both email and password",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      await signIn(email, password);
      toast({
        title: "Success",
        description: "Logged in successfully",
      });
      // Redirect to home page
      navigate("/");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to login",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!resetEmail) {
      toast({
        title: "Error",
        description: "Please enter your email address",
        variant: "destructive",
      });
      return;
    }

    setResetLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/auth/reset-password`,
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: "Password reset link sent! Please check your email.",
      });
      setShowForgotPassword(false);
      setResetEmail("");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send reset email",
        variant: "destructive",
      });
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-accent/20 to-primary/10 animate-gradient"></div>
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/30 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/30 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-primary/20 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>

      {/* Left Side - Branding & Features */}
      <div className="hidden lg:flex lg:flex-1 relative z-10 flex-col justify-center items-center p-12 text-white">
        <div className="max-w-xl space-y-8">
          {/* Logo & Brand */}
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 shadow-2xl">
                <img src={napolloLogo} alt="Napollo Logo" className="w-16 h-16 object-contain" />
              </div>
              <div>
                <h1 className="text-4xl font-black text-white" style={{ 
                  textShadow: '2px 2px 4px rgba(0,0,0,0.9), -1px -1px 2px rgba(0,0,0,0.7), 0 0 8px rgba(0,0,0,0.5)' 
                }}>
                  Napollo CRM
                </h1>
                <p className="text-white font-semibold text-lg" style={{ 
                  textShadow: '2px 2px 3px rgba(0,0,0,0.8), -1px -1px 2px rgba(0,0,0,0.6)' 
                }}>Task Management System</p>
              </div>
            </div>
          </div>

          {/* CRM Illustration */}
          <div className="relative group animate-float">
            <div className="absolute inset-0 bg-gradient-to-r from-primary to-accent rounded-3xl blur-2xl opacity-50 group-hover:opacity-70 transition-opacity"></div>
            <div className="relative bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20 shadow-2xl">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gradient-to-br from-primary/40 to-accent/40 backdrop-blur-sm rounded-2xl p-6 border border-white/30">
                  <BarChart3 className="w-12 h-12 text-white mb-3" />
                  <h3 className="text-white font-bold text-lg" style={{ 
                    textShadow: '2px 2px 4px rgba(0,0,0,0.9), -1px -1px 2px rgba(0,0,0,0.7)' 
                  }}>Analytics</h3>
                  <p className="text-white font-medium text-sm" style={{ 
                    textShadow: '1px 1px 3px rgba(0,0,0,0.8)' 
                  }}>Track performance</p>
                </div>
                <div className="bg-gradient-to-br from-accent/40 to-primary/40 backdrop-blur-sm rounded-2xl p-6 border border-white/30">
                  <Users className="w-12 h-12 text-white mb-3" />
                  <h3 className="text-white font-bold text-lg" style={{ 
                    textShadow: '2px 2px 4px rgba(0,0,0,0.9), -1px -1px 2px rgba(0,0,0,0.7)' 
                  }}>Team</h3>
                  <p className="text-white font-medium text-sm" style={{ 
                    textShadow: '1px 1px 3px rgba(0,0,0,0.8)' 
                  }}>Collaborate better</p>
                </div>
                <div className="bg-gradient-to-br from-primary/40 to-accent/40 backdrop-blur-sm rounded-2xl p-6 border border-white/30">
                  <Zap className="w-12 h-12 text-white mb-3" />
                  <h3 className="text-white font-bold text-lg" style={{ 
                    textShadow: '2px 2px 4px rgba(0,0,0,0.9), -1px -1px 2px rgba(0,0,0,0.7)' 
                  }}>Fast</h3>
                  <p className="text-white font-medium text-sm" style={{ 
                    textShadow: '1px 1px 3px rgba(0,0,0,0.8)' 
                  }}>Lightning speed</p>
                </div>
                <div className="bg-gradient-to-br from-accent/40 to-primary/40 backdrop-blur-sm rounded-2xl p-6 border border-white/30">
                  <Sparkles className="w-12 h-12 text-white mb-3" />
                  <h3 className="text-white font-bold text-lg" style={{ 
                    textShadow: '2px 2px 4px rgba(0,0,0,0.9), -1px -1px 2px rgba(0,0,0,0.7)' 
                  }}>Modern</h3>
                  <p className="text-white font-medium text-sm" style={{ 
                    textShadow: '1px 1px 3px rgba(0,0,0,0.8)' 
                  }}>Latest technology</p>
                </div>
              </div>
            </div>
          </div>

          {/* Features List */}
          <div className="space-y-3 animate-fade-in-up">
            <div className="flex items-center gap-3 text-white">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <span className="text-sm font-semibold" style={{ 
                textShadow: '2px 2px 3px rgba(0,0,0,0.9), -1px -1px 2px rgba(0,0,0,0.7)' 
              }}>Manage multiple clients effortlessly</span>
            </div>
            <div className="flex items-center gap-3 text-white">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <span className="text-sm font-semibold" style={{ 
                textShadow: '2px 2px 3px rgba(0,0,0,0.9), -1px -1px 2px rgba(0,0,0,0.7)' 
              }}>Real-time task tracking & updates</span>
            </div>
            <div className="flex items-center gap-3 text-white">
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <span className="text-sm font-semibold" style={{ 
                textShadow: '2px 2px 3px rgba(0,0,0,0.9), -1px -1px 2px rgba(0,0,0,0.7)' 
              }}>Advanced reporting & analytics</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 relative z-10">
        <Card className="w-full max-w-md shadow-2xl border-0 bg-white/95 backdrop-blur-xl">
          <CardHeader className="space-y-1 pb-6">
            {/* Mobile Logo */}
            <div className="lg:hidden flex items-center justify-center gap-3 mb-4">
              <div className="p-2 bg-gradient-to-br from-primary/10 to-accent/10 rounded-xl">
                <img src={napolloLogo} alt="Napollo Logo" className="w-10 h-10 object-contain" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                  Napollo CRM
                </h1>
              </div>
            </div>
            
            <div className="flex items-center gap-2 justify-center mb-2">
              <div className="p-3 bg-gradient-to-br from-primary/10 to-accent/10 rounded-xl">
                <LogIn className="w-6 h-6 text-primary" />
              </div>
            </div>
            <CardTitle className="text-3xl text-center font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Welcome Back
            </CardTitle>
            <CardDescription className="text-center text-base">
              Login to access your task management system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="your.email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                required
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgotPassword(!showForgotPassword);
                    setResetEmail(email);
                  }}
                  className="text-xs text-primary hover:underline"
                  disabled={loading}
                >
                  Forgot Password?
                </button>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </Button>
            <div className="text-center text-sm">
              <span className="text-muted-foreground">Don't have an account? </span>
              <button
                type="button"
                onClick={onSwitchToSignUp}
                className="text-primary hover:underline font-medium"
                disabled={loading}
              >
                Sign Up
              </button>
            </div>
          </form>

          {showForgotPassword && (
            <div className="mt-6 pt-6 border-t">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <KeyRound className="w-4 h-4" />
                  <span className="font-medium">Reset Your Password</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Enter your email and we'll send you a link to reset your password
                </p>
                <div className="space-y-2">
                  <Input
                    type="email"
                    placeholder="your.email@example.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    disabled={resetLoading}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        setShowForgotPassword(false);
                        setResetEmail("");
                      }}
                      disabled={resetLoading}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      className="flex-1 gap-2"
                      onClick={handleForgotPassword}
                      disabled={resetLoading}
                    >
                      <KeyRound className="w-4 h-4" />
                      {resetLoading ? "Sending..." : "Send Reset Link"}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
};
