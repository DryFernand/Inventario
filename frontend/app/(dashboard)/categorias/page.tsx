'use client'

import React, { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { Plus, Search, Edit2, Trash2, X, ChevronRight, Tags } from 'lucide-react'

interface Category {
  id: string
  name: string
  description: string
  created_at: string
}

export default function CategoriasPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  
  // Form state
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  const supabase = createClient()

  useEffect(() => {
    fetchCategories()
  }, [])

  const fetchCategories = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('name', { ascending: true })

    if (error) console.error('Error fetching categories:', error)
    else setCategories(data || [])
    setLoading(false)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    const categoryData = { name, description }

    let error
    if (editingCategory) {
      const { error: err } = await supabase.from('categories').update(categoryData).eq('id', editingCategory.id)
      error = err
    } else {
      const { error: err } = await supabase.from('categories').insert([categoryData])
      error = err
    }

    if (error) alert('Error: ' + error.message)
    else {
      setShowModal(false)
      resetForm()
      fetchCategories()
    }
    setSaving(false)
  }

  const handleDelete = async () => {
    if (!editingCategory) return
    if (!confirm('¿Estás seguro de eliminar esta categoría?')) return

    setSaving(true)
    const { error } = await supabase.from('categories').delete().eq('id', editingCategory.id)
    if (error) alert('Error al eliminar: ' + error.message)
    else {
      setShowModal(false)
      fetchCategories()
    }
    setSaving(false)
  }

  const openEditModal = (category: Category) => {
    setEditingCategory(category)
    setName(category.name)
    setDescription(category.description || '')
    setShowModal(true)
  }

  const resetForm = () => {
    setEditingCategory(null)
    setName('')
    setDescription('')
  }

  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Categorías</h2>
          <p className="text-muted-foreground">Gestiona las clasificaciones de tus productos.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center space-x-2 bg-accent text-accent-foreground px-6 py-3 rounded-2xl font-semibold hover:opacity-90 transition-all shadow-lg shadow-accent/20"
        >
          <Plus className="w-5 h-5" />
          <span>Nueva Categoría</span>
        </button>
      </div>

      <div className="glass-card rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-glass-border">
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Buscar categorías..." 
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
                <th className="px-6 py-4">Nombre</th>
                <th className="px-6 py-4">Descripción</th>
                <th className="px-6 py-4">Fecha de Creación</th>
                <th className="px-6 py-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border">
              {loading ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center animate-pulse">Cargando...</td></tr>
              ) : filteredCategories.length === 0 ? (
                <tr><td colSpan={4} className="px-6 py-12 text-center text-muted-foreground">No hay registros.</td></tr>
              ) : (
                filteredCategories.map((category) => (
                  <tr 
                    key={category.id} 
                    onClick={() => openEditModal(category)}
                    className="hover:bg-accent/5 cursor-pointer transition-all group active:scale-[0.99]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-foreground/5 group-hover:bg-accent/20 rounded-lg transition-colors">
                          <Tags className="w-5 h-5 text-muted-foreground group-hover:text-accent" />
                        </div>
                        <span className="font-semibold">{category.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">{category.description || '-'}</td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {new Date(category.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-all" />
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
          <div className="glass-card w-full max-w-lg rounded-3xl p-8 space-y-6 relative animate-in fade-in zoom-in duration-200 shadow-2xl">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-2xl font-bold">{editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}</h3>
                <p className="text-muted-foreground text-sm">Define la clasificación para tus productos.</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-foreground/5 rounded-full"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Nombre de la Categoría</label>
                <input 
                  type="text" 
                  required
                  className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all"
                  placeholder="Ej. Bebidas, Electrónica..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Descripción (Opcional)</label>
                <textarea 
                  className="w-full px-4 py-3 bg-foreground/5 rounded-xl border border-glass-border focus:border-accent outline-none transition-all min-h-[100px]"
                  placeholder="Breve descripción de la categoría..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              {editingCategory && (
                <div className="pt-4 border-t border-glass-border">
                  <button 
                    type="button"
                    onClick={handleDelete}
                    className="w-full flex items-center justify-center space-x-2 py-3 text-red-500 bg-red-500/10 rounded-xl font-bold hover:bg-red-500/20 transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Eliminar Categoría</span>
                  </button>
                </div>
              )}

              <button 
                type="submit"
                disabled={saving}
                className="w-full bg-accent text-accent-foreground py-4 rounded-2xl font-bold hover:opacity-90 active:scale-[0.98] transition-all shadow-lg shadow-accent/20"
              >
                {saving ? 'Guardando...' : (editingCategory ? 'Actualizar Cambios' : 'Crear Categoría')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
