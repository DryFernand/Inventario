'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Plus, Search, MapPin, Edit2, Trash2, X, CheckCircle2, XCircle, Warehouse, ChevronRight } from 'lucide-react'

interface WarehouseType {
  id: string
  name: string
  location: string
  is_active: boolean
  created_at: string
}

export default function AlmacenesPage() {
  const [warehouses, setWarehouses] = useState<WarehouseType[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingWarehouse, setEditingWarehouse] = useState<WarehouseType | null>(null)
  
  // Form state
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchWarehouses()
  }, [])

  const fetchWarehouses = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('warehouses')
      .select('*')
      .order('name', { ascending: true })

    if (error) console.error('Error fetching warehouses:', error)
    else setWarehouses(data || [])
    setLoading(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    const warehouseData = { name, location, is_active: isActive }

    let error
    if (editingWarehouse) {
      const { error: err } = await supabase.from('warehouses').update(warehouseData).eq('id', editingWarehouse.id)
      error = err
    } else {
      const { error: err } = await supabase.from('warehouses').insert([warehouseData])
      error = err
    }

    if (error) alert('Error: ' + error.message)
    else {
      setShowModal(false)
      resetForm()
      fetchWarehouses()
    }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!editingWarehouse) return
    if (!confirm('¿Estás seguro de eliminar este almacén?')) return

    setSaving(true)
    const { error } = await supabase.from('warehouses').delete().eq('id', editingWarehouse.id)
    if (error) alert('Error: ' + error.message)
    else {
      setShowModal(false)
      fetchWarehouses()
    }
    setSaving(false)
  }

  const openEditModal = (warehouse: WarehouseType) => {
    setEditingWarehouse(warehouse)
    setName(warehouse.name)
    setLocation(warehouse.location || '')
    setIsActive(warehouse.is_active)
    setShowModal(true)
  }

  const resetForm = () => {
    setEditingWarehouse(null)
    setName('')
    setLocation('')
    setIsActive(true)
  }

  const filteredWarehouses = warehouses.filter(w => 
    w.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    w.location.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Almacenes</h2>
          <p className="text-muted-foreground">Gestiona tus puntos de inventario y bodegas.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center space-x-2 bg-accent text-accent-foreground px-6 py-3 rounded-2xl font-semibold hover:opacity-90 transition-all shadow-lg shadow-accent/20"
        >
          <Plus className="w-5 h-5" />
          <span>Nuevo Almacén</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border">
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar almacenes..." 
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
                <th className="px-6 py-4">Almacén</th>
                <th className="px-6 py-4">Ubicación</th>
                <th className="px-6 py-4 text-center">Estado</th>
                <th className="px-6 py-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center animate-pulse">Cargando...</td></tr>
              ) : filteredWarehouses.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">No hay registros.</td></tr>
              ) : (
                filteredWarehouses.map((warehouse) => (
                  <tr 
                    key={warehouse.id} 
                    onClick={() => openEditModal(warehouse)}
                    className="hover:bg-accent/5 cursor-pointer transition-all group active:scale-[0.99]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg transition-colors ${warehouse.is_active ? 'bg-emerald-500/10 text-emerald-500 group-hover:bg-emerald-500/20' : 'bg-red-500/10 text-red-500 group-hover:bg-red-500/20'}`}>
                          <Warehouse className="w-5 h-5" />
                        </div>
                        <span className="font-semibold">{warehouse.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{warehouse.location || 'Sin ubicación'}</td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex justify-center">
                        {warehouse.is_active ? (
                          <div title="Activo" className="flex items-center space-x-1 text-emerald-500 text-[10px] font-bold uppercase tracking-widest bg-emerald-500/10 px-2 py-1 rounded-md">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Activo</span>
                          </div>
                        ) : (
                          <div title="Inactivo" className="flex items-center space-x-1 text-red-500 text-[10px] font-bold uppercase tracking-widest bg-red-500/10 px-2 py-1 rounded-md">
                            <XCircle className="w-3 h-3" />
                            <span>Inactivo</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-lg rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 shadow-2xl">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-bold">{editingWarehouse ? 'Detalles del Almacén' : 'Nuevo Almacén'}</h3>
                <p className="text-muted-foreground text-sm">Gestiona tus puntos de inventario.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nombre del Almacén</label>
                <input type="text" required className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Ubicación / Dirección</label>
                <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
              <div className="flex items-center justify-between p-4 bg-foreground/5 rounded-xl">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold">Estado Operativo</p>
                  <p className="text-xs text-muted-foreground">Habilitar para movimientos</p>
                </div>
                <input 
                  type="checkbox" 
                  className="w-5 h-5 accent-accent"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
              </div>

              {editingWarehouse && (
                <div className="pt-4 border-t border-glass-border">
                  <button 
                    type="button"
                    onClick={handleDelete}
                    className="w-full flex items-center justify-center space-x-2 py-3 text-red-500 bg-red-500/10 rounded-xl font-bold hover:bg-red-500/20 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar Almacén</span>
                  </button>
                </div>
              )}

              <button type="submit" disabled={saving} className="w-full bg-accent text-accent-foreground py-4 rounded-2xl font-bold hover:opacity-90 active:scale-[0.98] transition-all shadow-lg shadow-accent/20">
                {saving ? 'Guardando...' : (editingWarehouse ? 'Actualizar Cambios' : 'Crear Almacén')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
