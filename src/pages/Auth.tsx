import { useState } from "react";
import { Login } from "@/components/Login";
import { SignUp } from "@/components/SignUp";

const Auth = () => {
  const [showLogin, setShowLogin] = useState(true);

  return showLogin ? (
    <Login onSwitchToSignUp={() => setShowLogin(false)} />
  ) : (
    <SignUp onSwitchToLogin={() => setShowLogin(true)} />
  );
};

export default Auth;
