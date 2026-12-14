// Who is logged in, their profile, and what happens on sign-in / sign-out.
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { supabase, cloudEnabled } from '../lib/supabase.js'
import { loadProfile, pullAll, importLocal, startSync, flushPending, clearPending } from '../lib/cloud.js'
import { getOwner, hasGuestData, clearLocal, setOwner } from '../lib/storage.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

// Friendly messages for Supabase errors.
export function authMessage(error) {
  const m = (error?.message || '').toLowerCase()
  if (m.includes('invalid login')) return 'Email or password is incorrect.'
  if (m.includes('already registered') || m.includes('already been registered')) return 'An account with this email already exists. Try logging in.'
  if (m.includes('password should be')) return 'Please choose a longer password (at least 8 characters).'
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Please wait a minute and try again.'
  if (m.includes('fetch') || m.includes('network')) return 'Could not reach the server. Check your internet connection.'
  if (m.includes('same password') || m.includes('different from the old')) return 'Your new password must be different from the old one.'
  return error?.message || 'Something went wrong. Please try again.'
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(cloudEnabled)
  const [needsImport, setNeedsImport] = useState(false)
  const [recovery, setRecovery] = useState(false) // opened from a password-reset email
  const [syncStatus, setSyncStatus] = useState('idle')
  const [dataVersion, setDataVersion] = useState(0) // bump to make pages re-read storage
  const stopSync = useRef(null)
  const handledUser = useRef(null)

  const refreshData = () => setDataVersion((v) => v + 1)

  const beginSession = useCallback(async (u) => {
    if (handledUser.current === u.id) return
    handledUser.current = u.id
    setLoading(true) // pages wait until the account's data is in place
    setUser(u)
    try {
      setProfile(await loadProfile(u.id))
      if (getOwner() !== u.id && hasGuestData()) {
        setNeedsImport(true) // ask before touching anything
      } else {
        if (getOwner() === u.id) await flushPending(u.id) // changes saved just before the last reload
        else clearPending()
        await pullAll(u.id)
        stopSync.current = startSync(u.id, setSyncStatus)
        refreshData()
      }
    } catch {
      setSyncStatus('error')
    } finally {
      setLoading(false)
    }
  }, [])

  const endSession = useCallback(() => {
    stopSync.current?.(); stopSync.current = null
    handledUser.current = null
    setUser(null); setProfile(null); setNeedsImport(false); setSyncStatus('idle')
    refreshData()
  }, [])

  useEffect(() => {
    if (!cloudEnabled) return
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) beginSession(data.session.user)
      else setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      if (session?.user) beginSession(session.user)
      if (event === 'SIGNED_OUT') endSession()
    })
    return () => sub.subscription.unsubscribe()
  }, [beginSession, endSession])

  // The guest-data question after sign-up / login.
  async function resolveImport(doImport) {
    const u = user
    if (doImport) await importLocal(u.id)
    clearLocal()
    await pullAll(u.id)
    setOwner(u.id)
    stopSync.current = startSync(u.id, setSyncStatus)
    setNeedsImport(false)
    refreshData()
  }

  async function signOut() {
    await supabase.auth.signOut()
    clearLocal() // the next person on this browser starts fresh
    endSession()
  }

  const value = {
    cloudEnabled, user, profile, setProfile, loading, needsImport, resolveImport,
    recovery, setRecovery, syncStatus, dataVersion, signOut,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
