'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'
import { type MovimentoCaixa } from '@/lib/types'

export default function Caixa() {
  const { user } = useAuth()
  const [movimentos, setMovimentos] = useState<MovimentoCaixa[]>([])
  const [data, setData] = useState(new Date().toISOString().split('T')[0])
  const [carregando, setCarregando] = useState(true)
  const [modalAberto, setModalAberto] = useState(false)
  const [form, setForm] = useState({ tipo: 'entrada', categoria: '', descricao: '', valor: '', forma_pagamento: '' })
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => { carregar() }, [data])

  async function carregar() {
    setCarregando(true)
    const { data: mov } = await supabase
      .from('caixa')
      .select('*')
      .eq('data_movimento', data)
      .order('criado_em', { ascending: false })
    setMovimentos((mov as MovimentoCaixa[]) ?? [])
    setCarregando(false)
  }

  async function salvarLancamento() {
    if (!form.categoria.trim() || !form.descricao.trim() || !form.valor || !user) return
    setErro('')
    const valor = parseFloat(form.valor.replace(',', '.'))
    if (isNaN(valor) || valor <= 0) { setErro('Valor inválido.'); return }

    setSalvando(true)
    const { error } = await supabase.from('caixa').insert({
      organization_id: user.organization_id,
      tipo: form.tipo,
      categoria: form.categoria.trim(),
      descricao: form.descricao.trim(),
      valor,
      forma_pagamento: form.forma_pagamento || null,
      data_movimento: data,
    })

    if (error) {
      setErro('Erro ao salvar: ' + error.message)
      setSalvando(false)
      return
    }

    setModalAberto(false)
    setForm({ tipo: 'entrada', categoria: '', descricao: '', valor: '', forma_pagamento: '' })
    await carregar()
    setSalvando(false)
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  const entradas = movimentos.filter(m => m.tipo === 'entrada').reduce((s, m) => s + m.valor, 0)
  const saidas = movimentos.filter(m => m.tipo === 'saida').reduce((s, m) => s + m.valor, 0)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Caixa</h1>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={data}
            onChange={e => setData(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
          <button
            onClick={() => { setErro(''); setModalAberto(true) }}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium"
          >
            + Lançamento
          </button>
        </div>
      </div>

      {/* Resumo */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <div className="text-green-600 text-sm font-medium">Entradas</div>
          <div className="text-2xl font-bold text-green-700">{fmt(entradas)}</div>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="text-red-600 text-sm font-medium">Saídas</div>
          <div className="text-2xl font-bold text-red-700">{fmt(saidas)}</div>
        </div>
        <div className={`border rounded-xl p-4 ${entradas - saidas >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-orange-50 border-orange-200'}`}>
          <div className="text-sm font-medium text-gray-600">Saldo do dia</div>
          <div className={`text-2xl font-bold ${entradas - saidas >= 0 ? 'text-blue-700' : 'text-orange-700'}`}>
            {fmt(entradas - saidas)}
          </div>
        </div>
      </div>

      {/* Lançamentos */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Tipo</th>
              <th className="px-4 py-3 text-left">Descrição</th>
              <th className="px-4 py-3 text-left">Categoria</th>
              <th className="px-4 py-3 text-left">Pagamento</th>
              <th className="px-4 py-3 text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {carregando ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
            ) : movimentos.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                Nenhum lançamento nesta data. Clique em "+ Lançamento" para adicionar.
              </td></tr>
            ) : movimentos.map((m) => (
              <tr key={m.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    m.tipo === 'entrada' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {m.tipo === 'entrada' ? '↑ Entrada' : '↓ Saída'}
                  </span>
                </td>
                <td className="px-4 py-3">{m.descricao}</td>
                <td className="px-4 py-3 text-gray-500">{m.categoria}</td>
                <td className="px-4 py-3 text-gray-500 capitalize">{m.forma_pagamento ?? '—'}</td>
                <td className={`px-4 py-3 text-right font-bold ${
                  m.tipo === 'entrada' ? 'text-green-600' : 'text-red-600'
                }`}>
                  {m.tipo === 'entrada' ? '+' : '-'}{fmt(m.valor)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal novo lançamento */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">Novo Lançamento</h2>

            {erro && <p className="text-sm text-red-600 mb-3">{erro}</p>}

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tipo *</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setForm(f => ({ ...f, tipo: 'entrada' }))}
                    className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                      form.tipo === 'entrada'
                        ? 'bg-green-600 text-white border-green-600'
                        : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    ↑ Entrada
                  </button>
                  <button
                    onClick={() => setForm(f => ({ ...f, tipo: 'saida' }))}
                    className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                      form.tipo === 'saida'
                        ? 'bg-red-600 text-white border-red-600'
                        : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    ↓ Saída
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Categoria *</label>
                <input
                  type="text"
                  value={form.categoria}
                  onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}
                  placeholder="Ex: Aluguel, Material, Serviço..."
                  list="categorias-list"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <datalist id="categorias-list">
                  <option value="Serviço" />
                  <option value="Peça" />
                  <option value="Aluguel" />
                  <option value="Material" />
                  <option value="Salário" />
                  <option value="Outros" />
                </datalist>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição *</label>
                <input
                  type="text"
                  value={form.descricao}
                  onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))}
                  placeholder="Descreva o lançamento"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Valor *</label>
                  <input
                    type="text"
                    value={form.valor}
                    onChange={e => setForm(f => ({ ...f, valor: e.target.value }))}
                    placeholder="0,00"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Forma de pagamento</label>
                  <select
                    value={form.forma_pagamento}
                    onChange={e => setForm(f => ({ ...f, forma_pagamento: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">—</option>
                    <option value="dinheiro">Dinheiro</option>
                    <option value="pix">Pix</option>
                    <option value="debito">Débito</option>
                    <option value="credito">Crédito</option>
                    <option value="transferencia">Transferência</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button
                onClick={salvarLancamento}
                disabled={salvando || !form.categoria.trim() || !form.descricao.trim() || !form.valor}
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 text-sm"
              >
                {salvando ? 'Salvando...' : 'Registrar'}
              </button>
              <button
                onClick={() => setModalAberto(false)}
                className="flex-1 border border-gray-300 text-gray-600 py-2.5 rounded-lg hover:bg-gray-50 text-sm"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
