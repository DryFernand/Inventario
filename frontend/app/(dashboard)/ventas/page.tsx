'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  ShoppingCart, 
  Search, 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Clock,
  X,
  User,
  Package,
  ArrowRight,
  AlertCircle,
  Tag,
  Ticket,
  Zap
} from 'lucide-react'
import GlassSelect from '@/components/ui/GlassSelect'

interface Product {
  id: string
  name: string
  price: number
  sku: string
  category_id: string
}

interface SaleItem {
  product_id: string
  quantity: number
  original_price: number
  price: number // Este será el precio con descuento si aplica
  product_name?: string
  category_id?: string
}

export default function VentasPage() {
  const [sales, setSales] = useState<any[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [customers, setCustomers] = useState<any[]>([])
  const [warehouses, setWarehouses] = useState<any[]>([])
  const [priceAdjustments, setPriceAdjustments] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false)
  
  // Form State
  const [customerId, setCustomerId] = useState('')
  const [guestName, setGuestName] = useState('')
  const [warehouseId, setWarehouseId] = useState('')
  const [selectedItems, setSelectedItems] = useState<SaleItem[]>([])
  const [saving, setSaving] = useState(false)

  // Discount/Promo State
  const [discountCode, setDiscountCode] = useState('')
  const [appliedPromo, setAppliedPromo] = useState<any>(null)
  const [promoError, setPromoError] = useState('')

  const supabase = createClient()

  useEffect(() => {
    fetchInitialData()
  }, [])

  const fetchInitialData = async () => {
    setLoading(true)
    const [salesRes, prodRes, custRes, whRes, adjRes] = await Promise.all([
      supabase.from('sales_orders').select('*, customers(name)').order('created_at', { ascending: false }),
      supabase.from('products').select('id, name, price, sku, category_id'),
      supabase.from('customers').select('id, name'),
      supabase.from('warehouses').select('id, name'),
      supabase.from('price_adjustments').select(`
        *,
        adjustment_categories(category_id),
        adjustment_products(product_id)
      `).eq('is_active', true)
    ])

    setSales(salesRes.data || [])
    setProducts(prodRes.data || [])
    setCustomers(custRes.data || [])
    setWarehouses(whRes.data || [])
    setPriceAdjustments(adjRes.data || [])
    setLoading(false)
  }

  // Función para calcular el precio final de un producto considerando descuentos automáticos
  const getDiscountedPrice = (product: Product) => {
    let bestPrice = product.price

    priceAdjustments.forEach(adj => {
      const isProductMatch = adj.adjustment_products.some((ap: any) => ap.product_id === product.id)
      const isCategoryMatch = adj.adjustment_categories.some((ac: any) => ac.category_id === product.category_id)
      const isGlobal = adj.adjustment_products.length === 0 && adj.adjustment_categories.length === 0

      if (isProductMatch || isCategoryMatch || isGlobal) {
        let currentDiscount = adj.type === 'porcentaje' 
          ? (product.price * adj.value / 100) 
          : adj.value
        
        let newPrice = Math.max(0, product.price - currentDiscount)
        if (newPrice < bestPrice) bestPrice = newPrice
      }
    })

    return bestPrice
  }

  const addItem = (product: Product) => {
    const finalPrice = getDiscountedPrice(product)
    const existing = selectedItems.find(item => item.product_id === product.id)
    
    if (existing) {
      setSelectedItems(selectedItems.map(item => 
        item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ))
    } else {
      setSelectedItems([...selectedItems, { 
        product_id: product.id, 
        quantity: 1, 
        original_price: product.price,
        price: finalPrice, 
        product_name: product.name,
        category_id: product.category_id
      }])
    }
  }

  const applyPromo = async () => {
    if (!discountCode) return
    setPromoError('')
    
    const { data, error } = await supabase
      .from('discounts')
      .select('*')
      .eq('code', discountCode.toUpperCase())
      .eq('is_active', true)
      .single()

    if (error || !data) {
      setPromoError('Cupón no válido.')
      setAppliedPromo(null)
      return
    }

    setAppliedPromo(data)
  }

  const calculateTotals = () => {
    let subtotal = selectedItems.reduce((acc, item) => acc + (item.price * item.quantity), 0)
    let promoDiscount = 0

    if (appliedPromo) {
      if (appliedPromo.product_id) {
        const target = selectedItems.find(i => i.product_id === appliedPromo.product_id)
        if (target) {
          const itemTotal = target.price * target.quantity
          promoDiscount = appliedPromo.type === 'porcentaje' ? (itemTotal * appliedPromo.value / 100) : appliedPromo.value
        }
      } else if (appliedPromo.category_id) {
        const categoryItems = selectedItems.filter(i => i.category_id === appliedPromo.category_id)
        const categoryTotal = categoryItems.reduce((acc, i) => acc + (i.price * i.quantity), 0)
        promoDiscount = appliedPromo.type === 'porcentaje' ? (categoryTotal * appliedPromo.value / 100) : appliedPromo.value
      } else {
        promoDiscount = appliedPromo.type === 'porcentaje' ? (subtotal * appliedPromo.value / 100) : appliedPromo.value
      }
    }

    return { subtotal, promoDiscount, total: Math.max(0, subtotal - promoDiscount) }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedItems.length === 0 || !warehouseId) return
    setSaving(true)

    const { subtotal, promoDiscount, total } = calculateTotals()

    const { data: order, error: orderError } = await supabase.from('sales_orders').insert([{
      customer_id: customerId || null,
      customer_name: guestName || null,
      warehouse_id: warehouseId,
      total_amount: total,
      discount_id: appliedPromo?.id || null,
      discount_amount: promoDiscount,
      status: 'pendiente'
    }]).select().single()

    if (orderError) {
      alert('Error: ' + orderError.message)
    } else {
      const itemsToInsert = selectedItems.map(item => ({
        sales_order_id: order.id,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.price,
        total_price: item.price * item.quantity
      }))

      await supabase.from('sales_order_items').insert(itemsToInsert)
      setShowCreateModal(false)
      resetForm()
      fetchInitialData()
    }
    setSaving(false)
  }

  const resetForm = () => {
    setCustomerId('')
    setGuestName('')
    setWarehouseId('')
    setSelectedItems([])
    setDiscountCode('')
    setAppliedPromo(null)
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Ventas y Cotizaciones</h2>
          <p className="text-muted-foreground">Registra nuevas ventas con descuentos automáticos y cupones.</p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="flex items-center space-x-2 bg-foreground text-background px-6 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg"
        >
          <Plus className="w-5 h-5" />
          <span>Nueva Venta</span>
        </button>
      </div>

      {/* Lista de Ventas (Igual que antes) */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-foreground/5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Fecha</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4 text-center">Estado</th>
                <th className="px-6 py-4 text-right">Total</th>
                <th className="px-6 py-4">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center animate-pulse">Cargando...</td></tr>
              ) : sales.map((sale) => (
                <tr key={sale.id} className="hover:bg-foreground/5 transition-all">
                  <td className="px-6 py-4 text-sm">{new Date(sale.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4 font-medium">{sale.customer_name || sale.customers?.name || 'Consumidor Final'}</td>
                  <td className="px-6 py-4 text-center">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                      sale.status === 'pendiente' ? 'bg-amber-500/10 text-amber-500' : 'bg-emerald-500/10 text-emerald-500'
                    }`}>
                      {sale.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right font-black">${sale.total_amount.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    {sale.status === 'pendiente' && (
                      <button onClick={() => {}} className="bg-emerald-500 text-white px-3 py-1 rounded-lg text-xs font-bold">Aprobar</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nueva Venta */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-6xl rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 shadow-2xl flex flex-col md:flex-row gap-8 max-h-[90vh] overflow-y-auto">
            <button onClick={() => setShowCreateModal(false)} className="absolute top-6 right-6 p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            
            {/* Punto de Venta */}
            <div className="flex-1 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold">Punto de Venta</h3>
                <div className="flex items-center space-x-2 text-amber-500 bg-amber-500/10 px-3 py-1.5 rounded-xl border border-amber-500/20">
                  <Zap className="w-4 h-4" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Descuentos Activos</span>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <GlassSelect 
                  label="Cliente"
                  options={customers}
                  value={customerId}
                  onChange={(val) => { setCustomerId(val); setGuestName(''); }}
                />
                <div className="space-y-1">
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground ml-1">Casual</label>
                  <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent" value={guestName} onChange={(e) => { setGuestName(e.target.value); setCustomerId(''); }} />
                </div>
              </div>

              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input type="text" placeholder="Buscar productos..." className="w-full pl-10 pr-4 py-3 bg-foreground/5 border-b border-glass-border outline-none" />
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 h-[400px] overflow-y-auto no-scrollbar pr-2 pb-4">
                  {products.map(p => {
                    const discountedPrice = getDiscountedPrice(p)
                    const hasDiscount = discountedPrice < p.price
                    return (
                      <button key={p.id} onClick={() => addItem(p)} className="p-4 bg-foreground/5 border border-glass-border rounded-2xl text-left hover:border-accent transition-all relative overflow-hidden group">
                        {hasDiscount && <div className="absolute top-2 right-2"><Zap className="w-3 h-3 text-amber-500 fill-amber-500" /></div>}
                        <p className="font-bold text-sm truncate">{p.name}</p>
                        <div className="mt-2 flex items-baseline space-x-2">
                          <span className="text-sm font-black">${discountedPrice.toFixed(2)}</span>
                          {hasDiscount && <span className="text-[10px] text-muted-foreground line-through">${p.price.toFixed(2)}</span>}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Panel de Totales */}
            <div className="w-full md:w-80 bg-foreground/5 rounded-3xl p-6 flex flex-col space-y-4 border border-glass-border">
              <h4 className="font-black text-xs uppercase tracking-widest text-muted-foreground">Carrito de Venta</h4>
              
              <div className="flex-1 space-y-3 overflow-y-auto no-scrollbar">
                {selectedItems.map((item, idx) => (
                  <div key={idx} className="bg-background/40 p-4 rounded-2xl space-y-1 border border-glass-border/20">
                    <div className="flex justify-between items-start">
                      <p className="font-bold text-xs truncate max-w-[120px]">{item.product_name}</p>
                      <button onClick={() => setSelectedItems(selectedItems.filter((_, i) => i !== idx))}><Trash2 className="w-3.5 h-3.5 text-red-500 opacity-50 hover:opacity-100" /></button>
                    </div>
                    <div className="flex justify-between items-end">
                      <p className="text-[10px] text-muted-foreground">Cant: {item.quantity}</p>
                      <div className="text-right">
                        <p className="text-xs font-black">${(item.price * item.quantity).toFixed(2)}</p>
                        {item.price < item.original_price && <p className="text-[8px] text-amber-500 font-bold uppercase">Oferta Aplicada</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Cupón */}
              <div className="pt-4 border-t border-glass-border space-y-2">
                <div className="flex space-x-2">
                  <input type="text" placeholder="¿Tienes un cupón?" className="flex-1 px-3 py-2 bg-background border border-glass-border rounded-xl text-xs font-bold uppercase" value={discountCode} onChange={(e) => setDiscountCode(e.target.value)} />
                  <button onClick={applyPromo} className="p-2 bg-accent text-white rounded-xl"><Ticket className="w-4 h-4" /></button>
                </div>
                {appliedPromo && <div className="flex items-center justify-between p-2 bg-emerald-500/10 rounded-lg"><span className="text-[10px] font-black text-emerald-600 uppercase">Cupón Aplicado</span><button onClick={() => setAppliedPromo(null)}><X className="w-3 h-3 text-emerald-600" /></button></div>}
              </div>

              {/* Totales Finales */}
              <div className="space-y-2 pt-4 border-t border-glass-border">
                {(() => {
                  const { subtotal, promoDiscount, total } = calculateTotals()
                  return (
                    <>
                      <div className="flex justify-between text-[10px] font-black uppercase text-muted-foreground tracking-widest"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                      {promoDiscount > 0 && <div className="flex justify-between text-[10px] font-black uppercase text-emerald-500"><span>Cupón Promo</span><span>-${promoDiscount.toFixed(2)}</span></div>}
                      <div className="flex justify-between text-2xl font-black text-foreground pt-2"><span>Total</span><span>${total.toFixed(2)}</span></div>
                    </>
                  )
                })()}
              </div>

              <GlassSelect label="Origen" options={warehouses} value={warehouseId} onChange={setWarehouseId} placeholder="Almacén..." />

              <button onClick={handleSubmit} disabled={saving || selectedItems.length === 0} className="w-full bg-foreground text-background py-5 rounded-2xl font-black uppercase tracking-[0.2em] hover:opacity-90 transition-all shadow-xl disabled:opacity-50">
                {saving ? 'Cerrando...' : 'Finalizar Venta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
