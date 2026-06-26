'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import Link from 'next/link'
import { STATUS_LABELS, STATUS_CORES, type OrdemServico } from '@/lib/types'

interface ResumoFinanceiro {
  total_entradas: number
  total_saidas: number
  saldo: number
}

export default function Dashboard() {
  const [osAbertas, setOsAbertas] = useState(0)
  const [osConcluidas, setOsConcluidas] = useState(0)
  const [ultimasOs, setUltimasOs] = useState<OrdemServico[]>([])
  const [financeiro, setFinanceiro] = useState<ResumoFinanceiro>({ total_entradas: 0, total_saidas: 0, saldo: 0 })
  const [estoqueBaixo, setEstoqueBaixo] = useState(0)

  useEffect(() => {
    carregarDados()
  }, [])

  async function carregarDados() {
    const hoje = new Date().toISOString().split('T')[0]

    const [{ count: abertas }, { count: concluidas }, { data: ultimas }, { data: caixa }, { count: baixo }] =
      await Promise.all([
        supabase.from('ordens_servico').select('*', { count: 'exact', head: true })
          .in('status', ['aberta', 'em_andamento', 'aguardando_peca', 'aguardando_aprovacao']),
        supabase.from('ordens_servico').select('*', { count: 'exact', head: true })
          .eq('status', 'concluida').gte('criado_em', hoje),
        supabase.from('v_ordens_servico').select('*').order('criado_em', { ascending: false }).limit(10),
        supabase.from('caixa').select('tipo, valor').eq('data_movimento', hoje),
        supabase.from('pecas').select('*', { count: 'exact', head: true }).lte('quantidade', 2),
      ])

    setOsAbertas(abertas ?? 0)
    setOsConcluidas(concluidas ?? 0)
    setUltimasOs((ultimas as OrdemServico[]) ?? [])
    setEstoqueBaixo(baixo ?? 0)

    if (caixa) {
      const entradas = caixa.filter(m => m.tipo === 'entrada').reduce((s, m) => s + m.valor, 0)
      const saidas = caixa.filter(m => m.tipo === 'saida').reduce((s, m) => s + m.valor, 0)
      setFinanceiro({ total_entradas: entradas, total_saidas: saidas, saldo: entradas - saidas })
    }
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <Link href="/ordens-servico/nova"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium">
          + Nova OS
        </Link>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card titulo="OS em aberto" valor={String(osAbertas)} cor="blue" icon="🔧" />
        <Card titulo="Concluídas hoje" valor={String(osConcluidas)} cor="green" icon="✅" />
        <Card titulo="Entradas hoje" valor={fmt(financeiro.total_entradas)} cor="green" icon="💵" />
        <Card titulo="Saídas hoje" valor={fmt(financeiro.total_saidas)} cor="red" icon="💸" />
      </div>

      {estoqueBaixo > 0 && (
        <div className="bg-orange-50 border border-orange-200 text-orange-800 px-4 py-3 rounded-lg mb-6 flex items-center gap-2">
          ⚠️ <strong>{estoqueBaixo} peça(s)</strong> com estoque abaixo do mínimo.
          <Link href="/estoque" className="underline ml-1">Ver estoque</Link>
        </div>
      )}

      {/* Últimas OS */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-700">Últimas Ordens de Serviço</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">OS</th>
                <th className="px-4 py-3 text-left">Cliente</th>
                <th className="px-4 py-3 text-left">Aparelho</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {ultimasOs.map((os) => (
                <tr key={os.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/ordens-servico/${os.id}`} className="text-blue-600 font-medium">
                      #{os.numero}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{os.cliente_nome}</td>
                  <td className="px-4 py-3">{os.aparelho_marca} {os.aparelho_modelo}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_CORES[os.status]}`}>
                      {STATUS_LABELS[os.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-medium">{fmt(os.valor_total)}</td>
                </tr>
              ))}
              {ultimasOs.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                    Nenhuma OS encontrada. <Link href="/ordens-servico/nova" className="text-blue-600">Criar primeira OS</Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Card({ titulo, valor, cor, icon }: { titulo: string; valor: string; cor: string; icon: string }) {
  const cores: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    green: 'bg-green-50 border-green-200 text-green-700',
    red: 'bg-red-50 border-red-200 text-red-700',
  }
  return (
    <div className={`rounded-xl border p-4 ${cores[cor]}`}>
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-2xl font-bold">{valor}</div>
      <div className="text-sm mt-1 opacity-75">{titulo}</div>
    </div>
  )
}
