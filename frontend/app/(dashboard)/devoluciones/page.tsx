'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  RotateCcw, 
  Search, 
  Plus, 
  X, 
  Package, 
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'
import GlassSelect from '@/components/ui/GlassSelect'

interface SaleItem {
  id: string
  product_id: string
  quantity: number
  unit_price: number
  total_price: number
  products: { name: string, sku: string } | null
}

interface Sale {
  id: string
  customer_name: string | null
  total_amount: number
  order_date: string
  warehouse_id: string
  items: SaleItem[]
}

export default function DevolucionesPage() {
  const [returns, setReturns] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  
  // Create Return State
  const [searchOrderId, setSearchOrderId] = useState('')
  const [foundOrder, setFoundOrder] = useState<Sale | null>(null)
  const [searching, setSearching] = useState(false)
  const [itemsToReturn, setItemsToReturn] = useState<Record<string, number>>({})
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchReturns()
  }, [])

  const fetchReturns = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('returns')
      .select('*, sales_orders(customer_name)')
      .order('created_at', { ascending: false })
    setReturns(data || [])
    setLoading(false)
  }

  const findOrder = async () => {
    if (!searchOrderId) return
    setSearching(true)
    setFoundOrder(null)

    const { data, error } = await supabase
      .from('sales_orders')
      .select('*, items:sales_order_items(*, products(name, sku))')
      .ilike('id', `%${searchOrderId}%`)
      .limit(1)
      .single()

    if (data) {
      setFoundOrder(data as any)
      // Initialize itemsToReturn with 0
      const initial: Record<string, number> = {}
      data.items.forEach((item: any) => initial[item.id] = 0)
      setItemsToReturn(initial)
    } else {
      alert('Orden no encontrada.')
    }
    setSearching(false)
  }

  const handleProcessReturn = async () => {
    if (!foundOrder || !reason) return
    setSaving(true)

    const returnItems = Object.entries(itemsToReturn)
      .filter(([_, qty]) => qty > 0)
      .map(([itemId, qty]) => {
        const item = foundOrder.items.find(i => i.id === itemId)
        return {
          product_id: item?.product_id,
          quantity: qty,
          unit_price: item?.unit_price
        }
      })

    if (returnItems.length === 0) {
      alert('Debes seleccionar al menos un producto para devolver.')
      setSaving(false)
      return
    }

    const totalRefunded = returnItems.reduce((acc, item) => acc + (item.unit_price * item.quantity), 0)

    // 1. Insert Return Header
    const { data: retData, error: retError } = await supabase
      .from('returns')
      .insert([{
        sales_order_id: foundOrder.id,
        reason,
        total_refunded,
        status: 'completada'
      }])
      .select()
      .single()

    if (retError) {
      alert('Error: ' + retError.message)
    } else {
      // 2. Insert Return Items & Update Inventory
      const returnItemsData = returnItems.map(item => ({
        return_id: retData.id,
        product_id: item.product_id,
        quantity: item.quantity
      }))

      await supabase.from('return_items').insert(returnItemsData)

      // 3. Kardex (Inventory Transactions)
      const transactions = returnItems.map(item => ({
        product_id: item.product_id,
        warehouse_id: foundOrder.warehouse_id,
        type: 'entrada',
        quantity: item.quantity,
        notes: `Devolución - Orden #${foundOrder.id.slice(0, 8)}`,
        reference_id: retData.id
      }))

      await supabase.from('inventory_transactions').insert(transactions)

      setShowCreate(false)
      setFoundOrder(null)
      setSearchOrderId('')
      fetchReturns()
    }
    setSaving(false)
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Devoluciones</h2>
          <p className="text-muted-foreground">Gestiona retornos de productos y notas de crédito.</p>
        </div>
        <button 
          onClick={() => setShowCreate(true)}
          className="flex items-center space-x-2 bg-foreground text-background px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg"
        >
          <RotateCcw className="w-5 h-5" />
          <span>Nueva Devolución</span>
        </button>
      </div>

      {!showCreate ? (
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-foreground/5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <th className="px-6 py-4">Fecha</th>
                  <th className="px-6 py-4">Orden Original</th>
                  <th className="px-6 py-4">Cliente</th>
                  <th className="px-6 py-4">Motivo</th>
                  <th className="px-6 py-4 text-right">Reembolso</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border">
                {loading ? (
                  <tr><td colSpan={5} className="px-6 py-12 text-center animate-pulse">Cargando devoluciones...</td></tr>
                ) : returns.length === 0 ? (
                  <tr><td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">No hay devoluciones registradas.</td></tr>
                ) : (
                  returns.map((r) => (
                    <tr key={r.id} className="hover:bg-foreground/5 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium">{new Date(r.created_at).toLocaleDateString()}</td>
                      <td className="px-6 py-4 font-mono text-xs text-accent">#{r.sales_order_id.slice(0, 8)}</td>
                      <td className="px-6 py-4 text-sm">{r.sales_orders?.customer_name || 'Consumidor Final'}</td>
                      <td className="px-6 py-4 text-sm text-muted-foreground italic">{r.reason}</td>
                      <td className="px-6 py-4 text-right font-black text-red-500">-${r.total_refunded.toFixed(2)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-card rounded-3xl p-8 space-y-8 animate-in slide-in-from-bottom-4">
          <div className="flex justify-between items-center">
            <button onClick={() => setShowCreate(false)} className="flex items-center space-x-2 text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" />
              <span className="text-sm font-bold uppercase tracking-widest">Volver al listado</span>
            </button>
            <h3 className="text-xl font-bold">Procesar Nueva Devolución</h3>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Buscador de Orden */}
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">ID de Orden de Venta</label>
                <div className="flex space-x-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input 
                      type="text" 
                      className="w-full pl-10 pr-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none" 
                      placeholder="Pega el ID aquí..."
                      value={searchOrderId}
                      onChange={(e) => setSearchOrderId(e.target.value)}
                    />
                  </div>
                  <button 
                    onClick={findOrder}
                    disabled={searching}
                    className="bg-foreground text-background px-6 rounded-xl font-bold hover:opacity-90 disabled:opacity-50"
                  >
                    {searching ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Buscar'}
                  </button>
                </div>
              </div>

              {foundOrder && (
                <div className="p-6 bg-accent/5 border border-accent/20 rounded-3xl space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-accent">Detalle de la Orden</p>
                      <p className="text-lg font-bold">{foundOrder.customer_name || 'Consumidor Final'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-muted-foreground">{new Date(foundOrder.order_date).toLocaleDateString()}</p>
                      <p className="font-black text-accent">${foundOrder.total_amount.toFixed(2)}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2 pt-4 border-t border-accent/10">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Motivo de Devolución</p>
                    <textarea 
                      className="w-full px-4 py-3 bg-white/5 rounded-xl border border-glass-border focus:border-accent outline-none text-sm" 
                      placeholder="Ej. Producto defectuoso, No era lo que esperaba..."
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    ></textarea>
                  </div>
                </div>
              )}
            </div>

            {/* Selección de Items */}
            <div className="space-y-6">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Seleccionar productos a devolver</h4>
              {foundOrder ? (
                <div className="space-y-3">
                  {foundOrder.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-4 bg-foreground/5 rounded-2xl border border-glass-border">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-foreground/10 rounded-lg">
                          <Package className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold">{item.products?.name}</p>
                          <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tight">Comprado: {item.quantity}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3">
                        <input 
                          type="number" 
                          min="0" 
                          max={item.quantity}
                          className="w-20 px-3 py-2 bg-background rounded-lg border border-glass-border text-center font-bold text-sm"
                          value={itemsToReturn[item.id]}
                          onChange={(e) => setItemsToReturn({...itemsToReturn, [item.id]: parseInt(e.target.value) || 0})}
                        />
                      </div>
                    </div>
                  ))}
                  
                  <div className="pt-6">
                    <button 
                      onClick={handleProcessReturn}
                      disabled={saving}
                      className="w-full bg-accent text-accent-foreground py-4 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-accent/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                    >
                      {saving ? 'Procesando Devolución...' : 'Confirmar Devolución'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-muted-foreground space-y-4 bg-foreground/5 rounded-3xl border border-dashed border-glass-border">
                  <AlertCircle className="w-12 h-12 opacity-20" />
                  <p className="text-sm font-medium">Busca una orden para empezar</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
