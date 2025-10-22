import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { User, Session } from '@supabase/supabase-js';

export type UserRole = 'viewer' | 'task_creator' | 'limited_admin' | 'full_admin';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_approved: boolean;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  hasPermission: (requiredRole: UserRole) => boolean;
  hasSpecificPermission: (permissionKey: string) => boolean;
  reloadPermissions: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const roleHierarchy: Record<UserRole, number> = {
  viewer: 1,
  task_creator: 2,
  limited_admin: 3,
  full_admin: 4,
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [rolePermissions, setRolePermissions] = useState<Map<string, boolean>>(new Map());

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadUserProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadUserProfile(session.user.id);
      } else {
        setProfile(null);
        setRolePermissions(new Map());
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const loadUserProfile = async (userId: string) => {
    try {
      console.log('Loading profile for user ID:', userId);
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error loading user profile:', error);
        throw error;
      }

      console.log('Profile loaded successfully:', data);
      setProfile(data);
      
      // Load role permissions
      if (data?.role) {
        await loadRolePermissions(data.role);
      }
    } catch (error) {
      console.error('Failed to load user profile:', error);
      setProfile(null);
      setRolePermissions(new Map());
    } finally {
      setLoading(false);
    }
  };

  const loadRolePermissions = async (role: UserRole) => {
    try {
      const { data, error } = await supabase
        .from('role_permissions')
        .select('permission_key, is_enabled')
        .eq('role', role);

      if (error) {
        console.warn('Error loading role permissions:', error);
        return;
      }

      const permissionsMap = new Map<string, boolean>();
      data?.forEach(perm => {
        permissionsMap.set(perm.permission_key, perm.is_enabled);
      });
      
      setRolePermissions(permissionsMap);
    } catch (error) {
      console.error('Failed to load role permissions:', error);
    }
  };

  const reloadPermissions = async () => {
    if (profile?.role) {
      await loadRolePermissions(profile.role);
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) throw error;

    // Profile will be created automatically by trigger
    return data;
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    return data;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    setProfile(null);
    setSession(null);
  };

  const hasPermission = (requiredRole: UserRole): boolean => {
    if (!profile || !profile.is_approved) return false;

    const userRoleLevel = roleHierarchy[profile.role];
    const requiredRoleLevel = roleHierarchy[requiredRole];

    return userRoleLevel >= requiredRoleLevel;
  };

  const hasSpecificPermission = (permissionKey: string): boolean => {
    if (!profile || !profile.is_approved) return false;
    
    // Full admins always have all permissions
    if (profile.role === 'full_admin') return true;
    
    // Check specific permission from role_permissions table
    return rolePermissions.get(permissionKey) || false;
  };

  const value = {
    user,
    profile,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    hasPermission,
    hasSpecificPermission,
    reloadPermissions,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
