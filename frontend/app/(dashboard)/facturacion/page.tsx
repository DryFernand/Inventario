'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  FileText, 
  Search, 
  Printer, 
  Download, 
  CheckCircle2, 
  User,
  ChevronRight,
  X,
  Loader2
} from 'lucide-react'

interface Invoice {
  id: string
  invoice_number: number
  created_at: string
  sales_orders: {
    id: string
    total_amount: number
    customer_name: string | null
    customers: { name: string } | null
    items: {
      id: string
      quantity: number
      unit_price: number
      total_price: number
      products: { name: string, sku: string, has_itbis: boolean } | null
    }[]
  }
}

export default function FacturacionPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [itbisRate, setItbisRate] = useState(18)
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null)
  
  const supabase = createClient()

  useEffect(() => {
    fetchInitialData()
  }, [])

  const fetchInitialData = async () => {
    setLoading(true)
    
    // 1. Obtener ITBIS global de settings
    const { data: settingsData } = await supabase
      .from('settings')
      .select('value')
      .eq('id', 'itbis_rate')
      .single()
    
    if (settingsData) setItbisRate(parseFloat(settingsData.value))

    // 2. Obtener Facturas con Items y Productos
    const { data, error } = await supabase
      .from('invoices')
      .select(`
        *,
        sales_orders (
          id,
          total_amount,
          customer_name,
          customers ( name ),
          items:sales_order_items (
            id,
            quantity,
            unit_price,
            total_price,
            products ( name, sku, has_itbis )
          )
        )
      `)
      .order('invoice_number', { ascending: false })

    if (error) console.error('Error fetching invoices:', error)
    else setInvoices(data as any || [])
    
    setLoading(false)
  }

  const calculateInvoiceTotals = (invoice: Invoice) => {
    let subtotal = 0
    let totalItbis = 0
    const rate = itbisRate / 100

    invoice.sales_orders.items.forEach(item => {
      const itemTotal = item.total_price
      if (item.products?.has_itbis) {
        // El precio ya incluye ITBIS en este sistema (Precio Final)
        // Desglosamos: PrecioSinITBIS = Total / (1 + tasa)
        const priceWithoutTax = itemTotal / (1 + rate)
        const taxAmount = itemTotal - priceWithoutTax
        subtotal += priceWithoutTax
        totalItbis += taxAmount
      } else {
        subtotal += itemTotal
      }
    })

    return { subtotal, totalItbis, total: invoice.sales_orders.total_amount }
  }

  const filteredInvoices = invoices.filter(inv => {
    const customerName = inv.sales_orders?.customer_name || inv.sales_orders?.customers?.name || ''
    return customerName.toLowerCase().includes(searchTerm.toLowerCase()) || 
           inv.invoice_number.toString().includes(searchTerm)
  })

  return (
    <div className="space-y-8 animate-in fade-in duration-500 print:hidden">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Facturación Fiscal</h2>
          <p className="text-muted-foreground">Emisión de comprobantes con desglose de ITBIS ({itbisRate}%).</p>
        </div>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border">
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar por factura o cliente..." 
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
                <th className="px-6 py-4">Nº Factura</th>
                <th className="px-6 py-4">Cliente</th>
                <th className="px-6 py-4 text-center">Fecha</th>
                <th className="px-6 py-4 text-right">Monto</th>
                <th className="px-6 py-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center animate-pulse"><Loader2 className="w-8 h-8 animate-spin mx-auto text-accent" /></td></tr>
              ) : filteredInvoices.map((inv) => (
                <tr 
                  key={inv.id} 
                  onClick={() => setSelectedInvoice(inv)}
                  className="hover:bg-accent/5 cursor-pointer transition-all group"
                >
                  <td className="px-6 py-4">
                    <span className="font-mono font-bold text-accent">FAC-{inv.invoice_number.toString().padStart(6, '0')}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <User className="w-3 h-3 text-muted-foreground" />
                      <span className="font-medium">
                        {inv.sales_orders?.customer_name || inv.sales_orders?.customers?.name || 'Consumidor Final'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center text-sm text-muted-foreground">
                    {new Date(inv.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right font-black text-emerald-500">
                    ${inv.sales_orders?.total_amount.toFixed(2)}
                  </td>
                  <td className="px-6 py-4">
                    <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* Modal de Factura Detallada */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/95 backdrop-blur-xl overflow-y-auto">
          <div className="bg-white text-slate-900 w-full max-w-2xl rounded-xl shadow-2xl p-10 space-y-8 relative my-8 flex flex-col">
            <button 
              onClick={() => setSelectedInvoice(null)} 
              className="absolute -top-10 right-0 p-2 text-white hover:bg-white/10 rounded-full print:hidden transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Cabecera */}
            <div className="flex justify-between items-start border-b-2 border-slate-900 pb-6">
              <div className="space-y-3">
                <div className="bg-slate-900 text-white px-3 py-1.5 inline-block">
                  <h1 className="text-xl font-black tracking-tighter uppercase italic">Nexus Pro</h1>
                </div>
                <div className="text-[10px] font-bold uppercase tracking-tight text-slate-700 leading-relaxed">
                  <p>Calle Comercial #123, Suite 400</p>
                  <p>Ciudad Capital, RD</p>
                  <p>Tel: (555) 000-1122 | RNC: 1-01-00000-1</p>
                </div>
              </div>
              <div className="text-right space-y-1">
                <h2 className="text-2xl font-black uppercase tracking-tighter">Factura</h2>
                <p className="font-mono text-sm font-bold bg-slate-100 px-2 py-0.5 inline-block text-slate-900">
                  № FAC-{selectedInvoice.invoice_number.toString().padStart(6, '0')}
                </p>
                <div className="pt-2 text-[9px] font-bold uppercase text-slate-500">
                  <p>Emisión: {new Date(selectedInvoice.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            {/* Info Cliente */}
            <div className="grid grid-cols-2 gap-8 py-2">
              <div className="space-y-1">
                <h3 className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">Cliente</h3>
                <p className="text-lg font-black border-l-4 border-slate-900 pl-3">
                  {selectedInvoice.sales_orders?.customer_name || selectedInvoice.sales_orders?.customers?.name || 'Consumidor Final'}
                </p>
              </div>
              <div className="text-right flex flex-col justify-end">
                <div className="inline-block self-end px-4 py-1 bg-emerald-500 text-white text-[9px] font-black uppercase tracking-widest rounded">
                  Crédito Fiscal
                </div>
              </div>
            </div>

            {/* Tabla de Productos Detallada */}
            <div className="flex-1">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-900 text-[9px] font-black uppercase tracking-widest text-slate-900 text-left">
                    <th className="py-2">Descripción</th>
                    <th className="py-2 text-center w-16">Cant.</th>
                    <th className="py-2 text-right w-20">P. Unit</th>
                    <th className="py-2 text-right w-20">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedInvoice.sales_orders.items.map((item) => {
                    const hasItbis = item.products?.has_itbis
                    return (
                      <tr key={item.id} className="text-xs">
                        <td className="py-3">
                          <p className="font-bold text-slate-900 capitalize">{item.products?.name}</p>
                          {hasItbis && <span className="text-[8px] font-bold text-emerald-600 uppercase tracking-tighter">Gravado ({itbisRate}%)</span>}
                        </td>
                        <td className="py-3 text-center font-bold">x{item.quantity}</td>
                        <td className="py-3 text-right font-medium">${item.unit_price.toFixed(2)}</td>
                        <td className="py-3 text-right font-black">${item.total_price.toFixed(2)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Totales Fiscales */}
            <div className="pt-6 border-t-2 border-slate-900">
              <div className="flex justify-between items-start">
                <div className="max-w-xs text-[8px] text-slate-400 font-bold uppercase leading-relaxed italic">
                  <p>* Precios incluyen ITBIS cuando aplica.</p>
                </div>
                <div className="w-56 space-y-2">
                  {(() => {
                    const totals = calculateInvoiceTotals(selectedInvoice)
                    return (
                      <>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-500 font-black uppercase text-[8px] tracking-widest">Subtotal</span>
                          <span className="font-bold">${totals.subtotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-500 font-black uppercase text-[8px] tracking-widest">ITBIS ({itbisRate}%)</span>
                          <span className="font-bold">${totals.totalItbis.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center bg-slate-900 text-white p-4">
                          <span className="font-black uppercase text-[10px] tracking-[0.2em]">Total</span>
                          <span className="text-xl font-black font-mono">${totals.total.toFixed(2)}</span>
                        </div>
                      </>
                    )
                  })()}
                </div>
              </div>
            </div>

            {/* Acciones flotantes */}
            <div className="absolute bottom-6 -right-16 flex flex-col space-y-3 print:hidden">
              <button 
                onClick={() => window.print()}
                className="p-3 bg-slate-900 text-white rounded-full shadow-2xl hover:scale-110 transition-all"
                title="Imprimir"
              >
                <Printer className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
