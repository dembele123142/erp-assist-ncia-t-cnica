export type StatusOS =
  | 'aberta'
  | 'em_andamento'
  | 'aguardando_peca'
  | 'aguardando_aprovacao'
  | 'aprovada'
  | 'concluida'
  | 'entregue'
  | 'cancelada'

export type Prioridade = 'baixa' | 'normal' | 'alta' | 'urgente'

export type FormaPagamento = 'dinheiro' | 'pix' | 'debito' | 'credito' | 'boleto'

export interface Cliente {
  id: string
  nome: string
  telefone?: string
  email?: string
  cpf?: string
  endereco?: string
  criado_em: string
}

export interface Aparelho {
  id: string
  cliente_id: string
  marca: string
  modelo: string
  imei?: string
  cor?: string
}

export interface OrdemServico {
  id: string
  numero: number
  cliente_id: string
  aparelho_id: string
  defeito_relatado: string
  diagnostico?: string
  senha_aparelho?: string
  acessorios_recebidos?: string
  status: StatusOS
  prioridade: Prioridade
  valor_orcamento: number
  valor_desconto: number
  valor_total: number
  forma_pagamento?: FormaPagamento
  pago: boolean
  observacoes?: string
  data_previsao?: string
  criado_em: string
  atualizado_em: string
  // campos da view v_ordens_servico
  cliente_nome?: string
  cliente_telefone?: string
  aparelho_marca?: string
  aparelho_modelo?: string
  aparelho_imei?: string
  aparelho_cor?: string
}

export interface Peca {
  id: string
  categoria_id?: string
  nome: string
  descricao?: string
  quantidade: number
  quantidade_minima: number
  preco_custo: number
  preco_venda: number
}

export interface Produto {
  id: string
  nome: string
  descricao?: string
  quantidade: number
  quantidade_minima: number
  preco_custo: number
  preco_venda: number
}

export interface MovimentoCaixa {
  id: string
  tipo: 'entrada' | 'saida'
  categoria: string
  descricao: string
  valor: number
  forma_pagamento?: string
  os_id?: string
  venda_id?: string
  data_movimento: string
}

export const STATUS_LABELS: Record<StatusOS, string> = {
  aberta: 'Aberta',
  em_andamento: 'Em andamento',
  aguardando_peca: 'Aguardando peça',
  aguardando_aprovacao: 'Aguardando aprovação',
  aprovada: 'Aprovada',
  concluida: 'Concluída',
  entregue: 'Entregue',
  cancelada: 'Cancelada',
}

export const STATUS_CORES: Record<StatusOS, string> = {
  aberta: 'bg-yellow-100 text-yellow-800',
  em_andamento: 'bg-blue-100 text-blue-800',
  aguardando_peca: 'bg-orange-100 text-orange-800',
  aguardando_aprovacao: 'bg-purple-100 text-purple-800',
  aprovada: 'bg-cyan-100 text-cyan-800',
  concluida: 'bg-green-100 text-green-800',
  entregue: 'bg-gray-100 text-gray-800',
  cancelada: 'bg-red-100 text-red-800',
}
