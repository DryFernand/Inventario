'use client'

import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Search, Check } from 'lucide-react'

interface Option {
  id: string
  name: string
}

interface GlassSelectProps {
  options: Option[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label?: string
  disabled?: boolean
  searchable?: boolean
}

export default function GlassSelect({ 
  options, 
  value, 
  onChange, 
  placeholder = "Seleccionar...", 
  label,
  disabled = false,
  searchable = true
}: GlassSelectProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedOption = options.find(opt => opt.id === value)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filteredOptions = options.filter(opt => 
    opt.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="space-y-1 relative w-full" ref={containerRef}>
      {label && (
        <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground ml-1">
          {label}
        </label>
      )}
      
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-4 py-3 bg-foreground/5 rounded-xl border flex items-center justify-between transition-all outline-none ${
          isOpen ? 'border-accent ring-1 ring-accent' : 'border-glass-border hover:border-accent/50'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <span className={`truncate ${selectedOption ? 'text-foreground font-medium' : 'text-muted-foreground'}`}>
          {selectedOption ? selectedOption.name : placeholder}
        </span>
        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 w-full mt-2 bg-background border border-glass-border rounded-2xl shadow-2xl z-[100] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          {searchable && (
            <div className="p-2 border-b border-glass-border bg-foreground/5">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <input
                  type="text"
                  autoFocus
                  placeholder="Buscar..."
                  className="w-full pl-9 pr-4 py-2 bg-background/50 rounded-lg text-sm outline-none border border-transparent focus:border-accent/30"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          )}
          
          <div className="max-h-[250px] overflow-y-auto no-scrollbar py-1">
            {filteredOptions.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-muted-foreground italic">
                No se encontraron resultados
              </div>
            ) : (
              filteredOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onChange(opt.id)
                    setIsOpen(false)
                    setSearchTerm('')
                  }}
                  className={`w-full px-4 py-2.5 text-left flex items-center justify-between transition-colors hover:bg-accent hover:text-accent-foreground ${
                    value === opt.id ? 'bg-accent/10 text-accent font-bold' : 'text-foreground'
                  }`}
                >
                  <span className="text-sm truncate capitalize">{opt.name}</span>
                  {value === opt.id && <Check className="w-3.5 h-3.5" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
