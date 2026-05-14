'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Boxes, 
  Search, 
  Warehouse, 
  AlertTriangle, 
  ArrowRight,
  Filter
} from 'lucide-react'

interface StockItem {
  product_id: string
  products: {
    name: string
    sku: string
    min_stock: number
  }
  warehouse_id: string
  warehouses: {
    name: string
  }
  quantity: number
}

export default function InventarioConsolidadoPage() {
  const [stock, setStock] = useState<StockItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterLowStock, setFilterLowStock] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchStock()
  }, [])

  const fetchStock = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('product_stock')
      .select(`
        product_id,
        quantity,
        warehouse_id,
        products (name, sku, min_stock),
        warehouses (name)
      `)
      .order('quantity', { ascending: false })

    if (error) console.error('Error fetching stock:', error)
    else setStock(data as any || [])
    setLoading(false)
  }

  const filteredStock = stock.filter(item => {
    const matchesSearch = item.products.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         item.products.sku.toLowerCase().includes(searchTerm.toLowerCase())
    const isLow = item.quantity <= item.products.min_stock
    return matchesSearch && (!filterLowStock || isLow)
  })

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Inventario Consolidado</h2>
          <p className="text-muted-foreground">Vista detallada de existencias físicas por almacén.</p>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={() => setFilterLowStock(!filterLowStock)}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl border transition-all ${
              filterLowStock 
                ? 'bg-amber-500/10 border-amber-500 text-amber-500 font-bold' 
                : 'bg-foreground/5 border-glass-border text-muted-foreground hover:bg-foreground/10'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Stock Bajo</span>
          </button>
        </div>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border flex items-center space-x-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Filtrar por producto o SKU..." 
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
                <th className="px-6 py-4">Producto</th>
                <th className="px-6 py-4">Almacén</th>
                <th className="px-6 py-4 text-center">Stock Actual</th>
                <th className="px-6 py-4 text-center">Mínimo</th>
                <th className="px-6 py-4 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center animate-pulse">Cargando existencias...</td></tr>
              ) : filteredStock.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-muted-foreground">No se encontraron registros de inventario.</td></tr>
              ) : (
                filteredStock.map((item, index) => {
                  const isLow = item.quantity <= item.products.min_stock
                  return (
                    <tr key={index} className="hover:bg-foreground/5 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-bold">{item.products.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">{item.products.sku}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-2">
                          <Warehouse className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm font-medium">{item.warehouses.name}</span>
                        </div>
                      </td>
                      <td className={`px-6 py-4 text-center font-bold text-lg ${isLow ? 'text-amber-500' : 'text-foreground'}`}>
                        {item.quantity}
                      </td>
                      <td className="px-6 py-4 text-center text-xs text-muted-foreground font-bold uppercase tracking-tighter">
                        Min: {item.products.min_stock}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex justify-center">
                          {isLow ? (
                            <span className="px-3 py-1 bg-amber-500/10 text-amber-500 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center space-x-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Reabastecer</span>
                            </span>
                          ) : (
                            <span className="px-3 py-1 bg-emerald-500/10 text-emerald-500 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center space-x-1">
                              <Boxes className="w-3 h-3" />
                              <span>Suficiente</span>
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
