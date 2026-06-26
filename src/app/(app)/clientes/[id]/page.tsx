'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { STATUS_LABELS, STATUS_CORES, type Cliente, type OrdemServico, type StatusOS } from '@/lib/types'

export default function DetalheCliente() {
  const { id } = useParams()
  const router = useRouter()
  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [ordens, setOrdens] = useState<OrdemServico[]>([])
  const [carregando, setCarregando] = useState(true)
  const [editando, setEditando] = useState(false)
  const [form, setForm] = useState({ nome: '', telefone: '', email: '', cpf: '', endereco: '' })
  const [salvando, setSalvando] = useState(false)

  useEffect(() => { carregar() }, [id])

  async function carregar() {
    const [{ data: cli }, { data: os }] = await Promise.all([
      supabase.from('clientes').select('*').eq('id', id).single(),
      supabase.from('v_ordens_servico').select('*').eq('cliente_id', id).order('criado_em', { ascending: false }),
    ])
    if (cli) {
      setCliente(cli as Cliente)
      setForm({
        nome: cli.nome,
        telefone: cli.telefone ?? '',
        email: cli.email ?? '',
        cpf: cli.cpf ?? '',
        endereco: cli.endereco ?? '',
      })
    }
    setOrdens((os as OrdemServico[]) ?? [])
    setCarregando(false)
  }

  async function salvarEdicao() {
    if (!form.nome.trim()) return
    setSalvando(true)
    await supabase.from('clientes').update({
      nome: form.nome.trim(),
      telefone: form.telefone.trim() || null,
      email: form.email.trim() || null,
      cpf: form.cpf.trim() || null,
      endereco: form.endereco.trim() || null,
    }).eq('id', id as string)
    await carregar()
    setEditando(false)
    setSalvando(false)
  }

  const fmt = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

  if (carregando) return <div className="text-center py-20 text-gray-400">Carregando...</div>
  if (!cliente) return <div className="text-center py-20 text-gray-400">Cliente não encontrado</div>

  const totalGasto = ordens.filter(o => o.pago).reduce((s, o) => s + o.valor_total, 0)

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-gray-600">← Voltar</button>
        <h1 className="text-2xl font-bold text-gray-800">{cliente.nome}</h1>
      </div>

      <div className="space-y-4">

        {/* Dados do cliente */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex justify-between items-start mb-4">
            <h2 className="font-semibold text-gray-700">Dados do cliente</h2>
            {!editando && (
              <button onClick={() => setEditando(true)} className="text-blue-600 text-sm hover:underline">
                Editar
              </button>
            )}
          </div>

          {editando ? (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nome *</label>
                  <input type="text" value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Telefone</label>
                  <input type="text" value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CPF</label>
                  <input type="text" value={form.cpf} onChange={e => setForm(f => ({ ...f, cpf: e.target.value }))}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Endereço</label>
                <input type="text" value={form.endereco} onChange={e => setForm(f => ({ ...f, endereco: e.target.value }))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex gap-2">
                <button onClick={salvarEdicao} disabled={salvando}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50">
                  {salvando ? 'Salvando...' : 'Salvar'}
                </button>
                <button onClick={() => setEditando(false)}
                  className="border border-gray-300 text-gray-600 px-4 py-2 rounded-lg text-sm hover:bg-gray-50">
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 text-sm">
              {cliente.telefone && (
                <div>
                  <div className="text-xs text-gray-400 uppercase mb-1">Telefone</div>
                  <div className="font-medium">{cliente.telefone}</div>
                </div>
              )}
              {cliente.email && (
                <div>
                  <div className="text-xs text-gray-400 uppercase mb-1">Email</div>
                  <div className="font-medium">{cliente.email}</div>
                </div>
              )}
              {cliente.cpf && (
                <div>
                  <div className="text-xs text-gray-400 uppercase mb-1">CPF</div>
                  <div className="font-medium">{cliente.cpf}</div>
                </div>
              )}
              {cliente.endereco && (
                <div className="col-span-2">
                  <div className="text-xs text-gray-400 uppercase mb-1">Endereço</div>
                  <div className="font-medium">{cliente.endereco}</div>
                </div>
              )}
              <div>
                <div className="text-xs text-gray-400 uppercase mb-1">Cliente desde</div>
                <div className="font-medium">{new Date(cliente.criado_em).toLocaleDateString('pt-BR')}</div>
              </div>
              <div>
                <div className="text-xs text-gray-400 uppercase mb-1">Total gasto</div>
                <div className="font-bold text-green-600">{fmt(totalGasto)}</div>
              </div>
            </div>
          )}
        </div>

        {/* Histórico de OS */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-semibold text-gray-700">Ordens de Serviço ({ordens.length})</h2>
            <Link
              href={`/ordens-servico/nova`}
              className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-blue-700"
            >
              + Nova OS
            </Link>
          </div>

          {ordens.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">Nenhuma OS para este cliente.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {ordens.map(os => (
                <Link
                  key={os.id}
                  href={`/ordens-servico/${os.id}`}
                  className="flex items-center justify-between py-3 hover:bg-gray-50 -mx-1 px-1 rounded"
                >
                  <div>
                    <div className="text-sm font-medium">OS #{os.numero} — {os.aparelho_marca} {os.aparelho_modelo}</div>
                    <div className="text-xs text-gray-400">{new Date(os.criado_em).toLocaleDateString('pt-BR')}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_CORES[os.status as StatusOS]}`}>
                      {STATUS_LABELS[os.status as StatusOS]}
                    </span>
                    <span className="text-sm font-medium">{fmt(os.valor_total)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}
