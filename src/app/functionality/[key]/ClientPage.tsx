'use client'

import VisitorCount from '@/components/VisitorCount'

import React from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { LayoutDashboard, Calculator, Crosshair, Type, Scale, CaseSensitive, ListOrdered, BarChart3, Truck, Trash2, AlertCircle, CheckCircle, Filter, Image as ImageIcon, Globe, Star, Hammer, Search, Activity, Users, Box, Warehouse, FileText, Tags } from 'lucide-react'
import { useSettings } from '@/components/SettingsProvider'
import TopAdBar from '@/components/TopAdBar'
import ImageAdSlot from '@/components/ImageAdSlot'
import { ChevronDown } from 'lucide-react'
import ToolContainer from '@/components/ToolContainer'
import { DEFAULT_NAV_ITEMS, DEFAULT_TOOLS, DEFAULT_CATEGORIES, DEFAULT_SITE_SETTINGS, ensureNavItems } from '@/lib/constants'
import { PERSONAL_TOP_CATEGORY_KEY, PERSONAL_TOP_CATEGORY_LABEL, PERSONAL_TOP_LIMIT, getPersonalTopModules, recordPersonalToolVisit, subscribePersonalToolUsage } from '@/lib/personal-top-tools'

const TOP_CATEGORY = { key: PERSONAL_TOP_CATEGORY_KEY, label: PERSONAL_TOP_CATEGORY_LABEL, order: -1 }

