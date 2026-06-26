'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { User as SupabaseUser } from '@supabase/supabase-js'

interface OrgUser {
  id: string
  nome: string
  email: string
  papel: 'admin' | 'tecnico' | 'caixa'
  organization_id: string
  organization_nome: string
}

interface AuthContextType {
  user: OrgUser | null
  loading: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  signOut: async () => {},
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<OrgUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) carregarUsuario(session.user)
      else setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) carregarUsuario(session.user)
      else { setUser(null); setLoading(false) }
    })

    return () => subscription.unsubscribe()
  }, [])

  async function carregarUsuario(authUser: SupabaseUser) {
    try {
      const { data, error } = await Promise.race([
        supabase
          .from('auth_users')
          .select('user_id, users(id, nome, email, papel, organization_id, organizations(nome))')
          .eq('auth_id', authUser.id)
          .maybeSingle(),
        new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 8000)),
      ])

      if (error) {
        console.error('Erro ao carregar usuário:', error)
        setLoading(false)
        return
      }

      if (data?.users) {
        const u = data.users as any
        setUser({
          id: u.id,
          nome: u.nome,
          email: u.email,
          papel: u.papel,
          organization_id: u.organization_id,
          organization_nome: u.organizations?.nome ?? '',
        })
      }
    } catch (e) {
      console.error('Falha ao carregar usuário:', e)
    } finally {
      setLoading(false)
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
