import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, Loader2, XCircle, Mail } from "lucide-react";
import { supabase } from "@/lib/supabase";
import napolloLogo from "@/assets/napollo-logo.webp";

type CallbackStatus = "loading" | "success" | "error" | "pending_approval";

const AuthCallback = () => {
  const [status, setStatus] = useState<CallbackStatus>("loading");
  const [message, setMessage] = useState("Verifying your email...");
  const [userEmail, setUserEmail] = useState<string>("");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    handleAuthCallback();
  }, []);

  const handleAuthCallback = async () => {
    try {
      // Get the current session after email verification
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        console.error("Session error:", sessionError);
        throw new Error("Failed to verify email. Please try again.");
      }

      if (!session) {
        throw new Error("No active session found. Please sign in again.");
      }

      const user = session.user;
      setUserEmail(user.email || "");

      console.log("User verified:", user.id, user.email);

      // Check if user profile exists
      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError && profileError.code !== "PGRST116") {
        // PGRST116 means no rows returned, which is okay
        console.error("Profile fetch error:", profileError);
        throw new Error("Failed to load user profile.");
      }

      // If profile doesn't exist, create it
      if (!profile) {
        console.log("Profile not found, creating new profile...");

        const { error: insertError } = await supabase
          .from("user_profiles")
          .insert({
            id: user.id,
            email: user.email,
            full_name: user.user_metadata?.full_name || "User",
            role: "viewer",
            is_approved: false,
          });

        if (insertError) {
          console.error("Profile creation error:", insertError);
          // Don't throw error here - profile might have been created by trigger
          // Just log and continue
        } else {
          console.log("Profile created successfully");
        }
      }

      // Re-fetch profile to get current status
      const { data: finalProfile } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      // Check if user is approved
      if (finalProfile && !finalProfile.is_approved) {
        setStatus("pending_approval");
        setMessage("Your email has been verified! Your account is pending administrator approval.");

        toast({
          title: "Email Verified",
          description: "Please wait for an administrator to approve your account.",
        });

        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate("/auth");
        }, 3000);
      } else {
        // User is approved or no profile issues
        setStatus("success");
        setMessage("Email verified successfully! Redirecting to dashboard...");

        toast({
          title: "Success",
          description: "Email verified successfully!",
        });

        // Redirect to dashboard after 2 seconds
        setTimeout(() => {
          navigate("/");
        }, 2000);
      }

    } catch (error: any) {
      console.error("Callback error:", error);
      setStatus("error");
      setMessage(error.message || "Failed to verify email. Please try again.");

      toast({
        title: "Error",
        description: error.message || "Failed to verify email",
        variant: "destructive",
      });

      // Redirect to auth page after 3 seconds
      setTimeout(() => {
        navigate("/auth");
      }, 3000);
    }
  };

  const getIcon = () => {
    switch (status) {
      case "loading":
        return <Loader2 className="w-16 h-16 text-primary animate-spin" />;
      case "success":
        return <CheckCircle className="w-16 h-16 text-green-500" />;
      case "pending_approval":
        return <Mail className="w-16 h-16 text-orange-500" />;
      case "error":
        return <XCircle className="w-16 h-16 text-destructive" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case "loading":
        return "text-primary";
      case "success":
        return "text-green-600 dark:text-green-400";
      case "pending_approval":
        return "text-orange-600 dark:text-orange-400";
      case "error":
        return "text-destructive";
    }
  };

  const getTitle = () => {
    switch (status) {
      case "loading":
        return "Verifying Email";
      case "success":
        return "Email Verified!";
      case "pending_approval":
        return "Account Pending Approval";
      case "error":
        return "Verification Failed";
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-accent/10 to-primary/5 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-4">
          <div className="flex items-center gap-3 justify-center">
            <div className="p-2 bg-gradient-to-br from-primary/20 to-accent/20 rounded-xl">
              <img src={napolloLogo} alt="Napollo Logo" className="w-12 h-12 object-contain" />
            </div>
          </div>
          <div className="flex justify-center">
            {getIcon()}
          </div>
          <CardTitle className={`text-2xl text-center ${getStatusColor()}`}>
            {getTitle()}
          </CardTitle>
          <CardDescription className="text-center text-base">
            {message}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {userEmail && (
            <div className="text-center">
              <p className="text-sm text-muted-foreground">
                Email: <span className="font-mono font-medium">{userEmail}</span>
              </p>
            </div>
          )}

          {status === "pending_approval" && (
            <div className="bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4 space-y-2">
              <h4 className="font-semibold text-sm text-orange-900 dark:text-orange-100">
                What happens next?
              </h4>
              <ul className="text-xs text-orange-800 dark:text-orange-200 space-y-1 list-disc list-inside">
                <li>An administrator will review your account</li>
                <li>You'll receive email notification once approved</li>
                <li>You can then log in and access the dashboard</li>
              </ul>
            </div>
          )}

          {status === "success" && (
            <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
              <p className="text-sm text-green-800 dark:text-green-200 text-center">
                Redirecting you to the dashboard...
              </p>
            </div>
          )}

          {status === "error" && (
            <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-4">
              <p className="text-sm text-destructive text-center">
                Redirecting you back to login...
              </p>
            </div>
          )}

          {status === "loading" && (
            <div className="flex justify-center">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Please wait...</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AuthCallback;
