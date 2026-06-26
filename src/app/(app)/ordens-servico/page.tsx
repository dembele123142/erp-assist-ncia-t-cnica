'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { STATUS_LABELS, STATUS_CORES, type OrdemServico, type StatusOS } from '@/lib/types'

const TODOS_STATUS: StatusOS[] = [
  'aberta', 'em_andamento', 'aguardando_peca',
  'aguardando_aprovacao', 'aprovada', 'concluida', 'entregue', 'cancelada'
]

export default function OrdensServico() {
  const [ordens, setOrdens] = useState<OrdemServico[]>([])
  const [busca, setBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<StatusOS | 'todos'>('todos')
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    carregar()
  }, [filtroStatus])

  async function carregar() {
    setCarregando(true)
    let query = supabase.from('v_ordens_servico').select('*').order('criado_em', { ascending: false })
    if (filtroStatus !== 'todos') query = query.eq('status', filtroStatus)
    const { data } = await query
    setOrdens((data as OrdemServico[]) ?? [])
    setCarregando(false)
  }

  const ordensFiltradas = ordens.filter(os =>
    busca === '' ||
    os.cliente_nome?.toLowerCase().includes(busca.toLowerCase()) ||
    os.aparelho_marca?.toLowerCase().includes(busca.toLowerCase()) ||
    os.aparelho_modelo?.toLowerCase().includes(busca.toLowerCase()) ||
    String(os.numero).includes(busca)
  )

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  const fmtData = (d: string) => new Date(d).toLocaleDateString('pt-BR')

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Ordens de Serviço</h1>
        <Link href="/ordens-servico/nova"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium">
          + Nova OS
        </Link>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 mb-4 flex-wrap">
        <input
          type="text"
          placeholder="Buscar por cliente, aparelho ou número..."
          value={busca}
          onChange={e => setBusca(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 min-w-48"
        />
        <select
          value={filtroStatus}
          onChange={e => setFiltroStatus(e.target.value as StatusOS | 'todos')}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="todos">Todos os status</option>
          {TODOS_STATUS.map(s => (
            <option key={s} value={s}>{STATUS_LABELS[s]}</option>
          ))}
        </select>
      </div>

      {/* Tabela */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
            <tr>
              <th className="px-4 py-3 text-left">OS</th>
              <th className="px-4 py-3 text-left">Cliente</th>
              <th className="px-4 py-3 text-left">Aparelho</th>
              <th className="px-4 py-3 text-left">Defeito</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Data</th>
              <th className="px-4 py-3 text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {carregando ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
            ) : ordensFiltradas.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Nenhuma OS encontrada</td></tr>
            ) : ordensFiltradas.map((os) => (
              <tr key={os.id} className="hover:bg-gray-50">
                <td className="px-4 py-3">
                  <Link href={`/ordens-servico/${os.id}`} className="text-blue-600 font-bold">
                    #{os.numero}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium">{os.cliente_nome}</div>
                  <div className="text-gray-400 text-xs">{os.cliente_telefone}</div>
                </td>
                <td className="px-4 py-3">{os.aparelho_marca} {os.aparelho_modelo}</td>
                <td className="px-4 py-3 max-w-40 truncate text-gray-600">{os.defeito_relatado}</td>
                <td className="px-4 py-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_CORES[os.status]}`}>
                    {STATUS_LABELS[os.status]}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500">{fmtData(os.criado_em)}</td>
                <td className="px-4 py-3 text-right font-medium">{fmt(os.valor_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
