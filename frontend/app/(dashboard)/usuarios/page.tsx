'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  UserPlus, 
  Search, 
  Shield, 
  Mail, 
  CheckCircle2, 
  XCircle, 
  Edit2,
  Lock,
  X,
  Loader2,
  ChevronDown,
  Trash2,
  ChevronRight
} from 'lucide-react'
import GlassSelect from '@/components/ui/GlassSelect'

interface Profile {
  id: string
  full_name: string
  role: string
  is_active: boolean
  created_at: string
}

interface Role {
  id: string
  name: string
}

export default function UsuariosPage() {
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  
  // Modals
  const [showModal, setShowModal] = useState(false)
  const [editingProfile, setEditingProfile] = useState<Profile | null>(null)
  
  // Form State
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [role, setRole] = useState('vendedor')
  const [isActive, setIsActive] = useState(true)
  
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const [profRes, roleRes] = await Promise.all([
      supabase.from('profiles').select('*').order('full_name', { ascending: true }),
      supabase.from('roles').select('id, name').order('name', { ascending: true })
    ])

    if (profRes.error) console.error('Error fetching profiles:', profRes.error)
    else setProfiles(profRes.data || [])

    if (roleRes.error) console.error('Error fetching roles:', roleRes.error)
    else setRoles(roleRes.data || [])

    setLoading(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    if (editingProfile) {
      const { error } = await supabase
        .from('profiles')
        .update({ role, is_active: isActive })
        .eq('id', editingProfile.id)

      if (error) alert('Error: ' + error.message)
      else setShowModal(false)
    } else {
      const { data, error: authError } = await supabase.auth.signUp({
        email: email,
        password: pass,
        options: { data: { full_name: name } }
      })

      if (authError) {
        alert('Error: ' + authError.message)
      } else if (data.user) {
        await supabase.from('profiles').update({ role }).eq('id', data.user.id)
        setShowModal(false)
      }
    }
    
    fetchData()
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!editingProfile) return
    if (!confirm('¿Estás seguro de eliminar este usuario?')) return
    
    const { error } = await supabase.from('profiles').delete().eq('id', editingProfile.id)
    if (error) alert('Error: ' + error.message)
    else {
      setShowModal(false)
      fetchData()
    }
  }

  const openEditModal = (profile: Profile) => {
    setEditingProfile(profile)
    setName(profile.full_name)
    setRole(profile.role)
    setIsActive(profile.is_active)
    setShowModal(true)
  }

  const resetForm = () => {
    setEditingProfile(null)
    setName('')
    setEmail('')
    setPass('')
    setRole('vendedor')
    setIsActive(true)
  }

  const filteredProfiles = profiles.filter(p => 
    p.full_name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Gestión de Usuarios</h2>
          <p className="text-muted-foreground">Administra los accesos y roles del personal.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center space-x-2 bg-foreground text-background px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg"
        >
          <UserPlus className="w-5 h-5" />
          <span>Crear Usuario</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border">
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar usuario..." 
              className="w-full pl-12 pr-4 py-3 bg-foreground/5 rounded-xl border border-transparent focus:border-accent outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-foreground/5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Usuario</th>
                <th className="px-6 py-4">Rol Asignado</th>
                <th className="px-6 py-4 text-center">Estado</th>
                <th className="px-6 py-4 text-center w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center animate-pulse">Cargando...</td></tr>
              ) : filteredProfiles.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">No hay usuarios registrados.</td></tr>
              ) : (
                filteredProfiles.map((profile) => (
                  <tr 
                    key={profile.id} 
                    onClick={() => openEditModal(profile)}
                    className="hover:bg-accent/5 cursor-pointer transition-all group active:scale-[0.99]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-foreground/5 group-hover:bg-accent/20 flex items-center justify-center text-accent font-bold transition-colors">
                          {profile.full_name?.[0]?.toUpperCase() || 'U'}
                        </div>
                        <div>
                          <p className="font-semibold">{profile.full_name || 'Sin nombre'}</p>
                          <p className="text-xs text-muted-foreground">ID: {profile.id.slice(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase flex items-center w-fit space-x-1 ${
                        profile.role === 'admin' ? 'bg-purple-500/10 text-purple-500' :
                        profile.role === 'almacenista' ? 'bg-amber-500/10 text-amber-500' :
                        'bg-blue-500/10 text-blue-500'
                      }`}>
                        <Shield className="w-3 h-3" />
                        <span>{profile.role}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center">
                        {profile.is_active ? (
                          <div title="Activo"><CheckCircle2 className="w-5 h-5 text-emerald-500" /></div>
                        ) : (
                          <div title="Inactivo"><XCircle className="w-5 h-5 text-red-500" /></div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Unificado */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-md rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 shadow-2xl">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-bold">{editingProfile ? 'Perfil de Usuario' : 'Nuevo Usuario'}</h3>
                <p className="text-sm text-muted-foreground">Gestiona las credenciales y permisos.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Nombre Completo</label>
                <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" value={name} onChange={(e) => setName(e.target.value)} required readOnly={!!editingProfile} />
              </div>

              {!editingProfile && (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Email</label>
                    <input type="email" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Contraseña</label>
                    <input type="password" placeholder="Mín. 6 caracteres" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" value={pass} onChange={(e) => setPass(e.target.value)} required minLength={6} />
                  </div>
                </>
              )}
              
              <GlassSelect 
                label="Rol Asignado"
                options={roles}
                value={role}
                onChange={setRole}
                placeholder="Elegir rol..."
                searchable={false}
              />

              <div className="flex items-center justify-between p-4 bg-foreground/5 rounded-xl">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold">Estado de Cuenta</p>
                  <p className="text-xs text-muted-foreground">Permitir acceso al sistema</p>
                </div>
                <input 
                  type="checkbox" 
                  className="w-5 h-5 accent-accent"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
              </div>

              {editingProfile && editingProfile.role !== 'admin' && (
                <div className="pt-4 border-t border-glass-border">
                  <button type="button" onClick={handleDelete} className="w-full flex items-center justify-center space-x-2 py-3 text-red-500 bg-red-500/10 rounded-xl font-bold hover:bg-red-500/20 transition-all">
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar Usuario</span>
                  </button>
                </div>
              )}

              <button type="submit" disabled={saving} className="w-full py-4 rounded-2xl bg-accent text-accent-foreground font-bold hover:opacity-90 transition-all disabled:opacity-50 shadow-lg">
                {saving ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : <span>{editingProfile ? 'Actualizar Perfil' : 'Crear Usuario'}</span>}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
