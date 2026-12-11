'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { LogOut, Package, ShoppingCart, Users, Tags, Menu, X, Truck } from 'lucide-react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth-context'
import { toast } from 'sonner'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()
  const { signOut } = useAuth()
  const [loggingOut, setLoggingOut] = useState(false)
  useEffect(() => setSidebarOpen(false), [pathname])

  const navLinks = [
    { href: '/admin', label: 'Dashboard', icon: Package },
    { href: '/admin/products', label: 'Products', icon: ShoppingCart },
    { href: '/admin/categories', label: 'Categories', icon: Tags },
    { href: '/admin/orders', label: 'Orders', icon: Package },
    { href: '/admin/delivery', label: 'Delivery Pricing', icon: Truck },
    { href: '/admin/customers', label: 'Customers', icon: Users },
  ]

  const handleLogout = async () => {
    if (loggingOut) return
    setLoggingOut(true)
    try {
      await signOut()
      setSidebarOpen(false)
      router.replace('/auth/login')
      router.refresh()
    } catch (error) {
      console.error('Logout error:', error)
      toast.error('Could not log out. Please try again.')
      setLoggingOut(false)
    }
  }

  return (
    <div className="flex h-screen bg-background flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b border-border bg-white">
        <h2 className="text-lg font-bold tracking-[0.16em] text-[#6b4b3a]">9TH</h2>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label={sidebarOpen ? 'Close admin navigation' : 'Open admin navigation'}
          aria-expanded={sidebarOpen}
          aria-controls="admin-navigation"
          className="p-2 hover:bg-gray-100 rounded-lg"
        >
          {sidebarOpen ? (
            <X className="h-6 w-6 text-[#0a192f]" />
          ) : (
            <Menu className="h-6 w-6 text-[#0a192f]" />
          )}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`${
        sidebarOpen ? 'block' : 'hidden'
      } md:block md:w-64 border-r border-border bg-white fixed md:sticky top-16 md:top-0 bottom-0 left-0 right-0 z-50 md:z-auto h-[calc(100dvh-4rem)] md:h-screen overflow-y-auto`}>
        <div className="flex flex-col h-full">
          <div className="p-6 border-b border-border hidden md:block">
            <h2 className="text-xl font-bold tracking-[0.12em] text-[#6b4b3a]">9TH COLLECTIVE ADMIN</h2>
          </div>

          <nav id="admin-navigation" aria-label="Admin navigation" className="flex flex-col gap-2 p-4 md:p-5">
            {navLinks.map((link) => {
              const Icon = link.icon
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setSidebarOpen(false)}
                >
                  <Button
                    variant="ghost"
                    className="w-full min-h-11 justify-start bg-transparent text-[#0a192f] hover:bg-transparent hover:text-[#6b4b3a] focus-visible:bg-transparent"
                  >
                    <Icon className="mr-2 h-4 w-4" />
                    <span className="text-sm md:text-base">{link.label}</span>
                  </Button>
                </Link>
              )
            })}
          </nav>

          <div className="border-t border-border p-4">
            <Button
              onClick={handleLogout}
              disabled={loggingOut}
              variant="outline"
              className="w-full justify-start bg-transparent text-[#0a192f] border-[#6b4b3a] hover:bg-transparent hover:text-[#6b4b3a] text-sm md:text-base"
            >
              <LogOut className="mr-2 h-4 w-4" />
              {loggingOut ? 'Logging out…' : 'Logout'}
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto w-full">
        <div className="p-3 sm:p-4 md:p-8">
          {children}
        </div>
      </main>

      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 md:hidden z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}
