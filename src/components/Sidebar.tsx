'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/lib/auth'

const menu = [
  { href: '/', label: 'Dashboard', icon: '📊' },
  { href: '/ordens-servico', label: 'Ordens de Serviço', icon: '🔧' },
  { href: '/clientes', label: 'Clientes', icon: '👥' },
  { href: '/estoque', label: 'Estoque', icon: '📦' },
  { href: '/vendas', label: 'Vendas', icon: '🛒' },
  { href: '/caixa', label: 'Caixa', icon: '💰' },
  { href: '/relatorios', label: 'Relatórios', icon: '📈' },
  { href: '/configuracoes', label: 'Configurações', icon: '⚙️' },
]

export default function Sidebar() {
  const pathname = usePathname()
  const { user, signOut } = useAuth()

  return (
    <aside className="w-60 bg-gray-900 text-white flex flex-col">
      <div className="p-5 border-b border-gray-700">
        <h1 className="text-lg font-bold">📱 TechRepair</h1>
        <p className="text-xs text-gray-400 mt-1 truncate">{user?.organization_nome}</p>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {menu.map((item) => {
          const ativo = pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href))
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                ativo ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="p-4 border-t border-gray-700">
        <div className="text-xs text-gray-400 mb-2 truncate">{user?.nome}</div>
        <div className="text-xs text-gray-500 mb-3 truncate">{user?.email}</div>
        <button
          onClick={signOut}
          className="w-full text-left text-xs text-gray-400 hover:text-red-400 transition-colors"
        >
          Sair da conta →
        </button>
      </div>
    </aside>
  )
}