export default function ClientPage({ 
  initialModules = [], 
  initialNavItems = [], 
  initialCategories = [] 
}: { 
  initialModules?: any[], 
  initialNavItems?: any[], 
  initialCategories?: any[] 
}) {
  const { key } = useParams<{ key: string }>()
  const { settings } = useSettings()
  const [modules, setModules] = React.useState<any[]>(initialModules.length ? initialModules : DEFAULT_TOOLS)
  const [navItems, setNavItems] = React.useState<any[]>(initialNavItems.length ? initialNavItems : DEFAULT_NAV_ITEMS)
  const [categories, setCategories] = React.useState<any[]>(initialCategories.length ? initialCategories : DEFAULT_CATEGORIES)
  const [personalUsageVersion, setPersonalUsageVersion] = React.useState(0)
  const safeKey = typeof key === 'string' ? key : Array.isArray(key) ? key[0] : ''
  const personalTopModules = React.useMemo(() => getPersonalTopModules(modules, PERSONAL_TOP_LIMIT), [modules, personalUsageVersion])
  const displayCategories = React.useMemo(() => (
    (personalTopModules.length > 0 ? [TOP_CATEGORY, ...categories] : categories)
      .slice()
      .sort((a: any, b: any) => Number(a.order || 0) - Number(b.order || 0))
  ), [categories, personalTopModules])

  const iconMap: Record<string, any> = {
    'ad-calc': Calculator,
    'amazon-ads-analyzer': BarChart3,
    'amazon-bulk-ads-tool': BarChart3,
    'cpc-compass': Crosshair,
    'editor': Type,
    'unit': Scale,
    'case': CaseSensitive,
    'word-count': ListOrdered,
    'char-count': BarChart3,
    'delivery': Truck,
    'amazon-jp-fba-calculator': Truck,
    'amazon-eu-fba-calculator': Truck,
    'returns-v2': Trash2,
    'listing-check': LayoutDashboard,
    'forbidden-words': AlertCircle,
    'text-compare': Search,
    'duplicate-remover': CheckCircle,
    'content-filter': Filter,
    'image-resizer': ImageIcon,
    'image-compression': ImageIcon,
    'image-to-pdf-batch': ImageIcon,
    'pdf-image-watermark-redaction': FileText,
    'image-info-viewer': ImageIcon,
    'image-label-adder': ImageIcon,
    'avif-image-converter': ImageIcon,
    'image-batch-renamer': ImageIcon,
    'txt-excel-batch-converter': FileText,
    'certification-directory': FileText,
    'amazon-global': Globe,
    'rating-sales-reverse': Star,
    'max-reserve-fee': Calculator,
    'keyword-strategy': Filter,
    'search-term-volatility': Activity,
    'partner-equity-calculator': Users,
    'carton-calc-advanced': Box,
    'natural-traffic-tool': BarChart3,
    'freight-invoice-studio': FileText,
    'sqp-lens': BarChart3,
    'amazon-fee-visualizer': Calculator,
    'amazon-sales-dashboard': BarChart3,
    'amazon-label-sorter': FileText,
    'freight-rate-radar': Truck,
    'fba-warehouses': Warehouse,
    'fba-label-editor': FileText,
    'amazon-promotion-stacking': Tags,
    'storage-fee-calc': Warehouse,
    'storage-fee-analyzer': Warehouse,
  }

  const titleOverride: Record<string, string> = {
    'listing-check': 'Listing自检工具（新规）'
  }

  React.useEffect(() => {
    if (safeKey) recordPersonalToolVisit(safeKey)
  }, [key])

  const externalTool = React.useMemo(
    () => modules.find((m: any) => m.key === safeKey && m.href && m.isExternal),
    [modules, safeKey]
  )

  React.useEffect(() => {
    if (externalTool?.href) {
      window.location.replace(externalTool.href)
    }
  }, [externalTool])

  React.useEffect(() => {
    return subscribePersonalToolUsage(() => setPersonalUsageVersion((value) => value + 1))
  }, [])

  React.useEffect(() => {
    const currentTool = modules.find((m: any) => m.key === key)
    if (currentTool) {
      const siteName = settings?.siteName || DEFAULT_SITE_SETTINGS.siteName
      const newTitle = `${titleOverride[currentTool.key] || currentTool.title} - ${siteName}`
      
      // Immediate update
      if (document.title !== newTitle) {
        document.title = newTitle
      }

      // Delayed update to handle Next.js router transitions
      const timer = setTimeout(() => {
        if (document.title !== newTitle) {
          document.title = newTitle
        }
      }, 100)
      
      return () => clearTimeout(timer)
    }
  }, [key, modules, settings])

  React.useEffect(() => {
    if (initialCategories.length === 0) {
      (async () => {
        try {
          const r = await fetch('/api/published/categories', { cache: 'no-store' })
          const d = await r.json()
          if (Array.isArray(d) && d.length > 0) setCategories(d)
        } catch {}
      })()
    }
  }, [initialCategories])

  React.useEffect(() => { 
    if (initialModules.length === 0) {
      (async () => { 
        try { 
          const r = await fetch('/api/published/modules', { cache: 'no-store' });
          const d = await r.json(); 
          const arr = Array.isArray(d) ? d : []; 
          let merged = arr.filter((m:any)=>m.status !== '下架')
          if (merged.length === 0) {
            merged = DEFAULT_TOOLS
          } else {
            const keys = new Set(merged.map((x: any) => x.key))
            for (const t of DEFAULT_TOOLS) {
              if (!keys.has(t.key)) merged.push(t)
            }
          }
          merged = merged.map((m: any) => {
            if (m.key === 'word-count' && m.status === '维护') {
              return { ...m, status: '启用' }
            }
            return m
          })
          setModules(merged) 
        } catch {} 
      })() 
    }
  }, [initialModules])

  React.useEffect(() => { 
    if (initialNavItems.length === 0) {
      try { 
        const raw = (settings as any).navigation; 
        const arr = raw ? JSON.parse(String(raw)) : []; 
        setNavItems(ensureNavItems(Array.isArray(arr) && arr.length > 0 ? arr : DEFAULT_NAV_ITEMS)) 
      } catch {} 
    } else {
      // If props provided, use them, but check if settings updated? 
      // Actually settings.navigation might come from SettingsProvider which is client side updated context.
      // So we should probably listen to settings.navigation if available.
      if ((settings as any).navigation) {
         try {
           const raw = (settings as any).navigation
           const arr = JSON.parse(String(raw))
           if (Array.isArray(arr) && arr.length > 0) setNavItems(ensureNavItems(arr))
         } catch {}
      }
    }
  }, [settings, initialNavItems])

  const renderTool = () => {
    if (externalTool?.href) {
      return (
        <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <h1 className="text-2xl font-bold text-slate-900">正在打开 {titleOverride[externalTool.key] || externalTool.title}</h1>
          <p className="mt-3 text-slate-600">如果没有自动跳转，请直接打开独立页面。</p>
          <a
            href={externalTool.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors"
          >
            新窗口打开
          </a>
        </div>
      )
    }

    return <ToolContainer activeTab={safeKey} />
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="h-14 bg-[#5b5bd6] text-white flex items-center px-10 shadow-md z-20">
        <div className={`flex items-center gap-2 font-bold text-lg`}>
          <div className="bg-white/20 p-1 rounded"><LayoutDashboard className="h-5 w-5" /></div>
          <span>{settings.siteName || DEFAULT_SITE_SETTINGS.siteName}</span>
        </div>
        <nav className="ml-auto mr-6 flex items-center gap-6">
          <Link href="/" className="text-sm text-white/90 hover:text-white">首页</Link>
          {navItems.map((item:any) => {
            const isFuncMenu = String(item.label || '').includes('功能分类') || String(item.id || '') === 'functionality'
            if (isFuncMenu) {
              return (
                <div key={item.id || 'function-menu'} className="relative group">
                  <Link href="/functionality" className="text-sm text-white/90 hover:text-white flex items-center gap-1 cursor-pointer">
                    {item.label || '功能分类'}
                    <ChevronDown className="h-4 w-4 transition-transform group-hover:rotate-180" />
                  </Link>
                  <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-lg shadow-lg overflow-hidden z-50 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 max-h-[80vh] overflow-y-auto">
                    <div className="p-2 space-y-2">
                      {displayCategories
                        .map(cat => {
                        const catModules = (cat.key === PERSONAL_TOP_CATEGORY_KEY ? personalTopModules : modules
                          .filter((m: any) => m.status !== '下架' && (m.category === cat.key || (!m.category && cat.key === 'text-data'))))
                          .slice()
                          .sort((a: any, b: any) => Number(a.order || 0) - Number(b.order || 0))
                        if (catModules.length === 0) return null
                        return (
                          <div key={cat.key}>
                            <div className="px-3 py-1 text-xs font-semibold text-gray-400 uppercase">{cat.label}</div>
                            {catModules.map((m: any) => {
                              const I = iconMap[m.key] || Hammer
                              const label = titleOverride[m.key] || m.title
                              return m.href ? (
                                <a
                                  key={m.key}
                                  href={m.href}
                                  target={m.isExternal ? '_blank' : '_self'}
                                  rel={m.isExternal ? 'noopener noreferrer' : undefined}
                                  className="flex items-center gap-2 w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors cursor-pointer"
                                >
                                  <I className="h-4 w-4" />
                                  <span>{label}</span>
                                </a>
                              ) : (
                                <Link key={m.key} href={`/functionality/${m.key}`} className="flex items-center gap-2 w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors cursor-pointer">
                                  <I className="h-4 w-4" />
                                  <span>{label}</span>
                                </Link>
                              )
                            })}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              )
            }
            return item.isExternal ? (
              <a key={item.id} href={item.href || '#'} target="_blank" rel="noopener noreferrer" className="text-sm text-white/90 hover:text-white">{item.label}</a>
            ) : (
              <a key={item.id} href={item.href || '/'} className="text-sm text-white/90 hover:text-white">{item.label}</a>
            )
          })}
        </nav>
      </header>
      <TopAdBar />
      <main className="flex-1 p-8">
        <div className={key === 'amazon-ads-analyzer' || key === 'amazon-bulk-ads-tool' ? "w-full" : "max-w-7xl mx-auto"}>
          {renderTool()}
          <ImageAdSlot placement="detail-bottom" />
        </div>
      </main>
      <div className="mt-auto text-center py-6">
        <footer className="text-xs text-gray-400">
          {(settings as any).copyrightText || DEFAULT_SITE_SETTINGS.copyrightText}
          <span className="mx-2">|</span>
          <a href="/privacy" className="hover:text-blue-600">隐私说明</a>
          <VisitorCount />
        </footer>
        <div className="mt-2 text-xs text-gray-500">
          <span>友情链接： </span>
          <a href="https://amzlink.top/" target="_blank" rel="noopener noreferrer" className="hover:text-blue-600">
            跨境乐趣园
          </a>
        </div>
      </div>
    </div>
  )
}
