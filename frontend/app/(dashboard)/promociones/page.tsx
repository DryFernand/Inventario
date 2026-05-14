'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Percent, 
  Plus, 
  Trash2, 
  X, 
  Search, 
  Calendar,
  CheckCircle2,
  XCircle,
  Ticket,
  Tag,
  Package,
  Globe
} from 'lucide-react'
import GlassSelect from '@/components/ui/GlassSelect'

interface Discount {
  id: string
  name: string
  code: string
  type: 'porcentaje' | 'fijo'
  value: number
  is_active: boolean
  ends_at: string | null
  category_id: string | null
  product_id: string | null
  categories: { name: string } | null
  products: { name: string } | null
}

export default function PromocionesPage() {
  const [promociones, setPromociones] = useState<Discount[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  
  // Form State
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [type, setType] = useState<'porcentaje' | 'fijo'>('porcentaje')
  const [value, setValue] = useState(0)
  const [categoryId, setCategoryId] = useState('')
  const [productId, setProductId] = useState('')
  const [endsAt, setEndsAt] = useState('')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchInitialData()
  }, [])

  const fetchInitialData = async () => {
    setLoading(true)
    const [discRes, catRes, prodRes] = await Promise.all([
      supabase.from('discounts').select('*, categories(name), products(name)').order('created_at', { ascending: false }),
      supabase.from('categories').select('id, name').order('name', { ascending: true }),
      supabase.from('products').select('id, name').order('name', { ascending: true })
    ])
    
    setPromociones(discRes.data || [])
    setCategories(catRes.data || [])
    setProducts(prodRes.data || [])
    setLoading(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    const { error } = await supabase.from('discounts').insert([{
      name,
      code: code.toUpperCase(),
      type,
      value,
      category_id: categoryId || null,
      product_id: productId || null,
      ends_at: endsAt || null
    }])

    if (error) {
      alert('Error: ' + error.message)
    } else {
      setShowModal(false)
      resetForm()
      fetchInitialData()
    }
    setSaving(false)
  }

  const toggleStatus = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase.from('discounts').update({ is_active: !currentStatus }).eq('id', id)
    if (!error) fetchInitialData()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Estás seguro de eliminar esta promoción permanentemente?')) return
    const { error } = await supabase.from('discounts').delete().eq('id', id)
    if (error) alert('Error: ' + error.message)
    else fetchInitialData()
  }

  const resetForm = () => {
    setName('')
    setCode('')
    setType('porcentaje')
    setValue(0)
    setCategoryId('')
    setProductId('')
    setEndsAt('')
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Promociones y Cupones</h2>
          <p className="text-muted-foreground">Gestiona cupones de descuento manuales por código.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 bg-accent text-accent-foreground px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg shadow-accent/20"
        >
          <Plus className="w-5 h-5" />
          <span>Nueva Promoción</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array(3).fill(0).map((_, i) => <div key={i} className="glass-card h-56 rounded-3xl animate-pulse bg-foreground/5" />)
        ) : promociones.length === 0 ? (
          <div className="col-span-full py-20 text-center text-muted-foreground glass-card rounded-3xl border-dashed border-glass-border">No hay promociones registradas.</div>
        ) : (
          promociones.map((d) => (
            <div key={d.id} className="glass-card rounded-3xl p-6 space-y-4 relative overflow-hidden group border border-transparent hover:border-accent/30 transition-all">
              <div className="flex justify-between items-start">
                <div className="p-3 bg-accent/10 rounded-2xl text-accent">
                  <Ticket className="w-6 h-6" />
                </div>
                <div className="flex items-center space-x-2">
                  <button 
                    onClick={() => toggleStatus(d.id, d.is_active)}
                    className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${d.is_active ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}
                  >
                    {d.is_active ? 'Activa' : 'Inactiva'}
                  </button>
                  <button 
                    onClick={() => handleDelete(d.id)}
                    className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div>
                <h3 className="text-xl font-bold">{d.name}</h3>
                <div className="flex items-center space-x-2 mt-1">
                  <p className="text-xs text-muted-foreground font-mono bg-foreground/5 inline-block px-2 py-0.5 rounded uppercase tracking-tighter">{d.code}</p>
                </div>
              </div>

              <div className="flex items-center space-x-2 text-[10px] font-bold uppercase tracking-widest text-muted-foreground py-2 border-y border-glass-border">
                {d.product_id ? (
                  <><Package className="w-3 h-3 text-accent" /> <span className="truncate">Prod: {d.products?.name}</span></>
                ) : d.category_id ? (
                  <><Tag className="w-3 h-3 text-accent" /> <span className="truncate">Cat: {d.categories?.name}</span></>
                ) : (
                  <><Globe className="w-3 h-3 text-accent" /> <span>Global</span></>
                )}
              </div>

              <div className="flex justify-between items-end pt-2">
                <div className="text-3xl font-black text-accent">
                  {d.type === 'porcentaje' ? `${d.value}%` : `$${d.value}`}
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase font-black text-muted-foreground tracking-tighter">Vence</p>
                  <p className="text-xs font-bold">{d.ends_at ? new Date(d.ends_at).toLocaleDateString() : 'Nunca'}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Crear Promoción */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-lg rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 shadow-2xl overflow-y-auto max-h-[90vh]">
            <button onClick={() => setShowModal(false)} className="absolute top-6 right-6 p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            <h3 className="text-2xl font-bold">Nueva Promoción con Cupón</h3>
            
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Nombre</label>
                  <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" placeholder="Ej. Black Friday" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Código del Cupón</label>
                  <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all font-mono" placeholder="EJ: PROMO20" value={code} onChange={(e) => setCode(e.target.value)} required />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <GlassSelect 
                  label="Tipo de Valor"
                  options={[{id:'porcentaje', name:'Porcentaje'}, {id:'fijo', name:'Monto Fijo'}]}
                  value={type}
                  onChange={(val) => setType(val as any)}
                  searchable={false}
                />
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Valor</label>
                  <input type="number" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all font-bold text-accent" value={value} onChange={(e) => setValue(parseFloat(e.target.value))} required />
                </div>
              </div>

              <div className="pt-4 border-t border-glass-border space-y-4">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">Restricción de Cupón</p>
                <div className="grid grid-cols-2 gap-4">
                  <GlassSelect 
                    label="Categoría Específica"
                    options={[{id: '', name: 'Cualquier Categoría'}, ...categories]}
                    value={categoryId}
                    onChange={(val) => { setCategoryId(val); setProductId(''); }}
                  />
                  <GlassSelect 
                    label="Producto Específico"
                    options={[{id: '', name: 'Cualquier Producto'}, ...products]}
                    value={productId}
                    onChange={(val) => { setProductId(val); setCategoryId(''); }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Válido hasta</label>
                <input type="date" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
              </div>

              <button type="submit" disabled={saving} className="w-full py-4 rounded-2xl bg-accent text-accent-foreground font-black uppercase tracking-widest hover:opacity-90 transition-all shadow-lg">
                {saving ? 'Guardando...' : 'Crear Promoción'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
