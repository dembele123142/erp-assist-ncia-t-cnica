'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'
import { type Peca } from '@/lib/types'

export default function Estoque() {
  const { user } = useAuth()
  const [pecas, setPecas] = useState<Peca[]>([])
  const [busca, setBusca] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [modalAberto, setModalAberto] = useState(false)
  const [editando, setEditando] = useState<Peca | null>(null)
  const [form, setForm] = useState({ nome: '', descricao: '', quantidade: '', quantidade_minima: '2', preco_custo: '', preco_venda: '' })
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => { carregar() }, [])

  async function carregar() {
    const { data } = await supabase.from('pecas').select('*').order('nome')
    setPecas((data as Peca[]) ?? [])
    setCarregando(false)
  }

  function abrirNova() {
    setEditando(null)
    setForm({ nome: '', descricao: '', quantidade: '0', quantidade_minima: '2', preco_custo: '', preco_venda: '' })
    setErro('')
    setModalAberto(true)
  }

  function abrirEditar(p: Peca) {
    setEditando(p)
    setForm({
      nome: p.nome,
      descricao: p.descricao ?? '',
      quantidade: String(p.quantidade),
      quantidade_minima: String(p.quantidade_minima),
      preco_custo: String(p.preco_custo),
      preco_venda: String(p.preco_venda),
    })
    setErro('')
    setModalAberto(true)
  }

  async function salvar() {
    if (!form.nome.trim() || !user) return
    setErro('')
    setSalvando(true)

    const payload = {
      nome: form.nome.trim(),
      descricao: form.descricao.trim() || null,
      quantidade: parseInt(form.quantidade) || 0,
      quantidade_minima: parseInt(form.quantidade_minima) || 2,
      preco_custo: parseFloat(form.preco_custo.replace(',', '.')) || 0,
      preco_venda: parseFloat(form.preco_venda.replace(',', '.')) || 0,
    }

    let error
    if (editando) {
      ({ error } = await supabase.from('pecas').update(payload).eq('id', editando.id))
    } else {
      ({ error } = await supabase.from('pecas').insert({ ...payload, organization_id: user.organization_id }))
    }

    if (error) {
      setErro('Erro ao salvar: ' + error.message)
      setSalvando(false)
      return
    }

    setModalAberto(false)
    await carregar()
    setSalvando(false)
  }

  async function excluir(p: Peca) {
    if (!confirm(`Excluir "${p.nome}"?`)) return
    await supabase.from('pecas').delete().eq('id', p.id)
    await carregar()
  }

  const filtradas = pecas.filter(p =>
    busca === '' || p.nome.toLowerCase().includes(busca.toLowerCase())
  )

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Estoque de Peças</h1>
        <button
          onClick={abrirNova}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium"
        >
          + Nova Peça
        </button>
      </div>

      <input
        type="text"
        placeholder="Buscar peça..."
        value={busca}
        onChange={e => setBusca(e.target.value)}
        className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-full mb-4"
      />

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr>
              <th className="px-4 py-3 text-left">Peça</th>
              <th className="px-4 py-3 text-center">Qtd</th>
              <th className="px-4 py-3 text-center">Mínimo</th>
              <th className="px-4 py-3 text-right">Custo</th>
              <th className="px-4 py-3 text-right">Venda</th>
              <th className="px-4 py-3 text-center">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {carregando ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
            ) : filtradas.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                {busca ? 'Nenhuma peça encontrada.' : 'Nenhuma peça cadastrada. Clique em "+ Nova Peça".'}
              </td></tr>
            ) : filtradas.map((p) => {
              const baixo = p.quantidade <= p.quantidade_minima
              return (
                <tr key={p.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="font-medium">{p.nome}</div>
                    {p.descricao && <div className="text-xs text-gray-400">{p.descricao}</div>}
                  </td>
                  <td className={`px-4 py-3 text-center font-bold ${baixo ? 'text-red-600' : ''}`}>{p.quantidade}</td>
                  <td className="px-4 py-3 text-center text-gray-500">{p.quantidade_minima}</td>
                  <td className="px-4 py-3 text-right text-gray-500">{fmt(p.preco_custo)}</td>
                  <td className="px-4 py-3 text-right font-medium">{fmt(p.preco_venda)}</td>
                  <td className="px-4 py-3 text-center">
                    {baixo ? (
                      <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full font-medium">Estoque baixo</span>
                    ) : (
                      <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium">OK</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => abrirEditar(p)} className="text-blue-600 hover:underline text-xs mr-3">Editar</button>
                    <button onClick={() => excluir(p)} className="text-red-400 hover:text-red-600 text-xs">Excluir</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modalAberto && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-800 mb-4">
              {editando ? 'Editar Peça' : 'Nova Peça'}
            </h2>

            {erro && <p className="text-sm text-red-600 mb-3">{erro}</p>}

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                <input
                  type="text" value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                  placeholder="Ex: Tela Samsung A54"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <input
                  type="text" value={form.descricao} onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))}
                  placeholder="Detalhes adicionais"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantidade</label>
                  <input
                    type="number" min="0" value={form.quantidade} onChange={e => setForm(f => ({ ...f, quantidade: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Qtd mínima</label>
                  <input
                    type="number" min="0" value={form.quantidade_minima} onChange={e => setForm(f => ({ ...f, quantidade_minima: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Preço de custo</label>
                  <input
                    type="text" value={form.preco_custo} onChange={e => setForm(f => ({ ...f, preco_custo: e.target.value }))}
                    placeholder="0,00"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Preço de venda</label>
                  <input
                    type="text" value={form.preco_venda} onChange={e => setForm(f => ({ ...f, preco_venda: e.target.value }))}
                    placeholder="0,00"
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button
                onClick={salvar}
                disabled={salvando || !form.nome.trim()}
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 text-sm"
              >
                {salvando ? 'Salvando...' : 'Salvar'}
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
