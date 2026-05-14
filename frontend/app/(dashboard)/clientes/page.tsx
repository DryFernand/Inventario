'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Plus, Search, User, Edit2, Trash2, X, Phone, Mail, MapPin, Hash, ChevronRight } from 'lucide-react'

interface Customer {
  id: string
  name: string
  email: string
  phone: string
  address: string
  tax_id: string
  created_at: string
}

export default function ClientesPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  
  // Form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [taxId, setTaxId] = useState('')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchCustomers()
  }, [])

  const fetchCustomers = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('name', { ascending: true })

    if (error) console.error('Error fetching customers:', error)
    else setCustomers(data || [])
    setLoading(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    const customerData = { name, email, phone, address, tax_id: taxId }

    let error
    if (editingCustomer) {
      const { error: err } = await supabase.from('customers').update(customerData).eq('id', editingCustomer.id)
      error = err
    } else {
      const { error: err } = await supabase.from('customers').insert([customerData])
      error = err
    }

    if (error) alert('Error: ' + error.message)
    else {
      setShowModal(false)
      resetForm()
      fetchCustomers()
    }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!editingCustomer) return
    if (!confirm('¿Estás seguro de eliminar este cliente?')) return

    setSaving(true)
    const { error } = await supabase.from('customers').delete().eq('id', editingCustomer.id)
    if (error) alert('Error al eliminar: ' + error.message)
    else {
      setShowModal(false)
      fetchCustomers()
    }
    setSaving(false)
  }

  const openEditModal = (customer: Customer) => {
    setEditingCustomer(customer)
    setName(customer.name)
    setEmail(customer.email || '')
    setPhone(customer.phone || '')
    setAddress(customer.address || '')
    setTaxId(customer.tax_id || '')
    setShowModal(true)
  }

  const resetForm = () => {
    setEditingCustomer(null)
    setName('')
    setEmail('')
    setPhone('')
    setAddress('')
    setTaxId('')
  }

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Clientes</h2>
          <p className="text-muted-foreground">Directorio de clientes y entidades de venta.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center space-x-2 bg-accent text-accent-foreground px-6 py-3 rounded-2xl font-semibold hover:opacity-90 transition-all shadow-lg shadow-accent/20"
        >
          <Plus className="w-5 h-5" />
          <span>Nuevo Cliente</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border">
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar clientes..." 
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
                <th className="px-6 py-4">Nombre / Empresa</th>
                <th className="px-6 py-4">Contacto</th>
                <th className="px-6 py-4">Identificación Fiscal</th>
                <th className="px-6 py-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center animate-pulse">Cargando...</td></tr>
              ) : filteredCustomers.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">No hay registros.</td></tr>
              ) : (
                filteredCustomers.map((customer) => (
                  <tr 
                    key={customer.id} 
                    onClick={() => openEditModal(customer)}
                    className="hover:bg-accent/5 cursor-pointer transition-all group active:scale-[0.99]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-foreground/5 group-hover:bg-accent/20 rounded-lg transition-colors">
                          <User className="w-5 h-5 text-muted-foreground group-hover:text-accent" />
                        </div>
                        <span className="font-semibold">{customer.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 space-y-1">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Mail className="w-3 h-3 mr-2" /> {customer.email || '-'}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Phone className="w-3 h-3 mr-2" /> {customer.phone || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-muted-foreground">
                      {customer.tax_id || 'N/A'}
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
                <h3 className="text-2xl font-bold">{editingCustomer ? 'Detalles del Cliente' : 'Nuevo Cliente'}</h3>
                <p className="text-muted-foreground text-sm">Información de contacto del cliente.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nombre / Razón Social</label>
                <input 
                  type="text" 
                  required
                  className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <input type="email" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Teléfono</label>
                  <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Identificación Fiscal (RNC/DNI)</label>
                <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" value={taxId} onChange={(e) => setTaxId(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Dirección</label>
                <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>

              {editingCustomer && (
                <div className="pt-4 border-t border-glass-border">
                  <button 
                    type="button"
                    onClick={handleDelete}
                    className="w-full flex items-center justify-center space-x-2 py-3 text-red-500 bg-red-500/10 rounded-xl font-bold hover:bg-red-500/20 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar Cliente</span>
                  </button>
                </div>
              )}

              <button 
                type="submit"
                disabled={saving}
                className="w-full bg-accent text-accent-foreground py-4 rounded-2xl font-bold hover:opacity-90 active:scale-[0.98] transition-all shadow-lg shadow-accent/20"
              >
                {saving ? 'Guardando...' : (editingCustomer ? 'Actualizar Cambios' : 'Crear Cliente')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
