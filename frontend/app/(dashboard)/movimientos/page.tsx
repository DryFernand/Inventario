'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  ArrowLeftRight, 
  Search, 
  Plus, 
  ArrowUpRight, 
  ArrowDownLeft, 
  X,
  History,
  Package
} from 'lucide-react'
import GlassSelect from '@/components/ui/GlassSelect'

interface InventoryTransaction {
  id: string
  product_id: string
  warehouse_id: string
  type: 'entrada' | 'salida' | 'transferencia' | 'ajuste'
  quantity: number
  notes: string
  created_at: string
  products: { name: string, sku: string } | null
  warehouses: { name: string } | null
}

export default function MovimientosPage() {
  const [transactions, setTransactions] = useState<InventoryTransaction[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  
  // Form State
  const [productId, setProductId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [type, setType] = useState<'entrada' | 'salida' | 'ajuste'>('entrada')
  const [quantity, setQuantity] = useState(1)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const [transRes, prodRes, whRes] = await Promise.all([
      supabase.from('inventory_transactions').select('*, products(name, sku), warehouses(name)').order('created_at', { ascending: false }).limit(50),
      supabase.from('products').select('id, name, sku'),
      supabase.from('warehouses').select('id, name').eq('is_active', true)
    ])

    setTransactions(transRes.data || [])
    setProducts(prodRes.data || [])
    setWarehouses(whRes.data || [])
    setLoading(false)
  }

  const handleManualAdjustment = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    const finalQuantity = type === 'salida' ? -Math.abs(quantity) : Math.abs(quantity)

    const { error } = await supabase.from('inventory_transactions').insert([{
      product_id: productId,
      warehouse_id: warehouseId,
      type,
      quantity: finalQuantity,
      notes: notes || `Ajuste manual de ${type}`
    }])

    if (error) {
      alert('Error: ' + error.message)
    } else {
      setShowModal(false)
      setProductId('')
      setWarehouseId('')
      setQuantity(1)
      setNotes('')
      fetchData()
    }
    setSaving(false)
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Kardex de Inventario</h2>
          <p className="text-muted-foreground">Historial detallado de entradas, salidas y ajustes manuales.</p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="flex items-center space-x-2 bg-foreground text-background px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Ajuste Manual</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border flex items-center space-x-2">
          <History className="w-5 h-5 text-accent" />
          <h3 className="font-bold uppercase text-[10px] tracking-widest text-muted-foreground">Últimos 50 Movimientos</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-foreground/5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Fecha / Hora</th>
                <th className="px-6 py-4">Producto</th>
                <th className="px-6 py-4">Almacén</th>
                <th className="px-6 py-4">Tipo</th>
                <th className="px-6 py-4 text-right">Cantidad</th>
                <th className="px-6 py-4">Notas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border text-sm">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center animate-pulse">Cargando historial...</td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">No hay movimientos registrados.</td></tr>
              ) : (
                transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-foreground/5 transition-colors group">
                    <td className="px-6 py-4 text-muted-foreground text-xs font-mono">
                      {new Date(t.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-bold group-hover:text-accent transition-colors">{t.products?.name}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">{t.products?.sku}</p>
                    </td>
                    <td className="px-6 py-4 font-medium text-xs uppercase tracking-tight">{t.warehouses?.name}</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter flex items-center w-fit space-x-1 ${
                        t.quantity > 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'
                      }`}>
                        {t.quantity > 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownLeft className="w-3 h-3" />}
                        <span>{t.type}</span>
                      </span>
                    </td>
                    <td className={`px-6 py-4 text-right font-black ${t.quantity > 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                      {t.quantity > 0 ? `+${t.quantity}` : t.quantity}
                    </td>
                    <td className="px-6 py-4 text-muted-foreground italic text-xs max-w-[200px] truncate">
                      {t.notes}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Ajuste Manual */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-lg rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 shadow-2xl">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-bold">Ajuste de Stock</h3>
                <p className="text-sm text-muted-foreground">Registra un movimiento manual en el inventario.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleManualAdjustment} className="space-y-4">
              <GlassSelect 
                label="Producto"
                options={products.map(p => ({ id: p.id, name: `${p.name} (${p.sku})` }))}
                value={productId}
                onChange={setProductId}
                placeholder="Seleccionar producto..."
              />
              <GlassSelect 
                label="Almacén"
                options={warehouses}
                value={warehouseId}
                onChange={setWarehouseId}
                placeholder="Seleccionar almacén..."
              />
              <div className="grid grid-cols-2 gap-4">
                <GlassSelect 
                  label="Tipo de Ajuste"
                  options={[
                    { id: 'entrada', name: 'Entrada (+)' },
                    { id: 'salida', name: 'Salida (-)' },
                    { id: 'ajuste', name: 'Ajuste General' }
                  ]}
                  value={type}
                  onChange={(val) => setType(val as any)}
                  searchable={false}
                />
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Cantidad</label>
                  <input type="number" min="1" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all font-bold" value={quantity} onChange={(e) => setQuantity(parseInt(e.target.value))} required />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">Motivo / Notas</label>
                <textarea className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent transition-all min-h-[80px]" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ej. Devolución de cliente, Producto dañado..."></textarea>
              </div>
              <button type="submit" disabled={saving} className="w-full bg-accent text-accent-foreground py-4 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg shadow-accent/20 disabled:opacity-50">
                {saving ? 'Procesando...' : 'Registrar Movimiento'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
