'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Package, 
  TrendingUp, 
  AlertTriangle, 
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  ShoppingBag,
  ShoppingCart,
  Boxes,
  Clock
} from 'lucide-react'
import Link from 'next/link'

export default function DashboardPage() {
  const [stats, setStats] = useState({
    totalProducts: 0,
    monthlySales: 0,
    lowStockCount: 0,
    inventoryValue: 0
  })
  const [recentActivity, setRecentActivity] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    setLoading(true)
    
    // 1. Get current month range
    const now = new Date()
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()

    const [prodRes, salesRes, stockRes, activityRes] = await Promise.all([
      supabase.from('products').select('id'),
      supabase.from('sales_orders').select('total_amount').gte('order_date', firstDay),
      supabase.from('product_stock').select('quantity, products(min_stock, cost)'),
      supabase.from('inventory_transactions').select('*, products(name)').order('created_at', { ascending: false }).limit(5)
    ])

    // Calculations
    const totalProducts = prodRes.data?.length || 0
    const monthlySales = salesRes.data?.reduce((acc, curr) => acc + curr.total_amount, 0) || 0
    
    let lowStockCount = 0
    let inventoryValue = 0

    stockRes.data?.forEach((item: any) => {
      if (item.quantity <= item.products.min_stock) {
        lowStockCount++
      }
      inventoryValue += (item.quantity * item.products.cost)
    })

    setStats({ 
      totalProducts, 
      monthlySales, 
      lowStockCount, 
      inventoryValue 
    })
    setRecentActivity(activityRes.data || [])
    setLoading(false)
  }

  const statCards = [
    { name: 'Total Productos', value: stats.totalProducts, icon: Package, color: 'text-blue-500', bg: 'bg-blue-500/10', href: '/productos' },
    { name: 'Ventas del Mes', value: `$${stats.monthlySales.toLocaleString()}`, icon: TrendingUp, color: 'text-emerald-500', bg: 'bg-emerald-500/10', href: '/ventas' },
    { name: 'Stock Bajo', value: stats.lowStockCount, icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-500/10', href: '/inventario' },
    { name: 'Valor Inventario', value: `$${stats.inventoryValue.toLocaleString()}`, icon: DollarSign, color: 'text-purple-500', bg: 'bg-purple-500/10', href: '/inventario' },
  ]

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Panel de Control</h2>
          <p className="text-muted-foreground">Resumen ejecutivo del estado de tu negocio en tiempo real.</p>
        </div>
        <button 
          onClick={fetchDashboardData}
          className="p-2 hover:bg-foreground/5 rounded-full transition-colors"
          title="Actualizar datos"
        >
          <Clock className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => (
          <Link href={stat.href} key={stat.name} className="glass-card p-6 rounded-3xl space-y-4 hover:translate-y-[-4px] transition-all group">
            <div className="flex items-center justify-between">
              <div className={`p-3 rounded-2xl ${stat.bg} ${stat.color}`}>
                <stat.icon className="w-6 h-6" />
              </div>
              <ArrowUpRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">{stat.name}</p>
              <h3 className="text-2xl font-bold">{loading ? '...' : stat.value}</h3>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Gráfico de barras simplificado para tendencia de inventario */}
        <div className="lg:col-span-2 glass-card rounded-3xl p-8 flex flex-col space-y-6">
          <div className="flex justify-between items-center">
            <h4 className="font-bold">Capacidad de Almacén</h4>
            <div className="flex space-x-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">
              <span className="flex items-center"><div className="w-2 h-2 rounded-full bg-accent mr-2" /> Ocupación (%)</span>
            </div>
          </div>
          <div className="flex-1 min-h-[300px] flex items-end justify-between px-4 pb-4">
            {/* Visualización placeholder de barras */}
            {[65, 40, 85, 30, 95, 50, 70].map((h, i) => (
              <div key={i} className="w-12 bg-foreground/5 rounded-xl relative group transition-all hover:bg-accent/20 cursor-default overflow-hidden" style={{ height: '100%' }}>
                <div className="absolute bottom-0 left-0 w-full bg-accent rounded-t-lg transition-all duration-1000" style={{ height: loading ? '0%' : `${h}%` }} />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-[10px] font-black text-accent">{h}%</span>
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between px-2 text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
            <span>Lunes</span><span>Martes</span><span>Mié</span><span>Jue</span><span>Vie</span><span>Sáb</span><span>Dom</span>
          </div>
        </div>

        {/* Últimas Transacciones Reales */}
        <div className="glass-card rounded-3xl p-8 space-y-6">
          <div className="flex items-center justify-between">
            <h4 className="font-bold">Actividad Reciente</h4>
            <Link href="/movimientos" className="text-xs font-bold text-accent hover:underline">Ver todo</Link>
          </div>
          <div className="space-y-6">
            {loading ? (
              Array(3).fill(0).map((_, i) => (
                <div key={i} className="flex space-x-4 animate-pulse">
                  <div className="w-11 h-11 bg-foreground/5 rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-1/2 bg-foreground/5 rounded" />
                    <div className="h-2 w-3/4 bg-foreground/5 rounded" />
                  </div>
                </div>
              ))
            ) : recentActivity.length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-12">No hay movimientos recientes.</p>
            ) : (
              recentActivity.map((act, i) => (
                <div key={i} className="flex space-x-4">
                  <div className={`p-3 rounded-2xl h-fit ${
                    act.type === 'entrada' ? 'bg-emerald-500/10 text-emerald-500' : 
                    act.type === 'salida' ? 'bg-blue-500/10 text-blue-500' : 
                    'bg-amber-500/10 text-amber-500'
                  }`}>
                    {act.type === 'entrada' ? <ShoppingBag className="w-5 h-5" /> : 
                     act.type === 'salida' ? <ShoppingCart className="w-5 h-5" /> : 
                     <Boxes className="w-5 h-5" />}
                  </div>
                  <div className="flex-1 space-y-0.5">
                    <p className="text-sm font-bold leading-none truncate">{act.products?.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {act.type === 'entrada' ? 'Entrada de' : act.type === 'salida' ? 'Venta de' : 'Ajuste de'} {Math.abs(act.quantity)} unidades
                    </p>
                    <p className="text-[10px] text-muted-foreground/50 font-bold uppercase">
                      {new Date(act.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
