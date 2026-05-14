'use client'

import React, { useState } from 'react'
import { 
  BarChart3, 
  FileText, 
  Download, 
  Calendar, 
  Filter,
  ArrowRight,
  TrendingUp,
  Package,
  ShoppingCart
} from 'lucide-react'

export default function ReportesPage() {
  const [reportType, setReportType] = useState('ventas')
  const [dateRange, setDateRange] = useState('month')

  const reports = [
    { id: 'ventas', name: 'Reporte de Ventas', icon: TrendingUp, desc: 'Análisis detallado de ingresos y facturación.', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { id: 'inventario', name: 'Valor de Inventario', icon: Package, desc: 'Estado actual del stock y valoración de activos.', color: 'text-blue-500', bg: 'bg-blue-500/10' },
    { id: 'compras', name: 'Historial de Compras', icon: ShoppingCart, desc: 'Gastos en abastecimiento y relación con proveedores.', color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { id: 'kardex', name: 'Movimientos Kardex', icon: FileText, desc: 'Trazabilidad completa de entradas y salidas.', color: 'text-amber-500', bg: 'bg-amber-500/10' },
  ]

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Reportes e Inteligencia</h2>
        <p className="text-muted-foreground">Genera reportes detallados y analiza el rendimiento de tu negocio.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {reports.map((report) => (
          <button 
            key={report.id}
            onClick={() => setReportType(report.id)}
            className={`glass-card p-6 rounded-3xl text-left transition-all border-2 ${
              reportType === report.id ? 'border-accent ring-2 ring-accent/20 translate-y-[-4px]' : 'border-transparent hover:border-glass-border'
            }`}
          >
            <div className={`p-3 rounded-2xl w-fit mb-4 ${report.bg} ${report.color}`}>
              <report.icon className="w-6 h-6" />
            </div>
            <h3 className="font-bold mb-1">{report.name}</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">{report.desc}</p>
          </button>
        ))}
      </div>

      <div className="glass-card rounded-3xl p-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-foreground/5 p-2 rounded-xl border border-glass-border">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <select 
                className="bg-transparent text-sm font-medium outline-none"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
              >
                <option value="today">Hoy</option>
                <option value="week">Esta Semana</option>
                <option value="month">Este Mes</option>
                <option value="year">Este Año</option>
                <option value="custom">Rango Personalizado</option>
              </select>
            </div>
            <button className="flex items-center space-x-2 px-4 py-2 bg-foreground/5 rounded-xl border border-glass-border text-sm font-medium hover:bg-foreground/10 transition-all">
              <Filter className="w-4 h-4" />
              <span>Más Filtros</span>
            </button>
          </div>

          <div className="flex items-center space-x-3">
            <button className="flex items-center space-x-2 px-6 py-3 bg-foreground text-background rounded-2xl font-bold text-sm hover:opacity-90 transition-all">
              <Download className="w-4 h-4" />
              <span>Exportar PDF</span>
            </button>
            <button className="flex items-center space-x-2 px-6 py-3 bg-emerald-500 text-white rounded-2xl font-bold text-sm hover:opacity-90 transition-all shadow-lg shadow-emerald-500/20">
              <Download className="w-4 h-4" />
              <span>Exportar Excel</span>
            </button>
          </div>
        </div>

        {/* Vista Previa de Reporte Placeholder */}
        <div className="border border-glass-border rounded-3xl overflow-hidden">
          <div className="bg-foreground/5 p-6 border-b border-glass-border flex justify-between items-center">
            <h4 className="font-bold uppercase text-xs tracking-widest text-muted-foreground">Vista Previa: {reports.find(r => r.id === reportType)?.name}</h4>
            <span className="text-[10px] font-bold text-accent bg-accent/10 px-2 py-1 rounded">Previsualización en tiempo real</span>
          </div>
          <div className="p-12 text-center space-y-4">
            <div className="w-20 h-20 bg-foreground/5 rounded-full flex items-center justify-center mx-auto">
              <BarChart3 className="w-10 h-10 text-muted-foreground animate-bounce" />
            </div>
            <div>
              <p className="font-bold text-xl">Procesando datos del reporte...</p>
              <p className="text-muted-foreground text-sm max-w-xs mx-auto">Se están recopilando los registros para generar la vista detallada de {reportType}.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            { label: 'Total de Registros', value: '1,248', color: 'text-foreground' },
            { label: 'Promedio de Valor', value: '$45.20', color: 'text-emerald-500' },
            { label: 'Tendencia General', value: '+15.2%', color: 'text-accent' },
          ].map((stat, i) => (
            <div key={i} className="p-6 bg-foreground/5 rounded-2xl border border-glass-border space-y-1">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
