'use client'

import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, 
  Boxes,
  Users, 
  Truck, 
  Package, 
  Warehouse, 
  ArrowLeftRight, 
  ShoppingCart, 
  ShoppingBag, 
  Settings, 
  UserCog, 
  ShieldCheck, 
  ClipboardList, 
  BarChart3, 
  Tags,
  FileText,
  LogOut,
  ChevronDown,
  PieChart,
  Briefcase,
  Percent,
  RotateCcw,
  Zap,
  Ticket
} from 'lucide-react'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'

interface NavSubItem {
  name: string
  href: string
  icon: any
}

interface NavGroup {
  name: string
  icon: any
  items: NavSubItem[]
}

const navGroups: NavGroup[] = [
  {
    name: 'Análisis',
    icon: PieChart,
    items: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Reportes', href: '/reportes', icon: BarChart3 },
    ]
  },
  {
    name: 'Inventario',
    icon: Boxes,
    items: [
      { name: 'Productos', href: '/productos', icon: Package },
      { name: 'Categorías', href: '/categorias', icon: Tags },
      { name: 'Almacenes', href: '/almacenes', icon: Warehouse },
      { name: 'Movimientos', href: '/movimientos', icon: ArrowLeftRight },
    ]
  },
  {
    name: 'Comercial',
    icon: ShoppingCart,
    items: [
      { name: 'Ventas', href: '/ventas', icon: ShoppingCart },
      { name: 'Facturación', href: '/facturacion', icon: FileText },
      { name: 'Promociones', href: '/promociones', icon: Ticket },
      { name: 'Descuentos', href: '/descuentos', icon: Zap },
      { name: 'Devoluciones', href: '/devoluciones', icon: RotateCcw },
      { name: 'Clientes', href: '/clientes', icon: Users },
    ]
  },
  {
    name: 'Compras',
    icon: ShoppingBag,
    items: [
      { name: 'Órdenes', href: '/compras', icon: ShoppingBag },
      { name: 'Proveedores', href: '/proveedores', icon: Truck },
    ]
  },
  {
    name: 'Sistema',
    icon: Settings,
    items: [
      { name: 'Usuarios', href: '/usuarios', icon: UserCog },
      { name: 'Permisos', href: '/permisos', icon: ShieldCheck },
      { name: 'Auditoría', href: '/auditoria', icon: ClipboardList },
      { name: 'Configuración', href: '/configuracion', icon: Settings },
    ]
  }
]

export default function Sidebar() {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [openGroups, setOpenGroups] = useState<string[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  // Manejo del temporizador de 5 segundos
  useEffect(() => {
    if (!isHovered) {
      timerRef.current = setTimeout(() => {
        setIsCollapsed(true)
        setOpenGroups([]) // Cerrar submenús al colapsar
      }, 5000)
    } else {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      setIsCollapsed(false)
    }
  }, [isHovered])

  // Abrir automáticamente el grupo que contiene la ruta activa
  useEffect(() => {
    const activeGroup = navGroups.find(group => 
      group.items.some(item => item.href === pathname)
    )
    if (activeGroup && !isCollapsed) {
      setOpenGroups(prev => prev.includes(activeGroup.name) ? prev : [...prev, activeGroup.name])
    }
  }, [pathname, isCollapsed])

  const toggleGroup = (groupName: string) => {
    if (isCollapsed) return // No abrir submenús si está colapsado
    setOpenGroups(prev => 
      prev.includes(groupName) 
        ? prev.filter(g => g !== groupName) 
        : [...prev, groupName]
    )
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <aside 
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`h-screen glass-card border-r-0 rounded-r-3xl flex flex-col z-50 transition-all duration-500 ease-in-out relative ${
        isCollapsed ? 'w-24' : 'w-72'
      }`}
    >
      {/* Logo */}
      <div className={`p-8 transition-all duration-500 ${isCollapsed ? 'px-6' : 'px-8'}`}>
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-accent rounded-xl flex-shrink-0 flex items-center justify-center shadow-lg shadow-accent/20">
            <Briefcase className="w-6 h-6 text-accent-foreground" />
          </div>
          {!isCollapsed && (
            <h1 className="text-xl font-black tracking-tighter bg-gradient-to-br from-foreground to-foreground/50 bg-clip-text text-transparent">
              Nexus Pro
            </h1>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-4 space-y-2 no-scrollbar">
        {navGroups.map((group) => {
          const isOpen = openGroups.includes(group.name)
          const isAnyChildActive = group.items.some(item => item.href === pathname)

          return (
            <div key={group.name} className="space-y-1">
              {/* Group Header */}
              <button
                onClick={() => toggleGroup(group.name)}
                className={`w-full flex items-center rounded-2xl transition-all duration-300 ${
                  isCollapsed ? 'justify-center p-3' : 'px-4 py-3'
                } ${
                  isAnyChildActive && isCollapsed 
                    ? 'bg-accent/10 text-accent' 
                    : 'text-foreground/60 hover:bg-foreground/5 hover:text-foreground'
                }`}
              >
                <group.icon className={`w-5 h-5 flex-shrink-0 ${isAnyChildActive ? 'text-accent' : ''}`} />
                {!isCollapsed && (
                  <>
                    <span className={`ml-3 font-bold text-[10px] uppercase tracking-[0.2em] flex-1 text-left`}>
                      {group.name}
                    </span>
                    <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                  </>
                )}
              </button>

              {/* Group Items (Submenu) */}
              {!isCollapsed && isOpen && (
                <div className="pl-6 space-y-1 animate-in slide-in-from-top-2 duration-300">
                  {group.items.map((item) => {
                    const isActive = pathname === item.href
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center space-x-3 px-4 py-2.5 rounded-xl transition-all group ${
                          isActive 
                            ? 'text-accent font-bold bg-accent/5' 
                            : 'text-foreground/50 hover:text-foreground hover:bg-foreground/5'
                        }`}
                      >
                        <item.icon className={`w-4 h-4 transition-transform group-hover:scale-110 ${isActive ? 'scale-110' : ''}`} />
                        <span className="text-xs font-medium">{item.name}</span>
                        {isActive && (
                          <div className="ml-auto w-1 h-1 rounded-full bg-accent animate-pulse" />
                        )}
                      </Link>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="p-4 mt-auto border-t border-glass-border">
        <button
          onClick={handleSignOut}
          className={`w-full flex items-center rounded-2xl text-red-500 hover:bg-red-500/10 transition-all group ${
            isCollapsed ? 'justify-center p-3' : 'space-x-3 px-4 py-3'
          }`}
        >
          <LogOut className={`w-5 h-5 flex-shrink-0 transition-transform ${isCollapsed ? '' : 'group-hover:translate-x-1'}`} />
          {!isCollapsed && (
            <span className="font-bold text-xs uppercase tracking-widest">Salir</span>
          )}
        </button>
      </div>
    </aside>
  )
}
