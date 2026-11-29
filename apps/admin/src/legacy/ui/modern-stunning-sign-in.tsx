"use client";

import * as React from "react";
import { useState } from "react";
import { Anchor, ShieldCheck, Loader2 } from "lucide-react";

export interface SignIn1Props {
  title?: string;
  subtitle?: string;
  brandName?: string;
  logoIcon?: React.ReactNode;
  identifierPlaceholder?: string;
  passwordPlaceholder?: string;
  submitButtonText?: string;
  showGoogleSignIn?: boolean;
  googleButtonText?: string;
  socialProofText?: React.ReactNode;
  avatars?: string[];
  footerActionText?: string;
  footerLinkText?: string;
  onFooterLinkClick?: () => void;
  onSubmit?: (data: { identifier: string; password: string }) => Promise<void> | void;
  onGoogleSignIn?: () => void;
  loading?: boolean;
  externalError?: string;
  helperNote?: React.ReactNode;
}

const DEFAULT_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&h=120&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&h=120&q=80",
];

const SignIn1 = ({
  title,
  brandName = "FisheryTrade Admin",
  logoIcon,
  identifierPlaceholder = "Email / Username",
  passwordPlaceholder = "Password",
  submitButtonText = "Sign in",
  showGoogleSignIn = true,
  googleButtonText = "Continue with Google",
  socialProofText,
  avatars = DEFAULT_AVATARS,
  footerActionText = "Don't have an account?",
  footerLinkText = "Sign up, it's free!",
  onFooterLinkClick,
  onSubmit,
  onGoogleSignIn,
  loading = false,
  externalError,
  helperNote,
}: SignIn1Props = {}) => {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");

  const validateEmail = (val: string) => {
    // If used as standard email validator or permissive identifier validator
    if (val.includes("@")) {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
    }
    return val.trim().length >= 3;
  };

  const handleSignIn = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!email || !password) {
      setError("Please enter both email/username and password.");
      return;
    }
    if (!validateEmail(email)) {
      setError("Please enter a valid email address or username.");
      return;
    }
    setError("");

    if (onSubmit) {
      await onSubmit({ identifier: email, password });
    } else {
      alert("Sign in successful! (Demo)");
    }
  };

  const activeError = externalError || error;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#121212] relative overflow-hidden w-full rounded-xl px-4 py-8">
      {/* Background ambient accents */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Centered glass card */}
      <div className="relative z-10 w-full max-w-sm rounded-3xl bg-gradient-to-r from-[#ffffff10] to-[#121212] backdrop-blur-sm shadow-2xl p-8 flex flex-col items-center border border-white/10">
        {/* Logo */}
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-white/20 mb-6 shadow-lg text-white">
          {logoIcon ? (
            logoIcon
          ) : (
            <Anchor className="w-6 h-6 text-white" />
          )}
        </div>

        {/* Title */}
        <h2 className="text-2xl font-semibold text-white mb-2 text-center tracking-tight">
          {brandName}
        </h2>
        {title && (
          <p className="text-xs text-gray-400 mb-6 text-center">
            {title}
          </p>
        )}
        {!title && <div className="mb-4" />}

        {/* Form */}
        <form onSubmit={handleSignIn} className="flex flex-col w-full gap-4">
          <div className="w-full flex flex-col gap-3">
            <input
              placeholder={identifierPlaceholder}
              type="text"
              autoComplete="username"
              value={email}
              disabled={loading}
              className="w-full px-5 py-3 rounded-xl bg-white/10 text-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 border border-white/10 transition disabled:opacity-50"
              onChange={(e) => setEmail(e.target.value)}
            />
            <input
              placeholder={passwordPlaceholder}
              type="password"
              autoComplete="current-password"
              value={password}
              disabled={loading}
              className="w-full px-5 py-3 rounded-xl bg-white/10 text-white placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 border border-white/10 transition disabled:opacity-50"
              onChange={(e) => setPassword(e.target.value)}
            />
            {activeError && (
              <div className="text-sm text-red-400 text-left bg-red-950/30 border border-red-500/20 px-3 py-2 rounded-lg">
                {activeError}
              </div>
            )}
          </div>

          <hr className="opacity-10 border-white" />

          <div>
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-white/15 text-white font-medium px-5 py-3 rounded-full shadow hover:bg-white/25 active:scale-[0.99] transition mb-3 text-sm disabled:opacity-50 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin text-white" />}
              {submitButtonText}
            </button>

            {/* Google Sign In */}
            {showGoogleSignIn && (
              <button
                type="button"
                onClick={onGoogleSignIn || (() => alert("Google Sign-In clicked (Demo)"))}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-b from-[#232526] to-[#2d2e30] rounded-full px-5 py-3 font-medium text-white shadow hover:brightness-110 active:scale-[0.99] transition mb-2 text-sm border border-white/5 cursor-pointer"
              >
                {/* SVG Google icon */}
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.27v3.15C3.25 21.37 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.27C.46 8.2 0 10.04 0 12s.46 3.8 1.27 5.42l4.01-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.63 1.27 6.58l4.01 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                {googleButtonText}
              </button>
            )}

            {/* Helper note or local demo credentials */}
            {helperNote && (
              <div className="w-full mt-3">
                {helperNote}
              </div>
            )}

            <div className="w-full text-center mt-3">
              <span className="text-xs text-gray-400">
                {footerActionText}{" "}
                <button
                  type="button"
                  onClick={onFooterLinkClick || (() => {})}
                  className="underline text-white/80 hover:text-white transition"
                >
                  {footerLinkText}
                </button>
              </span>
            </div>
          </div>
        </form>
      </div>

      {/* User count and avatars */}
      <div className="relative z-10 mt-10 flex flex-col items-center text-center">
        <p className="text-gray-400 text-sm mb-3">
          {socialProofText || (
            <>
              Dipercaya tim operasional & staf logistik rantai dingin{" "}
              <span className="font-medium text-white">FisheryTrade</span>.
            </>
          )}
        </p>
        <div className="flex -space-x-2">
          {avatars.map((url, index) => (
            <img
              key={index}
              src={url}
              alt={`User avatar ${index + 1}`}
              className="w-8 h-8 rounded-full border-2 border-[#181824] object-cover shadow"
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export { SignIn1 };

export default SignIn1;
