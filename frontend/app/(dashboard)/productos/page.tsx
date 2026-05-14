'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Plus, Search, Package, Edit2, Trash2, X, Filter, Barcode, ChevronRight } from 'lucide-react'
import GlassSelect from '@/components/ui/GlassSelect'

interface Product {
  id: string
  sku: string
  name: string
  description: string
  price: number
  cost: number
  min_stock: number
  unit: string
  category_id: string
  categories: { name: string } | null
}

interface Category {
  id: string
  name: string
}

export default function ProductosPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  
  // Form state
  const [sku, setSku] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [price, setPrice] = useState(0)
  const [cost, setCost] = useState(0)
  const [minStock, setMinStock] = useState(0)
  const [unit, setUnit] = useState('unidad')
  const [hasItbis, setHasItbis] = useState(true)
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    const [prodRes, catRes] = await Promise.all([
      supabase.from('products').select('*, categories(name)').order('name', { ascending: true }),
      supabase.from('categories').select('id, name').order('name', { ascending: true })
    ])

    if (prodRes.error) console.error('Error fetching products:', prodRes.error)
    else setProducts(prodRes.data as unknown as Product[] || [])

    if (catRes.error) console.error('Error fetching categories:', catRes.error)
    else setCategories(catRes.data || [])

    setLoading(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    const productData: any = { 
      name, 
      description, 
      category_id: categoryId || null, 
      price, 
      cost, 
      min_stock: minStock,
      unit,
      has_itbis: hasItbis
    }

    if (editingProduct) {
      productData.sku = sku
    }

    let error
    if (editingProduct) {
      const { error: err } = await supabase
        .from('products')
        .update(productData)
        .eq('id', editingProduct.id)
      error = err
    } else {
      const { error: err } = await supabase
        .from('products')
        .insert([productData])
      error = err
    }

    if (error) {
      alert('Error al guardar: ' + error.message)
    } else {
      setShowModal(false)
      resetForm()
      fetchData()
    }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!editingProduct) return
    if (!confirm('¿Estás seguro de eliminar este producto? Esta acción no se puede deshacer.')) return

    setSaving(true)
    const { error } = await supabase.from('products').delete().eq('id', editingProduct.id)
    if (error) {
      alert('Error al eliminar: ' + error.message)
    } else {
      setShowModal(false)
      resetForm()
      fetchData()
    }
    setSaving(false)
  }

  const openEditModal = (product: Product) => {
    setEditingProduct(product)
    setSku(product.sku)
    setName(product.name)
    setDescription(product.description || '')
    setCategoryId(product.category_id || '')
    setPrice(product.price)
    setCost(product.cost)
    setMinStock(product.min_stock)
    setUnit(product.unit || 'unidad')
    setHasItbis((product as any).has_itbis ?? true)
    setShowModal(true)
  }

  const resetForm = () => {
    setEditingProduct(null)
    setSku('')
    setName('')
    setDescription('')
    setCategoryId('')
    setPrice(0)
    setCost(0)
    setMinStock(0)
    setUnit('unidad')
    setHasItbis(true)
  }

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Productos</h2>
          <p className="text-muted-foreground">Catálogo central de artículos y mercancía.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center space-x-2 bg-accent text-accent-foreground px-6 py-3 rounded-2xl font-semibold hover:opacity-90 transition-all shadow-lg shadow-accent/20"
        >
          <Plus className="w-5 h-5" />
          <span>Nuevo Producto</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border flex items-center space-x-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar por nombre o SKU..." 
              className="w-full pl-12 pr-4 py-3 bg-foreground/5 rounded-xl border border-transparent focus:border-accent outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-foreground/5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-4">Producto</th>
                <th className="px-6 py-4 font-mono">SKU</th>
                <th className="px-6 py-4">Categoría</th>
                <th className="px-6 py-4 text-right">Precio</th>
                <th className="px-6 py-4 text-right">Costo</th>
                <th className="px-6 py-4 text-center w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground animate-pulse">Cargando...</td></tr>
              ) : filteredProducts.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-muted-foreground">No se encontraron productos.</td></tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr 
                    key={product.id} 
                    onClick={() => openEditModal(product)}
                    className="hover:bg-accent/5 cursor-pointer transition-all group active:scale-[0.99]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-foreground/5 group-hover:bg-accent/20 rounded-lg transition-colors">
                          <Package className="w-5 h-5 text-muted-foreground group-hover:text-accent" />
                        </div>
                        <span className="font-semibold">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-muted-foreground">{product.sku}</td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-accent/10 text-accent rounded-full text-[10px] font-bold uppercase">
                        {product.categories?.name || 'Sin categoría'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-emerald-500">${product.price.toFixed(2)}</td>
                    <td className="px-6 py-4 text-right text-muted-foreground">${product.cost.toFixed(2)}</td>
                    <td className="px-6 py-4 text-center">
                      <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all translate-x-[-10px] group-hover:translate-x-0" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
          <div className="glass-card w-full max-w-2xl rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-bold">{editingProduct ? 'Detalles del Producto' : 'Nuevo Producto'}</h3>
                <p className="text-muted-foreground text-sm">Gestiona la información técnica del artículo.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSave} className="grid grid-cols-2 gap-6">
              <div className="col-span-2 space-y-2">
                <label className="text-sm font-medium ml-1">Nombre del Producto</label>
                <input 
                  type="text" 
                  required
                  className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all"
                  placeholder="Ej. Laptop Gaming X-Pro"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="col-span-1">
                <GlassSelect 
                  label="Categoría"
                  options={categories}
                  value={categoryId}
                  onChange={setCategoryId}
                  placeholder="Elegir categoría..."
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium ml-1">Unidad de Medida</label>
                <input 
                  type="text" 
                  className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all"
                  placeholder="unidad, kg, caja..."
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium ml-1">Precio de Venta</label>
                <input 
                  type="number" 
                  step="0.01"
                  required
                  className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all font-bold text-emerald-500"
                  value={price || ''}
                  onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium ml-1">Costo de Compra</label>
                <input 
                  type="number" 
                  step="0.01"
                  required
                  className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all"
                  value={cost || ''}
                  onChange={(e) => setCost(parseFloat(e.target.value) || 0)}
                />
              </div>

              <div className="space-y-2 col-span-1">
                <label className="text-sm font-medium ml-1">Stock Mínimo (Alerta)</label>
                <input 
                  type="number" 
                  className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all font-bold"
                  value={minStock || ''}
                  onChange={(e) => setMinStock(parseInt(e.target.value) || 0)}
                />
              </div>

              <div className="col-span-1 flex items-center justify-center">
                <label className="flex items-center space-x-3 cursor-pointer group p-4 bg-accent/5 rounded-2xl border border-accent/20 hover:border-accent transition-all w-full mt-6">
                  <input 
                    type="checkbox" 
                    className="w-5 h-5 accent-accent" 
                    checked={hasItbis}
                    onChange={(e) => setHasItbis(e.target.checked)}
                  />
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-accent">Grava ITBIS</span>
                    <span className="text-[10px] text-muted-foreground uppercase tracking-tight">Impuesto en factura</span>
                  </div>
                </label>
              </div>

              <div className="col-span-2 space-y-2">
                <label className="text-sm font-medium ml-1">Descripción</label>
                <textarea 
                  className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all min-h-[80px]"
                  placeholder="Detalles adicionales..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {editingProduct && (
                <div className="col-span-2 p-4 bg-red-500/5 rounded-2xl border border-red-500/20 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-red-500 uppercase tracking-tight">Zona de Peligro</p>
                    <p className="text-xs text-muted-foreground">Esta acción eliminará el producto permanentemente.</p>
                  </div>
                  <button type="button" onClick={handleDelete} className="flex items-center space-x-2 px-4 py-2 bg-red-500 text-white rounded-xl text-xs font-bold hover:bg-red-600 transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                </div>
              )}

              <div className="col-span-2 pt-4">
                <button 
                  type="submit"
                  disabled={saving}
                  className="w-full bg-accent text-accent-foreground py-4 rounded-2xl font-bold hover:opacity-90 active:scale-[0.98] transition-all shadow-lg shadow-accent/20"
                >
                  {saving ? 'Guardando...' : (editingProduct ? 'Actualizar Cambios' : 'Crear Producto')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
