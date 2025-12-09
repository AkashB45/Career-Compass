// frontend/app/layout.tsx

import {
  ClerkProvider,
  SignedIn,
  SignedOut,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs";
import Link from "next/link";
import "./globals.css";
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Career Compass",
  description: "AI-driven Job Fit Analyzer and Career Assistant",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body
          className={`${inter.className} bg-[#020617] text-white overflow-x-hidden`}
        >
          {/* HEADER */}
          <header className="fixed top-0 left-0 w-full z-50 backdrop-blur-xl bg-[#020617]/70 border-b border-slate-800 shadow-xl">
            <div className="max-w-7xl mx-auto flex justify-between items-center p-4">
              
              {/* Logo → Home */}
              <Link href="/" className="group cursor-pointer select-none">
                <span className="text-xl sm:text-2xl font-extrabold bg-gradient-to-r from-sky-400 via-indigo-400 to-fuchsia-400 text-transparent bg-clip-text 
                  group-hover:scale-105 transition-transform duration-300">
                  Career Compass
                </span>

                {/* Glow under text */}
                <div className="h-[2px] w-0 group-hover:w-full bg-gradient-to-r from-sky-500 to-fuchsia-500 transition-all duration-500 rounded-full"></div>
              </Link>

              {/* Right Side Buttons */}
              <nav className="flex items-center gap-3">

                {/* If signed out */}
                <SignedOut>
                  <SignInButton mode="modal">
                    <button
                      className="px-4 py-1 text-sm font-medium rounded-lg
                      bg-gradient-to-r from-indigo-600 to-purple-600
                      hover:from-indigo-500 hover:to-purple-500
                      shadow-lg shadow-indigo-500/25 hover:shadow-purple-500/40
                      transition-all duration-300"
                    >
                      Sign In
                    </button>
                  </SignInButton>

                  {/* <SignUpButton mode="modal">
                    <button
                      className="px-4 py-1 text-sm font-medium rounded-lg
                      bg-gradient-to-r from-pink-600 to-fuchsia-600
                      hover:from-pink-500 hover:to-fuchsia-500
                      shadow-lg shadow-fuchsia-500/25 hover:shadow-pink-500/40
                      transition-all duration-300"
                    >
                      Sign Up
                    </button>
                  </SignUpButton> */}
                </SignedOut>

                {/* If signed in */}
                <SignedIn>
                  <UserButton
                    appearance={{
                      elements: {
                        userButtonAvatarBox:
                          "w-10 h-10 border border-indigo-500 shadow-md shadow-indigo-500/40 rounded-full hover:scale-110 transition-transform",
                      },
                    }}
                  />
                </SignedIn>
              </nav>
            </div>
          </header>

          {/* Page content with top padding */}
          <main className="pt-24 animate-fadeIn">{children}</main>
        </body>
      </html>
    </ClerkProvider>
  );
}
