import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "admin" | "editor" | "viewer";

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadRoles = async (uid: string | null) => {
      if (!uid) {
        if (!cancelled) {
          setRoles([]);
          setLoading(false);
        }
        return;
      }

      try {
        const { data, error } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", uid);

        if (error) throw error;
        if (!cancelled) setRoles((data ?? []).map((r: { role: string }) => r.role.toLowerCase().trim() as Role));
      } catch (error) {
        // A customer account does not need a staff role. If the role lookup
        // is unavailable, keep the user signed in as a regular customer.
        console.error("Erro ao carregar permissões do usuário:", error);
        if (!cancelled) setRoles([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    supabase.auth.getSession().then(({ data, error }) => {
      if (cancelled) return;
      if (error) console.error("Erro ao recuperar sessão:", error);
      setSession(data.session);
      setUser(data.session?.user ?? null);
      void loadRoles(data.session?.user.id ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_ev, s) => {
      setSession(s);
      setUser(s?.user ?? null);
      setLoading(true);

      // Do not call Supabase queries directly inside onAuthStateChange.
      // Deferring avoids holding the auth lock while querying user_roles.
      window.setTimeout(() => {
        if (!cancelled) void loadRoles(s?.user.id ?? null);
      }, 0);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const isAdmin = roles.includes("admin");
  const isEditor = roles.includes("editor");
  const isStaff = isAdmin || isEditor;
  return { session, user, roles, isAdmin, isEditor, isStaff, loading };
}

export async function signOut() {
  await supabase.auth.signOut();
}
