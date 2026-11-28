import { useEffect, useState } from 'react'
import { supabase, isSupabaseConfigured } from '../lib/supabase'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileError, setProfileError] = useState(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) {
      return undefined
    }

    let isMounted = true
    let profileRequest = 0
    let activeUserId = null

    const fetchProfile = async (userId, requestId) => {
      if (!userId) {
        if (isMounted && requestId === profileRequest) {
          setProfile(null)
          setProfileError(null)
          setLoading(false)
        }
        return
      }

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, full_name, role, created_at')
          .eq('id', userId)
          .maybeSingle()

        if (!isMounted || requestId !== profileRequest) return

        if (error) {
          setProfile(null)
          setProfileError(error.message || 'Unable to load your admin profile.')
        } else {
          setProfile(data)
          setProfileError(null)
        }
      } catch (error) {
        if (!isMounted || requestId !== profileRequest) return
        setProfile(null)
        setProfileError(
          error instanceof Error ? error.message : 'Unable to load your admin profile.'
        )
      } finally {
        if (isMounted && requestId === profileRequest) setLoading(false)
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return
      setSession(nextSession)

      const userId = nextSession?.user?.id ?? null
      if (activeUserId !== userId) {
        activeUserId = userId
        setProfile(null)
      }

      const requestId = ++profileRequest
      setLoading(true)
      setProfileError(null)

      // Auth events are awaited by Supabase; defer database work until this callback returns.
      setTimeout(() => {
        if (isMounted) void fetchProfile(userId, requestId)
      }, 0)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  const signIn = async (email, password) => {
    if (!supabase) {
      return {
        error: new Error('Supabase is not configured. Check your .env file.'),
      }
    }
    return supabase.auth.signInWithPassword({ email, password })
  }

  const signOut = async () => {
    if (!supabase) return { error: null }
    const result = await supabase.auth.signOut()
    setSession(null)
    setProfile(null)
    return result
  }

  const value = {
    isConfigured: isSupabaseConfigured,
    session,
    user: session?.user ?? null,
    profile,
    role: profile?.role ?? null,
    profileError,
    loading,
    signIn,
    signOut,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
