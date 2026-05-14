'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Settings, 
  Building2, 
  Globe, 
  CreditCard, 
  Bell, 
  Palette,
  Save,
  CheckCircle2,
  Loader2
} from 'lucide-react'

export default function ConfiguracionPage() {
  const [activeTab, setActiveTab] = useState('general')
  const [isSaved, setIsSaved] = useState(false)
  const [loading, setLoading] = useState(false)
  
  // Settings State
  const [itbisRate, setItbisRate] = useState('18')
  const [companyName, setCompanyName] = useState('Inventario Pro S.A.')
  const [companyRnc, setCompanyRnc] = useState('1-01-12345-6')

  const supabase = createClient()

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    const { data } = await supabase.from('settings').select('*')
    if (data) {
      const itbis = data.find(s => s.id === 'itbis_rate')
      if (itbis) setItbisRate(itbis.value)
    }
  }

  const handleSave = async () => {
    setLoading(true)
    
    // Save ITBIS to DB
    const { error } = await supabase
      .from('settings')
      .upsert({ id: 'itbis_rate', value: itbisRate })

    if (error) {
      alert('Error al guardar: ' + error.message)
    } else {
      setIsSaved(true)
      setTimeout(() => setIsSaved(false), 3000)
    }
    setLoading(false)
  }

  const tabs = [
    { id: 'general', name: 'General', icon: Building2 },
    { id: 'apariencia', name: 'Apariencia', icon: Palette },
    { id: 'pagos', name: 'Impuestos y Moneda', icon: CreditCard },
    { id: 'notificaciones', name: 'Notificaciones', icon: Bell },
  ]

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Configuración</h2>
          <p className="text-muted-foreground">Ajusta los parámetros globales de tu sistema fiscal y operativo.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={loading}
          className="flex items-center space-x-2 bg-accent text-accent-foreground px-8 py-3 rounded-2xl font-bold hover:opacity-90 transition-all shadow-lg shadow-accent/20 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (isSaved ? <CheckCircle2 className="w-5 h-5" /> : <Save className="w-5 h-5" />)}
          <span>{isSaved ? 'Guardado' : 'Guardar Cambios'}</span>
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div className="lg:w-64 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl transition-all ${
                activeTab === tab.id 
                  ? 'bg-accent text-accent-foreground font-bold shadow-md' 
                  : 'text-muted-foreground hover:bg-foreground/5'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span className="text-sm">{tab.name}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 glass-card rounded-3xl p-8 space-y-8">
          {activeTab === 'general' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-300">
              <h4 className="text-xl font-bold border-b border-glass-border pb-4">Información de la Empresa</h4>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Nombre de la Organización</label>
                  <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">ID Fiscal / RNC</label>
                  <input type="text" className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border outline-none focus:border-accent" value={companyRnc} onChange={(e) => setCompanyRnc(e.target.value)} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'pagos' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-300">
              <h4 className="text-xl font-bold border-b border-glass-border pb-4 text-accent">Configuración Fiscal (ITBIS)</h4>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2 p-6 bg-accent/5 border border-accent/20 rounded-3xl">
                  <label className="text-xs font-black uppercase tracking-widest text-accent mb-2 block">Tasa de ITBIS Global (%)</label>
                  <div className="flex items-center space-x-4">
                    <input 
                      type="number" 
                      className="flex-1 text-3xl font-black bg-transparent outline-none text-foreground" 
                      value={itbisRate} 
                      onChange={(e) => setItbisRate(e.target.value)} 
                    />
                    <span className="text-4xl font-black text-muted-foreground">%</span>
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-4 uppercase font-bold tracking-tight">
                    * Este valor se aplicará a todos los productos marcados como "Gravados" en las facturas.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'apariencia' && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-300 text-center py-12">
              <div className="p-6 rounded-full bg-accent/10 text-accent w-fit mx-auto mb-4">
                <Palette className="w-12 h-12" />
              </div>
              <h4 className="text-2xl font-bold">Personalización de Interfaz</h4>
              <p className="text-muted-foreground max-w-sm mx-auto">Próximamente podrás cambiar los colores primarios y el logo del sistema.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
