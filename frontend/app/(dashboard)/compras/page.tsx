'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Plus, 
  Search, 
  ShoppingBag, 
  Eye, 
  Trash2, 
  X, 
  PlusCircle, 
  MinusCircle, 
  CheckCircle2, 
  Clock,
  ChevronRight,
  Truck
} from 'lucide-react'
import GlassSelect from '@/components/ui/GlassSelect'

interface PurchaseOrder {
  id: string
  supplier_id: string
  order_date: string
  status: 'pendiente' | 'recibido' | 'cancelado'
  total_amount: number
  suppliers: { name: string } | null
}

interface OrderItem {
  id: string
  product_id: string
  quantity: number
  unit_price: number
  total_price: number
  products: { name: string, sku: string } | null
}

export default function ComprasPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([])
  const [products, setProducts] = useState<any[]>([])
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [viewOrder, setViewOrder] = useState<(PurchaseOrder & { items: OrderItem[] }) | null>(null)
  
  // New Order Form State
  const [supplierId, setSupplierId] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [items, setItems] = useState<any[]>([{ product_id: '', quantity: 1, unit_price: 0 }])
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchInitialData()
  }, [])

  const fetchInitialData = async () => {
    setLoading(true)
    const [ordersRes, productsRes, suppliersRes, warehousesRes] = await Promise.all([
      supabase.from('purchase_orders').select('*, suppliers(name)').order('order_date', { ascending: false }),
      supabase.from('products').select('id, name, sku, cost'),
      supabase.from('suppliers').select('id, name'),
      supabase.from('warehouses').select('id, name').eq('is_active', true)
    ])

    setOrders(ordersRes.data || [])
    setProducts(productsRes.data || [])
    setSuppliers(suppliersRes.data || [])
    setWarehouses(warehousesRes.data || [])
    setLoading(false)
  }

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supplierId || !warehouseId || items.some(i => !i.product_id)) {
      alert('Por favor completa todos los campos requeridos')
      return
    }

    setSaving(true)
    const total_amount = items.reduce((acc, item) => acc + (item.quantity * item.unit_price), 0)

    const { data: orderData, error: orderError } = await supabase
      .from('purchase_orders')
      .insert([{ supplier_id: supplierId, total_amount, notes, status: 'recibido' }])
      .select()
      .single()

    if (orderError) {
      alert('Error: ' + orderError.message)
      setSaving(false)
      return
    }

    const orderId = orderData.id
    const itemsToInsert = items.map(item => ({
      purchase_order_id: orderId,
      product_id: item.product_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total_price: item.quantity * item.unit_price
    }))

    const { error: itemsError } = await supabase.from('purchase_order_items').insert(itemsToInsert)

    if (itemsError) alert('Error: ' + itemsError.message)
    else {
      const transactions = items.map(item => ({
        product_id: item.product_id,
        warehouse_id: warehouseId,
        type: 'entrada',
        quantity: item.quantity,
        reference_id: orderId,
        notes: `Compra recibida - Orden #${orderId.slice(0, 8)}`
      }))
      await supabase.from('inventory_transactions').insert(transactions)
      setShowCreateModal(false)
      resetForm()
      fetchInitialData()
    }
    setSaving(false)
  }

  const resetForm = () => {
    setSupplierId('')
    setWarehouseId('')
    setItems([{ product_id: '', quantity: 1, unit_price: 0 }])
    setNotes('')
  }

  const openViewModal = async (order: PurchaseOrder) => {
    const { data, error } = await supabase
      .from('purchase_order_items')
      .select('*, products(name, sku)')
      .eq('purchase_order_id', order.id)
    if (error) alert('Error al cargar detalles')
    else setViewOrder({ ...order, items: data as any })
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Órdenes de Compra</h2>
          <p className="text-muted-foreground">Gestiona el abastecimiento y entrada de stock.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowCreateModal(true); }}
          className="flex items-center space-x-2 bg-accent text-accent-foreground px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Nueva Compra</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-foreground/5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">ID / Fecha</th>
                <th className="px-6 py-4">Proveedor</th>
                <th className="px-6 py-4">Estado</th>
                <th className="px-6 py-4 text-right">Total</th>
                <th className="px-6 py-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center animate-pulse">Cargando...</td></tr>
              ) : orders.map((order) => (
                <tr 
                  key={order.id} 
                  onClick={() => openViewModal(order)}
                  className="hover:bg-accent/5 cursor-pointer transition-all group active:scale-[0.99]"
                >
                  <td className="px-6 py-4">
                    <p className="font-mono text-xs font-bold text-accent">#{order.id.slice(0, 8)}</p>
                    <p className="text-xs text-muted-foreground">{new Date(order.order_date).toLocaleDateString()}</p>
                  </td>
                  <td className="px-6 py-4 font-semibold">{order.suppliers?.name || 'Eliminado'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center w-fit space-x-1 ${
                      order.status === 'recibido' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                    }`}>
                      {order.status === 'recibido' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      <span>{order.status}</span>
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-bold text-accent">${order.total_amount.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nueva Compra */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-4xl rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-bold">Registrar Compra</h3>
                <p className="text-sm text-muted-foreground">Ingresa stock al inventario.</p>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleCreateOrder} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <GlassSelect 
                  label="Proveedor"
                  options={suppliers}
                  value={supplierId}
                  onChange={setSupplierId}
                  placeholder="Seleccionar proveedor..."
                />
                <GlassSelect 
                  label="Almacén de Destino"
                  options={warehouses}
                  value={warehouseId}
                  onChange={setWarehouseId}
                  placeholder="Seleccionar bodega..."
                />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-glass-border pb-2">
                  <h4 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Items de la Compra</h4>
                  <button type="button" onClick={() => setItems([...items, { product_id: '', quantity: 1, unit_price: 0 }])} className="text-accent flex items-center space-x-1 text-xs font-bold hover:underline">
                    <PlusCircle className="w-4 h-4" /> <span>Añadir Producto</span>
                  </button>
                </div>
                {items.map((item, index) => (
                  <div key={index} className="grid grid-cols-12 gap-3 items-start bg-foreground/5 p-3 rounded-2xl border border-glass-border">
                    <div className="col-span-6">
                      <GlassSelect 
                        options={products.map(p => ({ id: p.id, name: `${p.name} (${p.sku})` }))}
                        value={item.product_id}
                        onChange={(val) => {
                          const newItems = [...items]
                          const prod = products.find(p => p.id === val)
                          newItems[index] = { ...newItems[index], product_id: val, unit_price: prod?.cost || 0 }
                          setItems(newItems)
                        }}
                        placeholder="Elegir producto..."
                      />
                    </div>
                    <div className="col-span-2">
                      <input type="number" min="1" className="w-full px-3 py-3 bg-background/50 rounded-xl border border-glass-border outline-none focus:border-accent transition-all font-bold" value={item.quantity} onChange={(e) => {
                        const newItems = [...items]
                        newItems[index].quantity = parseInt(e.target.value) || 1
                        setItems(newItems)
                      }} />
                    </div>
                    <div className="col-span-3">
                      <input type="number" step="0.01" className="w-full px-3 py-3 bg-background/50 rounded-xl border border-glass-border outline-none focus:border-accent transition-all font-bold text-accent" value={item.unit_price} onChange={(e) => {
                        const newItems = [...items]
                        newItems[index].unit_price = parseFloat(e.target.value) || 0
                        setItems(newItems)
                      }} />
                    </div>
                    <div className="col-span-1 flex justify-center pt-2">
                      <button type="button" onClick={() => setItems(items.filter((_, i) => i !== index))} className="p-2 text-red-500 hover:bg-red-500/10 rounded-xl transition-colors"><MinusCircle className="w-5 h-5" /></button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between items-center p-6 bg-accent/5 rounded-3xl border border-accent/20">
                <div>
                  <p className="text-xs text-muted-foreground uppercase font-black tracking-widest">Total de Inversión</p>
                  <p className="text-3xl font-black text-accent">${items.reduce((acc, item) => acc + (item.quantity * item.unit_price), 0).toFixed(2)}</p>
                </div>
                <button type="submit" disabled={saving} className="bg-accent text-accent-foreground px-10 py-4 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg shadow-accent/20 disabled:opacity-50">
                  {saving ? 'Procesando...' : 'Confirmar e Ingresar Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ver Detalles */}
      {viewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-2xl rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200">
            <button onClick={() => setViewOrder(null)} className="absolute top-6 right-6 p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-accent/10 rounded-2xl text-accent"><ShoppingBag className="w-6 h-6" /></div>
              <div>
                <h3 className="text-2xl font-bold">Órden de Compra #{viewOrder.id.slice(0, 8)}</h3>
                <p className="text-sm text-muted-foreground">{new Date(viewOrder.order_date).toLocaleString()}</p>
              </div>
            </div>

            <div className="p-4 bg-foreground/5 rounded-2xl border border-glass-border">
              <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Proveedor</p>
              <div className="flex items-center space-x-2">
                <Truck className="w-4 h-4 text-accent" />
                <p className="font-bold">{viewOrder.suppliers?.name}</p>
              </div>
            </div>

            <div className="border border-glass-border rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-foreground/5 font-bold uppercase text-[10px] tracking-widest text-muted-foreground">
                  <tr><th className="px-4 py-3 text-left">Ítem</th><th className="px-4 py-3 text-right">Cant.</th><th className="px-4 py-3 text-right">Costo Unit.</th><th className="px-4 py-3 text-right">Subtotal</th></tr>
                </thead>
                <tbody className="divide-y divide-glass-border">
                  {viewOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-medium">{item.products?.name}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">x{item.quantity}</td>
                      <td className="px-4 py-3 text-right font-medium">${item.unit_price.toFixed(2)}</td>
                      <td className="px-4 py-3 text-right font-bold text-accent">${item.total_price.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-4 border-t border-glass-border">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground text-right">Total Invertido</p>
                <p className="text-3xl font-black text-accent">${viewOrder.total_amount.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
