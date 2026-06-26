'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

export default function Cadastro() {
  const router = useRouter()
  const [nomeEmpresa, setNomeEmpresa] = useState('')

  const [nomeUsuario, setNomeUsuario] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [carregando, setCarregando] = useState(false)

  async function cadastrar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')

    if (senha.length < 6) {
      setErro('A senha deve ter pelo menos 6 caracteres.')
      return
    }

    setCarregando(true)

    // 1. Criar usuário no Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password: senha,
    })

    if (authError || !authData.user) {
      setErro(authError?.message ?? 'Erro ao criar conta.')
      setCarregando(false)
      return
    }

    // 2. Criar organização (gera IDs no cliente para evitar problema de RLS no select)
    const orgId = crypto.randomUUID()
    const userId = crypto.randomUUID()

    const { error: orgError } = await supabase
      .from('organizations')
      .insert({ id: orgId, nome: nomeEmpresa, email })

    if (orgError) {
      setErro('Erro ao criar organização: ' + orgError.message)
      setCarregando(false)
      return
    }

    // 3. Criar usuário na nossa tabela
    const { error: userError } = await supabase
      .from('users')
      .insert({ id: userId, organization_id: orgId, nome: nomeUsuario, email, papel: 'admin' })

    if (userError) {
      setErro('Erro ao criar usuário: ' + userError.message)
      setCarregando(false)
      return
    }

    // 4. Vincular auth_id ao user
    await supabase.from('auth_users').insert({
      auth_id: authData.user.id,
      user_id: userId,
    })

    router.push('/ordens-servico')
  }

  return (
    <div className="bg-gray-800 rounded-2xl p-8 shadow-xl">
      <h2 className="text-xl font-bold text-white mb-2">Cadastrar minha assistência</h2>
      <p className="text-gray-400 text-sm mb-6">Crie sua conta gratuitamente em segundos</p>

      {erro && (
        <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded-lg mb-4 text-sm">
          {erro}
        </div>
      )}

      <form onSubmit={cadastrar} className="space-y-4">
        <div>
          <label className="block text-sm text-gray-400 mb-1">Nome da assistência técnica *</label>
          <input
            type="text"
            value={nomeEmpresa}
            onChange={e => setNomeEmpresa(e.target.value)}
            required
            placeholder="Ex: TechFix Celulares"
            className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Seu nome *</label>
          <input
            type="text"
            value={nomeUsuario}
            onChange={e => setNomeUsuario(e.target.value)}
            required
            placeholder="Seu nome completo"
            className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Email *</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            placeholder="seu@email.com"
            className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-400 mb-1">Senha *</label>
          <input
            type="password"
            value={senha}
            onChange={e => setSenha(e.target.value)}
            required
            placeholder="Mínimo 6 caracteres"
            className="w-full bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={carregando}
          className="w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {carregando ? 'Criando conta...' : 'Criar conta gratuita'}
        </button>
      </form>

      <p className="text-center text-gray-400 text-sm mt-6">
        Já tem conta?{' '}
        <Link href="/login" className="text-blue-400 hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  )
}
