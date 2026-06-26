'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth'
import BuscaCliente from '@/components/BuscaCliente'
import type { Cliente } from '@/lib/types'

export default function NovaOS() {
  const router = useRouter()
  const { user } = useAuth()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null)
  const [marca, setMarca] = useState('')
  const [modelo, setModelo] = useState('')
  const [imei, setImei] = useState('')
  const [cor, setCor] = useState('')
  const [defeito, setDefeito] = useState('')
  const [senha, setSenha] = useState('')
  const [acessorios, setAcessorios] = useState('')
  const [prioridade, setPrioridade] = useState('normal')
  const [previsao, setPrevisao] = useState('')
  const [observacoes, setObservacoes] = useState('')

  async function salvar() {
    setErro('')
    if (!user) return setErro('Usuário não autenticado.')
    if (!clienteSelecionado) return setErro('Selecione ou cadastre um cliente.')
    if (!marca || !modelo) return setErro('Informe a marca e modelo do aparelho.')
    if (!defeito) return setErro('Descreva o defeito relatado.')

    setSalvando(true)

    const { data: aparelho, error: errAp } = await supabase
      .from('aparelhos')
      .insert({
        organization_id: user.organization_id,
        cliente_id: clienteSelecionado.id,
        marca,
        modelo,
        imei: imei || null,
        cor: cor || null,
      })
      .select()
      .single()

    if (errAp) {
      setErro('Erro ao salvar aparelho: ' + errAp.message)
      setSalvando(false)
      return
    }

    const { data: os, error: errOs } = await supabase
      .from('ordens_servico')
      .insert({
        organization_id: user.organization_id,
        cliente_id: clienteSelecionado.id,
        aparelho_id: aparelho.id,
        defeito_relatado: defeito,
        senha_aparelho: senha || null,
        acessorios_recebidos: acessorios || null,
        prioridade,
        data_previsao: previsao || null,
        observacoes: observacoes || null,
        status: 'aberta',
      })
      .select()
      .single()

    if (errOs) {
      setErro('Erro ao criar OS: ' + errOs.message)
      setSalvando(false)
      return
    }

    await supabase.from('os_historico').insert({
      organization_id: user.organization_id,
      os_id: os.id,
      status_novo: 'aberta',
      observacao: 'OS criada',
    })

    router.push(`/ordens-servico/${os.id}`)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.back()} className="text-gray-400 hover:text-gray-600">
          ← Voltar
        </button>
        <h1 className="text-2xl font-bold text-gray-800">Nova Ordem de Serviço</h1>
      </div>

      {erro && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
          {erro}
        </div>
      )}

      <div className="space-y-4">
        <Secao titulo="1. Cliente">
          <BuscaCliente
            clienteSelecionado={clienteSelecionado}
            onSelecionar={setClienteSelecionado}
          />
        </Secao>

        <Secao titulo="2. Aparelho">
          <div className="grid grid-cols-2 gap-3">
            <Campo label="Marca *" valor={marca} onChange={setMarca} placeholder="Samsung, Apple, Motorola..." />
            <Campo label="Modelo *" valor={modelo} onChange={setModelo} placeholder="Galaxy A54, iPhone 13..." />
            <Campo label="IMEI" valor={imei} onChange={setImei} placeholder="15 dígitos" />
            <Campo label="Cor" valor={cor} onChange={setCor} placeholder="Preto, Branco..." />
          </div>
        </Secao>

        <Secao titulo="3. Defeito e Detalhes">
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Defeito relatado *</label>
              <textarea
                value={defeito}
                onChange={e => setDefeito(e.target.value)}
                placeholder="Descreva o que o cliente relatou..."
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Campo label="Senha do aparelho" valor={senha} onChange={setSenha} placeholder="PIN ou padrão" />
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prioridade</label>
                <select
                  value={prioridade}
                  onChange={e => setPrioridade(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="baixa">Baixa</option>
                  <option value="normal">Normal</option>
                  <option value="alta">Alta</option>
                  <option value="urgente">Urgente</option>
                </select>
              </div>
            </div>

            <Campo
              label="Acessórios recebidos"
              valor={acessorios}
              onChange={setAcessorios}
              placeholder="Capinha, carregador, fone..."
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Previsão de entrega</label>
              <input
                type="date"
                value={previsao}
                onChange={e => setPrevisao(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Observações</label>
              <textarea
                value={observacoes}
                onChange={e => setObservacoes(e.target.value)}
                placeholder="Qualquer informação adicional..."
                rows={2}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </Secao>

        <button
          onClick={salvar}
          disabled={salvando}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {salvando ? 'Salvando...' : 'Abrir Ordem de Serviço'}
        </button>
      </div>
    </div>
  )
}

function Secao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <h2 className="font-semibold text-gray-700 mb-4">{titulo}</h2>
      {children}
    </div>
  )
}

function Campo({ label, valor, onChange, placeholder }: {
  label: string; valor: string; onChange: (v: string) => void; placeholder?: string
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type="text"
        value={valor}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  )
}
