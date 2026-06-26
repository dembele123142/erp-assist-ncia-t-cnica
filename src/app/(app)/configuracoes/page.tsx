'use client'

import { useState } from 'react'
import { useAuth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export default function Configuracoes() {
  const { user } = useAuth()
  const [editandoNome, setEditandoNome] = useState(false)
  const [novoNome, setNovoNome] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [mensagem, setMensagem] = useState('')

  async function salvarNomeEmpresa() {
    if (!novoNome.trim() || !user) return
    setSalvando(true)
    const { error } = await supabase
      .from('organizations')
      .update({ nome: novoNome.trim() })
      .eq('id', user.organization_id)

    if (error) {
      setMensagem('Erro ao salvar: ' + error.message)
    } else {
      setMensagem('Nome atualizado! Recarregue a página para ver o novo nome.')
      setEditandoNome(false)
    }
    setSalvando(false)
  }

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Configurações</h1>

      {mensagem && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
          {mensagem}
        </div>
      )}

      {/* Dados da empresa */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Empresa</h2>
        <div>
          <div className="text-gray-400 text-xs uppercase mb-1">Nome da assistência</div>
          {editandoNome ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={novoNome}
                onChange={e => setNovoNome(e.target.value)}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Nome da empresa"
                autoFocus
              />
              <button
                onClick={salvarNomeEmpresa}
                disabled={salvando}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {salvando ? 'Salvando...' : 'Salvar'}
              </button>
              <button
                onClick={() => setEditandoNome(false)}
                className="border border-gray-300 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <span className="font-medium text-gray-800">{user?.organization_nome}</span>
              <button
                onClick={() => { setNovoNome(user?.organization_nome ?? ''); setEditandoNome(true); setMensagem('') }}
                className="text-blue-600 text-xs hover:underline"
              >
                Editar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Dados do usuário */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-semibold text-gray-700">Minha conta</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-gray-400 text-xs uppercase mb-1">Nome</div>
            <div className="font-medium text-gray-800">{user?.nome}</div>
          </div>
          <div>
            <div className="text-gray-400 text-xs uppercase mb-1">Email</div>
            <div className="font-medium text-gray-800">{user?.email}</div>
          </div>
          <div>
            <div className="text-gray-400 text-xs uppercase mb-1">Papel</div>
            <div className="capitalize font-medium text-gray-800">{user?.papel}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
