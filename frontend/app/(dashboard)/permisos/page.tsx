'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Shield, 
  Plus, 
  Save, 
  Trash2, 
  Check, 
  X,
  Info,
  Loader2,
  Lock
} from 'lucide-react'

interface Role {
  id: string
  name: string
  description: string
  permissions: Record<string, boolean>
}

const PERMISSION_KEYS = [
  { key: 'dashboard', label: 'Ver Dashboard' },
  { key: 'productos', label: 'Gestionar Productos' },
  { key: 'almacenes', label: 'Gestionar Almacenes' },
  { key: 'ventas', label: 'Registrar Ventas' },
  { key: 'compras', label: 'Registrar Compras' },
  { key: 'reportes', label: 'Ver Reportes' },
  { key: 'usuarios', label: 'Gestionar Usuarios' },
  { key: 'auditoria', label: 'Ver Auditoría' }
]

export default function PermisosPage() {
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  
  // New Role Form
  const [showNewModal, setShowNewModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')

  const supabase = createClient()

  useEffect(() => {
    fetchRoles()
  }, [])

  const fetchRoles = async () => {
    setLoading(true)
    const { data, error } = await supabase.from('roles').select('*').order('name', { ascending: true })
    if (error) console.error('Error fetching roles:', error)
    else setRoles(data || [])
    setLoading(false)
  }

  const handleTogglePermission = async (roleId: string, key: string) => {
    const role = roles.find(r => r.id === roleId)
    if (!role) return

    const updatedPermissions = {
      ...role.permissions,
      [key]: !role.permissions[key]
    }

    // Update local state first for instant UI feedback
    setRoles(roles.map(r => r.id === roleId ? { ...r, permissions: updatedPermissions } : r))

    // Sync with DB
    setSaving(roleId)
    const { error } = await supabase
      .from('roles')
      .update({ permissions: updatedPermissions })
      .eq('id', roleId)
    
    if (error) {
      alert('Error al guardar: ' + error.message)
      fetchRoles() // Revert on error
    }
    setSaving(null)
  }

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving('new')
    
    const initialPerms: Record<string, boolean> = {}
    PERMISSION_KEYS.forEach(p => initialPerms[p.key] = false)

    const { error } = await supabase.from('roles').insert([
      { name: newName.toLowerCase(), description: newDesc, permissions: initialPerms }
    ])

    if (error) {
      alert('Error: ' + error.message)
    } else {
      setShowNewModal(false)
      setNewName('')
      setNewDesc('')
      fetchRoles()
    }
    setSaving(null)
  }

  const handleDeleteRole = async (id: string, name: string) => {
    if (['admin', 'vendedor', 'almacenista'].includes(name)) {
      alert('No se pueden eliminar los roles base del sistema.')
      return
    }
    if (!confirm('¿Estás seguro de eliminar este rol?')) return

    const { error } = await supabase.from('roles').delete().eq('id', id)
    if (error) alert('Error: ' + error.message)
    else fetchRoles()
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Gestión de Permisos</h2>
          <p className="text-muted-foreground">Configura qué puede hacer cada rol dentro de la plataforma.</p>
        </div>
        <button 
          onClick={() => setShowNewModal(true)}
          className="flex items-center space-x-2 bg-accent text-accent-foreground px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Nuevo Rol</span>
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          Array(3).fill(0).map((_, i) => (
            <div key={i} className="glass-card h-[400px] rounded-3xl animate-pulse bg-foreground/5" />
          ))
        ) : roles.map((role) => (
          <div key={role.id} className="glass-card rounded-3xl p-8 flex flex-col space-y-6 relative overflow-hidden group">
            {/* Header */}
            <div className="flex justify-between items-start">
              <div className="space-y-1">
                <div className="flex items-center space-x-2 text-accent">
                  <Shield className="w-5 h-5" />
                  <h3 className="text-xl font-bold capitalize">{role.name}</h3>
                </div>
                <p className="text-xs text-muted-foreground">{role.description || 'Sin descripción'}</p>
              </div>
              {saving === role.id && <Loader2 className="w-4 h-4 animate-spin text-accent" />}
              {!['admin', 'vendedor', 'almacenista'].includes(role.name) && (
                <button 
                  onClick={() => handleDeleteRole(role.id, role.name)}
                  className="p-2 hover:bg-red-500/10 text-red-500 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Permissions Matrix */}
            <div className="flex-1 space-y-2 pt-4">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4">Acciones del Módulo</h4>
              {PERMISSION_KEYS.map((p) => {
                const isAllowed = role.permissions[p.key]
                return (
                  <button
                    key={p.key}
                    onClick={() => handleTogglePermission(role.id, p.key)}
                    disabled={role.name === 'admin'} // Admin is always full access
                    className={`w-full flex items-center justify-between p-3 rounded-xl transition-all border ${
                      isAllowed 
                        ? 'bg-accent/5 border-accent/20 text-foreground' 
                        : 'bg-foreground/5 border-transparent text-muted-foreground'
                    } ${role.name === 'admin' ? 'cursor-not-allowed' : 'hover:border-accent/40'}`}
                  >
                    <span className="text-sm font-medium">{p.label}</span>
                    <div className={`p-1 rounded-md transition-colors ${isAllowed ? 'bg-accent text-accent-foreground' : 'bg-foreground/10 text-muted-foreground'}`}>
                      {isAllowed ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                    </div>
                  </button>
                )
              })}
            </div>

            {role.name === 'admin' && (
              <div className="absolute inset-0 bg-background/5 backdrop-blur-[1px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <div className="bg-foreground text-background px-4 py-2 rounded-full flex items-center space-x-2 text-xs font-bold">
                  <Lock className="w-3 h-3" />
                  <span>Configuración de Admin Bloqueada</span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal Nuevo Rol */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200">
            <button onClick={() => setShowNewModal(false)} className="absolute top-6 right-6 p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            <div className="text-center">
              <h3 className="text-2xl font-bold">Crear Nuevo Rol</h3>
              <p className="text-sm text-muted-foreground">Define un nuevo perfil de acceso.</p>
            </div>
            
            <form onSubmit={handleCreateRole} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Nombre del Rol</label>
                <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" placeholder="Ej. Supervisor" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Descripción</label>
                <textarea className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all min-h-[80px]" placeholder="¿Qué responsabilidades tiene?" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} />
              </div>

              <button type="submit" disabled={saving === 'new'} className="w-full py-4 rounded-2xl bg-accent text-accent-foreground font-bold hover:opacity-90 transition-all disabled:opacity-50">
                {saving === 'new' ? 'Creando...' : 'Guardar Nuevo Rol'}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="p-6 bg-amber-500/10 border border-amber-500/20 rounded-3xl flex items-start space-x-4">
        <Info className="w-6 h-6 text-amber-500 flex-shrink-0 mt-1" />
        <div className="space-y-1">
          <p className="text-sm font-bold text-amber-500 uppercase tracking-wider">Aviso de Seguridad</p>
          <p className="text-sm text-muted-foreground">
            Los cambios en los permisos se guardan en tiempo real. Los usuarios con el rol modificado verán los cambios aplicados en su próxima interacción o al recargar la página.
          </p>
        </div>
      </div>
    </div>
  )
}
