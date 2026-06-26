export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">📱</div>
          <h1 className="text-2xl font-bold text-white">TechRepair</h1>
          <p className="text-gray-400 text-sm mt-1">Sistema de Gestão para Assistência Técnica</p>
        </div>
        {children}
      </div>
    </div>
  )
}
