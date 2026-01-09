
// src/contexts/auth-context.tsx
"use client";

import type { User } from "firebase/auth";
import { signInWithPopup, signOut as firebaseSignOut, onAuthStateChanged, type OAuthCredential, GoogleAuthProvider } from "firebase/auth";
import * as React from "react";
import { auth, googleAuthProvider } from "@/firebase/config";

interface UserProfile {
  firstName: string;
  lastName: string;
  breakDate: string;
  photoUrl: string;
}

interface AuthContextType {
  user: User | null;
  userProfile: UserProfile | null;
  accessToken: string | null;
  isLoading: boolean;
  signInWithGoogleAndGetGmailToken: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => void;
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<User | null>(null);
  const [userProfile, setUserProfile] = React.useState<UserProfile | null>(null);
  const [accessToken, setAccessToken] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const token = await currentUser.getIdToken();
        setAccessToken(token);

        // Load profile from localStorage
        const savedProfile = localStorage.getItem(`profile_${currentUser.uid}`);
        if (savedProfile) {
          setUserProfile(JSON.parse(savedProfile));
        } else {
          // Default to display name if no custom profile exists
          const names = currentUser.displayName?.split(' ') || [];
          setUserProfile({
            firstName: names[0] || '',
            lastName: names.slice(1).join(' ') || '',
            breakDate: '',
            photoUrl: currentUser.photoURL || ''
          });
        }
      } else {
        setAccessToken(null); // Clear access token on sign out
        setUserProfile(null);
      }
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const signInWithGoogleAndGetGmailToken = async () => {
    setIsLoading(true);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      // This gives you a Google Access Token. You can use it to access the Google API.
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential && credential.accessToken) {
        // The onAuthStateChanged listener will handle setting the user and app-level token.
        // We can store the google-specific one if we need it for gmail, etc.
        console.log("Google Sign-In successful, access token for Google services obtained.");
      } else {
        console.error("Google Sign-In succeeded but no access token found in credential.");
      }
    } catch (error: any) {
      console.error("Error during Google Sign-In:", error);
      // Handle specific errors (e.g., popup_closed_by_user, network_error)
      if (error.code === 'auth/popup-closed-by-user') {
        // User closed the popup
      }
    } finally {
      // Let onAuthStateChanged handle the final loading state
    }
  };

  const signOutGoogle = async () => {
    setIsLoading(true);
    try {
      await firebaseSignOut(auth);
      // User and token state will be cleared by onAuthStateChanged listener
    } catch (error) {
      console.error("Error during sign out:", error);
    } finally {
      // Let onAuthStateChanged handle the final loading state
    }
  };

  const updateProfile = (data: Partial<UserProfile>) => {
    if (!user) return;

    setUserProfile(prev => {
      const newProfile = prev ? { ...prev, ...data } : {
        firstName: '', lastName: '', breakDate: '', photoUrl: '', ...data
      };
      localStorage.setItem(`profile_${user.uid}`, JSON.stringify(newProfile));
      return newProfile;
    });
  };

  return (
    <AuthContext.Provider value={{ user, userProfile, accessToken, isLoading, signInWithGoogleAndGetGmailToken, signOutGoogle, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
