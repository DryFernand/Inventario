'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Zap, 
  Plus, 
  Trash2, 
  X, 
  Search, 
  Tag,
  Package,
  CheckCircle2,
  AlertCircle,
  Loader2
} from 'lucide-react'
import GlassSelect from '@/components/ui/GlassSelect'

interface PriceAdjustment {
  id: string
  name: string
  type: 'porcentaje' | 'fijo'
  value: number
  is_active: boolean
  starts_at: string
  ends_at: string | null
  categories: { id: string, name: string }[]
  products: { id: string, name: string }[]
}

export default function DescuentosPage() {
  const [adjustments, setAdjustments] = useState<PriceAdjustment[]>([])
  const [categories, setCategories] = useState<any[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  
  // Form State
  const [name, setName] = useState('')
  const [type, setType] = useState<'porcentaje' | 'fijo'>('porcentaje')
  const [value, setValue] = useState(0)
  const [selectedCatIds, setSelectedCatIds] = useState<string[]>([])
  const [selectedProdIds, setSelectedProdIds] = useState<string[]>([])
  const [endsAt, setEndsAt] = useState('')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchInitialData()
  }, [])

  const fetchInitialData = async () => {
    setLoading(true)
    
    // 1. Fetch Adjustments with their relations
    const { data: adjData } = await supabase
      .from('price_adjustments')
      .select(`
        *,
        adjustment_categories ( categories ( id, name ) ),
        adjustment_products ( products ( id, name ) )
      `)
      .order('created_at', { ascending: false })

    // 2. Format Data
    const formatted = (adjData || []).map(adj => ({
      ...adj,
      categories: adj.adjustment_categories.map((ac: any) => ac.categories),
      products: adj.adjustment_products.map((ap: any) => ap.products)
    }))

    // 3. Fetch Selection Options
    const [catRes, prodRes] = await Promise.all([
      supabase.from('categories').select('id, name').order('name', { ascending: true }),
      supabase.from('products').select('id, name').order('name', { ascending: true })
    ])

    setAdjustments(formatted as any)
    setCategories(catRes.data || [])
    setProducts(prodRes.data || [])
    setLoading(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    // 1. Create Base Adjustment
    const { data: adj, error: adjError } = await supabase
      .from('price_adjustments')
      .insert([{ name, type, value, ends_at: endsAt || null }])
      .select()
      .single()

    if (adjError) {
      alert('Error: ' + adjError.message)
    } else {
      // 2. Create Relations
      const catInserts = selectedCatIds.map(cid => ({ adjustment_id: adj.id, category_id: cid }))
      const prodInserts = selectedProdIds.map(pid => ({ adjustment_id: adj.id, product_id: pid }))

      if (catInserts.length > 0) await supabase.from('adjustment_categories').insert(catInserts)
      if (prodInserts.length > 0) await supabase.from('adjustment_products').insert(prodInserts)

      setShowModal(false)
      resetForm()
      fetchInitialData()
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('¿Eliminar este descuento automático?')) return
    const { error } = await supabase.from('price_adjustments').delete().eq('id', id)
    if (!error) fetchInitialData()
  }

  const resetForm = () => {
    setName('')
    setType('porcentaje')
    setValue(0)
    setSelectedCatIds([])
    setSelectedProdIds([])
    setEndsAt('')
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Descuentos Automáticos</h2>
          <p className="text-muted-foreground">Ofertas directas aplicadas al catálogo sin necesidad de códigos.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 bg-foreground text-background px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Nuevo Descuento</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array(3).fill(0).map((_, i) => <div key={i} className="glass-card h-64 rounded-3xl animate-pulse bg-foreground/5" />)
        ) : adjustments.length === 0 ? (
          <div className="col-span-full py-20 text-center text-muted-foreground glass-card rounded-3xl border-dashed border-glass-border">No hay descuentos automáticos configurados.</div>
        ) : (
          adjustments.map((adj) => (
            <div key={adj.id} className="glass-card rounded-3xl p-6 space-y-4 relative group border border-transparent hover:border-accent/30 transition-all">
              <div className="flex justify-between items-start">
                <div className="p-3 bg-amber-500/10 rounded-2xl text-amber-500">
                  <Zap className="w-6 h-6" />
                </div>
                <button onClick={() => handleDelete(adj.id)} className="p-2 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 className="w-4 h-4" /></button>
              </div>

              <div>
                <h3 className="text-xl font-bold">{adj.name}</h3>
                <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest mt-1">Oferta Directa</p>
              </div>

              <div className="space-y-2 py-2 border-y border-glass-border">
                {adj.categories.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {adj.categories.map(c => <span key={c.id} className="px-2 py-0.5 bg-foreground/5 rounded text-[9px] font-bold uppercase tracking-tighter">📁 {c.name}</span>)}
                  </div>
                )}
                {adj.products.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {adj.products.map(p => <span key={p.id} className="px-2 py-0.5 bg-foreground/5 rounded text-[9px] font-bold uppercase tracking-tighter">📦 {p.name}</span>)}
                  </div>
                )}
                {adj.categories.length === 0 && adj.products.length === 0 && (
                  <p className="text-[10px] text-muted-foreground italic font-bold">Aplicado a todo el catálogo</p>
                )}
              </div>

              <div className="flex justify-between items-end pt-2">
                <div className="text-4xl font-black text-foreground">
                  {adj.type === 'porcentaje' ? `${adj.value}%` : `$${adj.value}`}
                  <span className="text-xs text-muted-foreground ml-1 block font-bold uppercase">De Descuento</span>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase font-black text-muted-foreground tracking-tighter italic">Válido hasta</p>
                  <p className="text-xs font-bold">{adj.ends_at ? new Date(adj.ends_at).toLocaleDateString() : 'Indefinido'}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Crear Descuento Automático */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-2xl rounded-3xl p-10 space-y-8 relative animate-in fade-in zoom-in duration-200 shadow-2xl overflow-y-auto max-h-[90vh]">
            <button onClick={() => setShowModal(false)} className="absolute top-6 right-6 p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            <h3 className="text-3xl font-bold">Nuevo Descuento Automático</h3>
            
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Nombre de la Oferta</label>
                  <input type="text" className="w-full px-5 py-4 bg-foreground/5 rounded-2xl border border-glass-border outline-none focus:border-accent font-bold" placeholder="Ej. Liquidación de Invierno" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <GlassSelect 
                    label="Tipo"
                    options={[{id:'porcentaje', name:'%'}, {id:'fijo', name:'$'}]}
                    value={type}
                    onChange={(val) => setType(val as any)}
                    searchable={false}
                  />
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Valor</label>
                    <input type="number" className="w-full px-5 py-4 bg-foreground/5 rounded-2xl border border-glass-border outline-none focus:border-accent font-black text-xl" value={value} onChange={(e) => setValue(parseFloat(e.target.value))} required />
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-8 pt-4 border-t border-glass-border">
                {/* Selección Categorías */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-black uppercase tracking-widest text-accent flex items-center"><Tag className="w-4 h-4 mr-2" /> Categorías</h4>
                    <span className="text-[10px] bg-accent/10 text-accent px-2 py-0.5 rounded-full font-bold">{selectedCatIds.length}</span>
                  </div>
                  <div className="h-40 overflow-y-auto space-y-1 pr-2 no-scrollbar border-b border-glass-border pb-4">
                    {categories.map(c => (
                      <button 
                        key={c.id} 
                        type="button"
                        onClick={() => setSelectedCatIds(prev => prev.includes(c.id) ? prev.filter(id => id !== c.id) : [...prev, c.id])}
                        className={`w-full text-left px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                          selectedCatIds.includes(c.id) ? 'bg-accent text-accent-foreground' : 'bg-foreground/5 text-muted-foreground hover:bg-foreground/10'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Selección Productos */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[11px] font-black uppercase tracking-widest text-amber-500 flex items-center"><Package className="w-4 h-4 mr-2" /> Productos</h4>
                    <span className="text-[10px] bg-amber-500/10 text-amber-500 px-2 py-0.5 rounded-full font-bold">{selectedProdIds.length}</span>
                  </div>
                  <div className="h-40 overflow-y-auto space-y-1 pr-2 no-scrollbar border-b border-glass-border pb-4">
                    {products.map(p => (
                      <button 
                        key={p.id} 
                        type="button"
                        onClick={() => setSelectedProdIds(prev => prev.includes(p.id) ? prev.filter(id => id !== p.id) : [...prev, p.id])}
                        className={`w-full text-left px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                          selectedProdIds.includes(p.id) ? 'bg-amber-500 text-white' : 'bg-foreground/5 text-muted-foreground hover:bg-foreground/10'
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-4">
                <div className="flex-1 max-w-xs space-y-2">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground">Válido hasta</label>
                  <input type="date" className="w-full px-5 py-4 bg-foreground/5 rounded-2xl border border-glass-border outline-none focus:border-accent" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
                </div>
                <button type="submit" disabled={saving} className="bg-foreground text-background px-12 py-5 rounded-3xl font-black uppercase tracking-[0.2em] hover:scale-105 active:scale-95 transition-all shadow-2xl disabled:opacity-50">
                  {saving ? <Loader2 className="w-6 h-6 animate-spin" /> : 'Activar Descuento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
