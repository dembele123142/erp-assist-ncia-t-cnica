'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'
import { STATUS_LABELS, STATUS_CORES, type OrdemServico, type StatusOS } from '@/lib/types'

interface Servico { id: string; descricao: string; valor: number }
interface PecaOS { id: string; peca_id: string; quantidade: number; preco_unitario: number; pecas: { nome: string } }
interface Historico { id: string; status_novo: string; status_anterior?: string; observacao?: string; criado_em: string }

const PROXIMOS_STATUS: Record<StatusOS, StatusOS[]> = {
  aberta: ['em_andamento', 'cancelada'],
  em_andamento: ['aguardando_peca', 'aguardando_aprovacao', 'concluida', 'cancelada'],
  aguardando_peca: ['em_andamento', 'cancelada'],
  aguardando_aprovacao: ['aprovada', 'cancelada'],
  aprovada: ['em_andamento', 'concluida'],
  concluida: ['entregue'],
  entregue: [],
  cancelada: [],
}

export default function DetalheOS() {
  const { id } = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const [os, setOs] = useState<OrdemServico | null>(null)
  const [servicos, setServicos] = useState<Servico[]>([])
  const [pecas, setPecas] = useState<PecaOS[]>([])
  const [historico, setHistorico] = useState<Historico[]>([])
  const [carregando, setCarregando] = useState(true)
  const [novoServico, setNovoServico] = useState('')
  const [novoServicoValor, setNovoServicoValor] = useState('')
  const [adicionando, setAdicionando] = useState(false)
  const [formaPag, setFormaPag] = useState('')
  const [salvandoPag, setSalvandoPag] = useState(false)
  const [mudandoStatus, setMudandoStatus] = useState(false)

  useEffect(() => { carregar() }, [id])

  async function carregar() {
    const [{ data: osData }, { data: srvData }, { data: pecData }, { data: histData }] = await Promise.all([
      supabase.from('v_ordens_servico').select('*').eq('id', id).single(),
      supabase.from('os_servicos').select('*').eq('os_id', id).order('id'),
      supabase.from('os_pecas').select('*, pecas(nome)').eq('os_id', id),
      supabase.from('os_historico').select('*').eq('os_id', id).order('criado_em'),
    ])
    setOs(osData as OrdemServico)
    setServicos((srvData as Servico[]) ?? [])
    setPecas((pecData as PecaOS[]) ?? [])
    setHistorico((histData as Historico[]) ?? [])
    setCarregando(false)
  }

  async function mudarStatus(novoStatus: StatusOS) {
    if (!os || !user || mudandoStatus) return
    setMudandoStatus(true)
    await supabase
      .from('ordens_servico')
      .update({ status: novoStatus, atualizado_em: new Date().toISOString() })
      .eq('id', os.id)
    await supabase.from('os_historico').insert({
      organization_id: user.organization_id,
      os_id: os.id,
      status_anterior: os.status,
      status_novo: novoStatus,
    })
    await carregar()
    setMudandoStatus(false)
  }

  async function adicionarServico() {
    if (!novoServico.trim() || !novoServicoValor || !os || !user) return
    setAdicionando(true)
    const valor = parseFloat(novoServicoValor.replace(',', '.'))
    if (isNaN(valor) || valor <= 0) { setAdicionando(false); return }

    await supabase.from('os_servicos').insert({
      organization_id: user.organization_id,
      os_id: os.id,
      descricao: novoServico.trim(),
      valor,
    })

    const total = servicos.reduce((s, v) => s + v.valor, 0) + valor
    await supabase
      .from('ordens_servico')
      .update({ valor_orcamento: total, valor_total: total })
      .eq('id', os.id)

    setNovoServico('')
    setNovoServicoValor('')
    await carregar()
    setAdicionando(false)
  }

  async function removerServico(srv: Servico) {
    if (!os || !user) return
    await supabase.from('os_servicos').delete().eq('id', srv.id)
    const total = servicos.filter(s => s.id !== srv.id).reduce((s, v) => s + v.valor, 0)
    await supabase.from('ordens_servico').update({ valor_orcamento: total, valor_total: total }).eq('id', os.id)
    await carregar()
  }

  async function registrarPagamento() {
    if (!os || !formaPag || !user) return
    setSalvandoPag(true)
    await supabase
      .from('ordens_servico')
      .update({ pago: true, forma_pagamento: formaPag })
      .eq('id', os.id)
    await supabase.from('caixa').insert({
      organization_id: user.organization_id,
      tipo: 'entrada',
      categoria: 'Serviço',
      descricao: `OS #${os.numero} - ${os.cliente_nome}`,
      valor: os.valor_total,
      forma_pagamento: formaPag,
      os_id: os.id,
      data_movimento: new Date().toISOString().split('T')[0],
    })
    setSalvandoPag(false)
    await carregar()
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
  const fmtData = (d: string) => new Date(d).toLocaleString('pt-BR')

  if (carregando) return <div className="text-center py-20 text-gray-400">Carregando...</div>
  if (!os) return <div className="text-center py-20 text-gray-400">OS não encontrada</div>

  const proximos = PROXIMOS_STATUS[os.status] ?? []

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-gray-600">← Voltar</button>
        <h1 className="text-2xl font-bold text-gray-800">OS #{os.numero}</h1>
        <span className={`px-3 py-1 rounded-full text-sm font-medium ${STATUS_CORES[os.status]}`}>
          {STATUS_LABELS[os.status]}
        </span>
        {os.pago && (
          <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">✓ Pago</span>
        )}
      </div>

      <div className="space-y-4">

        {/* Dados principais */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs text-gray-400 uppercase mb-1">Cliente</div>
            <div className="font-medium">{os.cliente_nome}</div>
            <div className="text-sm text-gray-500">{os.cliente_telefone}</div>
          </div>
          <div>
            <div className="text-xs text-gray-400 uppercase mb-1">Aparelho</div>
            <div className="font-medium">{os.aparelho_marca} {os.aparelho_modelo}</div>
            {os.aparelho_imei && <div className="text-sm text-gray-500">IMEI: {os.aparelho_imei}</div>}
          </div>
          <div>
            <div className="text-xs text-gray-400 uppercase mb-1">Defeito relatado</div>
            <div className="text-sm">{os.defeito_relatado}</div>
          </div>
          {os.senha_aparelho && (
            <div>
              <div className="text-xs text-gray-400 uppercase mb-1">Senha</div>
              <div className="text-sm font-mono bg-gray-50 px-2 py-1 rounded">{os.senha_aparelho}</div>
            </div>
          )}
          {os.acessorios_recebidos && (
            <div>
              <div className="text-xs text-gray-400 uppercase mb-1">Acessórios recebidos</div>
              <div className="text-sm">{os.acessorios_recebidos}</div>
            </div>
          )}
          {os.data_previsao && (
            <div>
              <div className="text-xs text-gray-400 uppercase mb-1">Previsão de entrega</div>
              <div className="text-sm">{new Date(os.data_previsao + 'T00:00:00').toLocaleDateString('pt-BR')}</div>
            </div>
          )}
          {os.observacoes && (
            <div className="col-span-2">
              <div className="text-xs text-gray-400 uppercase mb-1">Observações</div>
              <div className="text-sm text-gray-600">{os.observacoes}</div>
            </div>
          )}
        </div>

        {/* Mudar status */}
        {proximos.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h2 className="font-semibold text-gray-700 mb-3">Atualizar status</h2>
            <div className="flex flex-wrap gap-2">
              {proximos.map(s => (
                <button
                  key={s}
                  onClick={() => mudarStatus(s)}
                  disabled={mudandoStatus}
                  className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors disabled:opacity-50 ${
                    s === 'cancelada'
                      ? 'border-red-200 text-red-600 hover:bg-red-50'
                      : 'border-blue-200 text-blue-600 hover:bg-blue-50'
                  }`}
                >
                  → {STATUS_LABELS[s]}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Serviços */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-700 mb-3">Serviços realizados</h2>
          {servicos.length > 0 && (
            <div className="mb-3 divide-y divide-gray-100">
              {servicos.map(s => (
                <div key={s.id} className="flex justify-between items-center py-2 text-sm">
                  <span>{s.descricao}</span>
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{fmt(s.valor)}</span>
                    {!os.pago && (
                      <button
                        onClick={() => removerServico(s)}
                        className="text-red-400 hover:text-red-600 text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          {!os.pago && (
            <div className="flex gap-2">
              <input
                type="text"
                value={novoServico}
                onChange={e => setNovoServico(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && adicionarServico()}
                placeholder="Descrição do serviço"
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input
                type="text"
                value={novoServicoValor}
                onChange={e => setNovoServicoValor(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && adicionarServico()}
                placeholder="R$ valor"
                className="w-28 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={adicionarServico}
                disabled={adicionando || !novoServico.trim() || !novoServicoValor}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
              >
                {adicionando ? '...' : '+ Adicionar'}
              </button>
            </div>
          )}
        </div>

        {/* Total e pagamento */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-gray-700">Total</h2>
            <span className="text-2xl font-bold text-gray-800">{fmt(os.valor_total)}</span>
          </div>

          {!os.pago && os.valor_total > 0 && (
            <div className="flex gap-2">
              <select
                value={formaPag}
                onChange={e => setFormaPag(e.target.value)}
                className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Forma de pagamento...</option>
                <option value="dinheiro">Dinheiro</option>
                <option value="pix">Pix</option>
                <option value="debito">Débito</option>
                <option value="credito">Crédito</option>
              </select>
              <button
                onClick={registrarPagamento}
                disabled={!formaPag || salvandoPag}
                className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 disabled:opacity-50"
              >
                {salvandoPag ? 'Salvando...' : '✓ Registrar pagamento'}
              </button>
            </div>
          )}

          {os.pago && (
            <div className="text-sm text-green-600">
              ✓ Pago via <strong className="capitalize">{os.forma_pagamento}</strong>
            </div>
          )}

          {!os.pago && os.valor_total === 0 && (
            <p className="text-sm text-gray-400">Adicione serviços acima para registrar o pagamento.</p>
          )}
        </div>

        {/* Histórico */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-700 mb-3">Histórico</h2>
          <div className="space-y-2">
            {historico.map(h => (
              <div key={h.id} className="flex gap-3 text-sm">
                <span className="text-gray-400 text-xs whitespace-nowrap pt-0.5">{fmtData(h.criado_em)}</span>
                <span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_CORES[h.status_novo as StatusOS]}`}>
                    {STATUS_LABELS[h.status_novo as StatusOS]}
                  </span>
                  {h.observacao && <span className="text-gray-500 ml-2">{h.observacao}</span>}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  )
}
