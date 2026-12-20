import { User } from "firebase/auth";
import { createContext } from "react";

type AuthContextType = {
    user: User | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
    sendPasswordReset: (email: string) => Promise<void>;
    refreshUser: () => Promise<void>;
};

const defaultAuthContext: AuthContextType = {
    user: null,
    loading: true,
    signIn: async () => {},
    signUp: async () => {},
    signOut: async () => {},
    sendPasswordReset: async () => {},
    refreshUser: async () => {},
};

export const AuthContext = createContext<AuthContextType>(defaultAuthContext);
