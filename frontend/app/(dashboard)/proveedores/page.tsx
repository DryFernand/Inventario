'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Plus, Search, Truck, Edit2, Trash2, X, Phone, Mail, MapPin, UserCheck, ChevronRight } from 'lucide-react'

interface Supplier {
  id: string
  name: string
  contact_name: string
  email: string
  phone: string
  address: string
  tax_id: string
  created_at: string
}

export default function ProveedoresPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
  
  // Form state
  const [name, setName] = useState('')
  const [contactName, setContactName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [taxId, setTaxId] = useState('')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchSuppliers()
  }, [])

  const fetchSuppliers = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('name', { ascending: true })

    if (error) console.error('Error fetching suppliers:', error)
    else setSuppliers(data || [])
    setLoading(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    const supplierData = { 
      name, 
      contact_name: contactName, 
      email, 
      phone, 
      address, 
      tax_id: taxId 
    }

    let error
    if (editingSupplier) {
      const { error: err } = await supabase.from('suppliers').update(supplierData).eq('id', editingSupplier.id)
      error = err
    } else {
      const { error: err } = await supabase.from('suppliers').insert([supplierData])
      error = err
    }

    if (error) alert('Error: ' + error.message)
    else {
      setShowModal(false)
      resetForm()
      fetchSuppliers()
    }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!editingSupplier) return
    if (!confirm('¿Estás seguro de eliminar este proveedor?')) return

    setSaving(true)
    const { error } = await supabase.from('suppliers').delete().eq('id', editingSupplier.id)
    if (error) alert('Error al eliminar: ' + error.message)
    else {
      setShowModal(false)
      fetchSuppliers()
    }
    setSaving(false)
  }

  const openEditModal = (supplier: Supplier) => {
    setEditingSupplier(supplier)
    setName(supplier.name)
    setContactName(supplier.contact_name || '')
    setEmail(supplier.email || '')
    setPhone(supplier.phone || '')
    setAddress(supplier.address || '')
    setTaxId(supplier.tax_id || '')
    setShowModal(true)
  }

  const resetForm = () => {
    setEditingSupplier(null)
    setName('')
    setContactName('')
    setEmail('')
    setPhone('')
    setAddress('')
    setTaxId('')
  }

  const filteredSuppliers = suppliers.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.contact_name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Proveedores</h2>
          <p className="text-muted-foreground">Gestiona tus suministros y fuentes de abastecimiento.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center space-x-2 bg-accent text-accent-foreground px-6 py-3 rounded-2xl font-semibold hover:opacity-90 transition-all shadow-lg shadow-accent/20"
        >
          <Plus className="w-5 h-5" />
          <span>Nuevo Proveedor</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border flex justify-between items-center">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar proveedores..." 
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
                <th className="px-6 py-4">Empresa</th>
                <th className="px-6 py-4">Contacto Directo</th>
                <th className="px-6 py-4">Datos de Envío</th>
                <th className="px-6 py-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center animate-pulse">Cargando...</td></tr>
              ) : filteredSuppliers.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">No hay registros.</td></tr>
              ) : (
                filteredSuppliers.map((supplier) => (
                  <tr 
                    key={supplier.id} 
                    onClick={() => openEditModal(supplier)}
                    className="hover:bg-accent/5 cursor-pointer transition-all group active:scale-[0.99]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-foreground/5 group-hover:bg-accent/20 rounded-lg transition-colors">
                          <Truck className="w-5 h-5 text-muted-foreground group-hover:text-accent" />
                        </div>
                        <div>
                          <p className="font-semibold">{supplier.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{supplier.tax_id || 'Sin ID Fiscal'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="flex items-center text-sm font-medium">
                        <UserCheck className="w-3 h-3 mr-2 text-accent" /> {supplier.contact_name || 'N/A'}
                      </div>
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Mail className="w-3 h-3 mr-2" /> {supplier.email || '-'}
                      </div>
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Phone className="w-3 h-3 mr-2" /> {supplier.phone || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-start text-xs text-muted-foreground max-w-[200px]">
                        <MapPin className="w-3 h-3 mr-2 mt-0.5 flex-shrink-0" />
                        <span className="truncate">{supplier.address || 'Sin dirección'}</span>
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
          <div className="glass-card w-full max-w-lg rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-bold">{editingSupplier ? 'Detalles del Proveedor' : 'Nuevo Proveedor'}</h3>
                <p className="text-muted-foreground text-sm">Gestiona la información de abastecimiento.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nombre de la Empresa</label>
                <input type="text" required className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Persona de Contacto</label>
                  <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all" value={contactName} onChange={(e) => setContactName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">RNC / ID Fiscal</label>
                  <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all" value={taxId} onChange={(e) => setTaxId(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <input type="email" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Teléfono</label>
                  <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Dirección Física</label>
                <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>

              {editingSupplier && (
                <div className="pt-4 border-t border-glass-border">
                  <button 
                    type="button"
                    onClick={handleDelete}
                    className="w-full flex items-center justify-center space-x-2 py-3 text-red-500 bg-red-500/10 rounded-xl font-bold hover:bg-red-500/20 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar Proveedor</span>
                  </button>
                </div>
              )}

              <button type="submit" disabled={saving} className="w-full bg-accent text-accent-foreground py-4 rounded-2xl font-bold hover:opacity-90 active:scale-[0.98] transition-all shadow-lg shadow-accent/20">
                {saving ? 'Guardando...' : (editingSupplier ? 'Actualizar Cambios' : 'Crear Proveedor')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
