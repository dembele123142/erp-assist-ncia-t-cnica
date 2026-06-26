'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'
import type { Cliente } from '@/lib/types'

interface Props {
  clienteSelecionado: Cliente | null
  onSelecionar: (c: Cliente | null) => void
}

export default function BuscaCliente({ clienteSelecionado, onSelecionar }: Props) {
  const { user } = useAuth()
  const [busca, setBusca] = useState('')
  const [resultados, setResultados] = useState<Cliente[]>([])
  const [buscando, setBuscando] = useState(false)
  const [modoNovo, setModoNovo] = useState(false)
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [email, setEmail] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  async function buscarClientes(texto: string) {
    setBusca(texto)
    if (texto.length < 2) { setResultados([]); return }
    setBuscando(true)
    const { data } = await supabase
      .from('clientes')
      .select('*')
      .or(`nome.ilike.%${texto}%,telefone.ilike.%${texto}%`)
      .limit(5)
    setResultados((data as Cliente[]) ?? [])
    setBuscando(false)
  }

  function selecionar(c: Cliente) {
    onSelecionar(c)
    setBusca('')
    setResultados([])
  }

  async function cadastrarNovo() {
    if (!nome.trim() || !user) return
    setErro('')
    setSalvando(true)
    const { data, error } = await supabase
      .from('clientes')
      .insert({
        organization_id: user.organization_id,
        nome: nome.trim(),
        telefone: telefone.trim() || null,
        email: email.trim() || null,
      })
      .select()
      .single()

    if (error) {
      setErro('Erro ao cadastrar: ' + error.message)
      setSalvando(false)
      return
    }

    if (data) {
      onSelecionar(data as Cliente)
      setModoNovo(false)
      setNome('')
      setTelefone('')
      setEmail('')
    }
    setSalvando(false)
  }

  if (clienteSelecionado) {
    return (
      <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg px-4 py-3">
        <div>
          <div className="font-medium text-blue-800">{clienteSelecionado.nome}</div>
          {clienteSelecionado.telefone && <div className="text-sm text-blue-600">{clienteSelecionado.telefone}</div>}
        </div>
        <button
          onClick={() => onSelecionar(null)}
          className="text-blue-400 hover:text-blue-600 text-sm"
        >
          Trocar
        </button>
      </div>
    )
  }

  if (modoNovo) {
    return (
      <div className="space-y-3">
        {erro && <p className="text-sm text-red-600">{erro}</p>}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
            <input
              type="text"
              value={nome}
              onChange={e => setNome(e.target.value)}
              placeholder="Nome do cliente"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
            <input
              type="text"
              value={telefone}
              onChange={e => setTelefone(e.target.value)}
              placeholder="(11) 99999-9999"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="email@exemplo.com"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2">
          <button
            onClick={cadastrarNovo}
            disabled={salvando || !nome.trim()}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            {salvando ? 'Salvando...' : 'Cadastrar cliente'}
          </button>
          <button
            onClick={() => { setModoNovo(false); setErro('') }}
            className="border border-gray-300 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={busca}
        onChange={e => buscarClientes(e.target.value)}
        placeholder="Digite o nome ou telefone do cliente..."
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {buscando && (
        <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 z-10 px-4 py-3 text-sm text-gray-400">
          Buscando...
        </div>
      )}

      {!buscando && resultados.length > 0 && (
        <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 z-10">
          {resultados.map(c => (
            <button
              key={c.id}
              onClick={() => selecionar(c)}
              className="w-full text-left px-4 py-3 hover:bg-gray-50 border-b border-gray-100 last:border-0"
            >
              <div className="font-medium text-sm">{c.nome}</div>
              {c.telefone && <div className="text-xs text-gray-500">{c.telefone}</div>}
            </button>
          ))}
        </div>
      )}

      {busca.length >= 2 && !buscando && resultados.length === 0 && (
        <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 z-10 px-4 py-3">
          <p className="text-sm text-gray-500 mb-2">Nenhum cliente encontrado.</p>
          <button
            onClick={() => { setModoNovo(true); setBusca(''); setNome(busca) }}
            className="text-blue-600 text-sm hover:underline"
          >
            + Cadastrar "{busca}" como novo cliente
          </button>
        </div>
      )}

      <p className="text-xs text-gray-400 mt-2">
        Não encontrou?{' '}
        <button onClick={() => setModoNovo(true)} className="text-blue-600 hover:underline">
          Cadastrar novo cliente
        </button>
      </p>
    </div>
  )
}
