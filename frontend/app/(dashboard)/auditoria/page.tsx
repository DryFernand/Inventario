'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  ClipboardList, 
  Search, 
  User, 
  Clock, 
  Activity, 
  Info,
  ShieldAlert,
  X,
  ArrowRight
} from 'lucide-react'

interface AuditLog {
  id: string
  action: string
  module: string
  details: any
  created_at: string
  user_id: string
  profiles: { full_name: string } | null
}

export default function AuditoriaPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [isAuthorized, setIsAuthorized] = useState(true)
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)

  const supabase = createClient()

  useEffect(() => {
    fetchLogs()
  }, [])

  const fetchLogs = async () => {
    setLoading(true)
    
    // 1. Verificar si el usuario es admin
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      if (profile?.role !== 'admin') {
        setIsAuthorized(false)
        setLoading(false)
        return
      }
    }

    // 2. Cargar Logs
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*, profiles(full_name)')
      .order('created_at', { ascending: false })
      .limit(100)

    if (error) console.error('Error fetching logs:', error)
    else setLogs(data || [])
    setLoading(false)
  }

  const renderFriendlyDetails = (log: AuditLog) => {
    const data = log.details?.cambio || log.details?.new || log.details
    if (!data) return <p className="text-muted-foreground italic">Sin detalles disponibles.</p>

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          {Object.entries(data).map(([key, value]: [string, any]) => {
            // Ignorar campos técnicos aburridos
            if (['id', 'created_at', 'updated_at', 'user_id'].includes(key)) return null
            if (value === null) return null

            return (
              <div key={key} className="p-3 bg-foreground/5 rounded-xl border border-glass-border">
                <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-widest mb-1">{key.replace('_', ' ')}</p>
                <p className="text-sm font-semibold truncate">{String(value)}</p>
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  const getFriendlyActionText = (log: AuditLog) => {
    const action = log.action.toLowerCase()
    const module = log.module.toLowerCase()
    
    const actions: any = {
      'insert': 'Creó un nuevo',
      'update': 'Actualizó el',
      'delete': 'Eliminó un',
    }

    const modules: any = {
      'products': 'producto',
      'categories': 'categoría',
      'warehouses': 'almacén',
      'sales_orders': 'orden de venta',
      'purchase_orders': 'orden de compra',
      'profiles': 'perfil de usuario',
      'inventory_transactions': 'movimiento de inventario'
    }

    const prefix = actions[action] || action
    const item = modules[module] || module

    return `${prefix} ${item}`
  }

  if (!isAuthorized) {
    return (
      <div className="h-[70vh] flex flex-col items-center justify-center space-y-4 text-center">
        <div className="p-6 rounded-full bg-red-500/10 text-red-500">
          <ShieldAlert className="w-16 h-16" />
        </div>
        <h2 className="text-2xl font-bold">Acceso Denegado</h2>
        <p className="text-muted-foreground max-w-md">Solo los administradores tienen permiso para ver la bitácora de auditoría del sistema.</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Auditoría de Usuarios</h2>
          <p className="text-muted-foreground">Registro histórico de acciones críticas realizadas en el sistema.</p>
        </div>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border flex justify-between items-center">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar por acción o usuario..." 
              className="w-full pl-12 pr-4 py-3 bg-foreground/5 rounded-xl border border-transparent focus:border-accent outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-2 text-xs font-medium text-muted-foreground">
            <Activity className="w-4 h-4 text-accent" />
            <span>Últimos 100 registros</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-foreground/5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Fecha / Hora</th>
                <th className="px-6 py-4">Usuario</th>
                <th className="px-6 py-4">Acción</th>
                <th className="px-6 py-4">Módulo</th>
                <th className="px-6 py-4">Detalles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center animate-pulse text-muted-foreground">Cargando bitácora...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">No hay registros de actividad.</td></tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-foreground/5 transition-colors group">
                    <td className="px-6 py-4 text-sm text-muted-foreground whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-3 h-3" />
                        <span>{new Date(log.created_at).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-semibold text-sm">
                      <div className="flex items-center space-x-2">
                        <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center text-[10px] text-accent font-bold">
                          {log.profiles?.full_name?.[0] || 'S'}
                        </div>
                        <span>{log.profiles?.full_name || 'Sistema'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-sm font-bold ${
                        log.action === 'insert' ? 'text-emerald-500' :
                        log.action === 'update' ? 'text-blue-500' :
                        'text-red-500'
                      }`}>
                        {getFriendlyActionText(log)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground bg-foreground/5 px-2 py-1 rounded">
                        {log.module}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => setSelectedLog(log)}
                        className="p-2 hover:bg-accent/10 rounded-xl text-accent transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Info className="w-5 h-5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Detalles Amigables */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-xl rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 shadow-2xl">
            <button onClick={() => setSelectedLog(null)} className="absolute top-6 right-6 p-2 hover:bg-foreground/5 rounded-full transition-colors">
              <X className="w-5 h-5" />
            </button>
            
            <div className="space-y-1">
              <div className="flex items-center space-x-2 text-accent">
                <Activity className="w-5 h-5" />
                <h3 className="text-2xl font-bold">Detalle de Actividad</h3>
              </div>
              <p className="text-muted-foreground">Resumen de los datos procesados en esta acción.</p>
            </div>

            <div className="p-4 bg-accent/5 rounded-2xl border border-accent/20 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-accent rounded-xl text-accent-foreground">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Realizado por</p>
                  <p className="font-bold">{selectedLog.profiles?.full_name || 'Sistema'}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Módulo</p>
                <p className="font-bold uppercase text-accent">{selectedLog.module}</p>
              </div>
            </div>
            
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-widest text-muted-foreground border-b border-glass-border pb-2">Datos Registrados</h4>
              {renderFriendlyDetails(selectedLog)}
            </div>
            
            <button 
              onClick={() => setSelectedLog(null)}
              className="w-full py-4 bg-foreground text-background rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg"
            >
              Cerrar Detalle
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
