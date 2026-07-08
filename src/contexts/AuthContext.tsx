import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  role: "superadmin" | "admin_campeonato" | null;
  signUp: (identifier: string, password: string, nome: string) => Promise<{ error: Error | null }>;
  signIn: (identifier: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helpers to allow login/signup with phone OR email.
// Phones are stored as a synthetic email so we can reuse email/password auth
// without depending on an SMS provider.
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const isPhone = (v: string) => {
  const digits = v.replace(/[^\d]/g, "");
  return digits.length >= 6 && /^[+\d][\d\s\-()]{5,}$/.test(v.trim());
};
export const phoneToEmail = (phone: string) => {
  const digits = phone.replace(/[^\d]/g, "");
  return `phone_${digits}@ligabairro.local`;
};
export const resolveIdentifier = (v: string) => {
  const t = v.trim();
  if (isEmail(t)) return { email: t, kind: "email" as const };
  if (isPhone(t)) return { email: phoneToEmail(t), kind: "phone" as const, phone: t };
  return null;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<"superadmin" | "admin_campeonato" | null>(null);

  const fetchRole = async (userId: string) => {
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();
    setRole(data?.role as "superadmin" | "admin_campeonato" | null);
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          setTimeout(() => fetchRole(session.user.id), 0);
        } else {
          setRole(null);
        }
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchRole(session.user.id);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (identifier: string, password: string, nome: string) => {
    const resolved = resolveIdentifier(identifier);
    if (!resolved) {
      return { error: new Error("Informe um email válido ou um número de telefone.") };
    }
    const { error } = await supabase.auth.signUp({
      email: resolved.email,
      password,
      options: {
        data: {
          nome,
          ...(resolved.kind === "phone" ? { phone: resolved.phone } : {}),
        },
        emailRedirectTo: window.location.origin,
      },
    });
    return { error: error as Error | null };
  };

  const signIn = async (identifier: string, password: string) => {
    const resolved = resolveIdentifier(identifier);
    if (!resolved) {
      return { error: new Error("Informe um email válido ou um número de telefone.") };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: resolved.email,
      password,
    });
    return { error: error as Error | null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, role, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};
