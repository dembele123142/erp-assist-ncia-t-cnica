'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'

export default function NovoCliente() {
  const router = useRouter()
  const { user } = useAuth()
  const [form, setForm] = useState({ nome: '', telefone: '', email: '', cpf: '', endereco: '' })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  function set(campo: string, valor: string) {
    setForm(f => ({ ...f, [campo]: valor }))
  }

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setErro('')
    setSalvando(true)

    const { error } = await supabase.from('clientes').insert({
      organization_id: user.organization_id,
      nome: form.nome.trim(),
      telefone: form.telefone.trim() || null,
      email: form.email.trim() || null,
      cpf: form.cpf.trim() || null,
      endereco: form.endereco.trim() || null,
    })

    if (error) {
      setErro('Erro ao cadastrar cliente: ' + error.message)
      setSalvando(false)
      return
    }

    router.push('/clientes')
  }

  return (
    <div className="max-w-xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/clientes" className="text-gray-400 hover:text-gray-600 text-sm">← Voltar</Link>
        <h1 className="text-2xl font-bold text-gray-800">Novo Cliente</h1>
      </div>

      {erro && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 text-sm">{erro}</div>
      )}

      <form onSubmit={salvar} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
          <input
            type="text" required value={form.nome} onChange={e => set('nome', e.target.value)}
            placeholder="Nome completo"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
          <input
            type="text" value={form.telefone} onChange={e => set('telefone', e.target.value)}
            placeholder="(11) 99999-9999"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email" value={form.email} onChange={e => set('email', e.target.value)}
            placeholder="cliente@email.com"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">CPF</label>
          <input
            type="text" value={form.cpf} onChange={e => set('cpf', e.target.value)}
            placeholder="000.000.000-00"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Endereço</label>
          <input
            type="text" value={form.endereco} onChange={e => set('endereco', e.target.value)}
            placeholder="Rua, número, bairro..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="submit" disabled={salvando}
            className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 text-sm"
          >
            {salvando ? 'Salvando...' : 'Cadastrar Cliente'}
          </button>
          <Link href="/clientes"
            className="flex-1 text-center border border-gray-300 text-gray-600 py-2.5 rounded-lg hover:bg-gray-50 text-sm">
            Cancelar
          </Link>
        </div>
      </form>
    </div>
  )
}
