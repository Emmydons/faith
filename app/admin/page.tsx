'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'

export default function AdminDashboard() {
  const { user, profile, loading } = useAuth()
  const router = useRouter()
  
  const [stats, setStats] = useState<{
    totalProducts: number
    totalOrders: number
    totalCustomers: number
    acceptedOrders: number
    completedOrders: number
    cancelledOrders: number
    totalRevenue: number
    chartData: Array<{ date: string; sales: number }>
  }>({
    totalProducts: 0,
    totalOrders: 0,
    totalCustomers: 0,
    acceptedOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalRevenue: 0,
    chartData: []
  })
  const [pageLoading, setPageLoading] = useState(true)

  useEffect(() => {
    if (!loading && (!user || !profile?.is_admin)) {
      router.push('/')
      return
    }

    if (user && profile?.is_admin) {
      fetchDashboardData()
    }
  }, [user, profile, loading, router])

  const fetchDashboardData = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch('/api/admin/dashboard/stats', {
        headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to fetch dashboard stats');
      }

      setStats(prev => ({
        ...prev,
        ...data.data,
      }));
    } catch (err) {
      console.error('Error fetching dashboard:', err);
    } finally {
      setPageLoading(false);
    }
  }

  if (loading) {
    return null // Don't show loading, just show nothing while auth checks
  }

  if (!user || !profile?.is_admin) {
    return null
  }

  const { totalProducts, totalOrders, totalCustomers, acceptedOrders, completedOrders, cancelledOrders, totalRevenue, chartData } = stats

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 md:mb-12">
          <p className="text-sm font-semibold tracking-[0.2em] text-[#6b4b3a]">9TH COLLECTIVE ADMIN</p>
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-black text-[#0a192f] tracking-tight">Admin Dashboard</h1>
          <p className="text-slate-500 mt-2 text-sm md:text-base">Welcome back! Here's your sales overview.</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 lg:gap-4 mb-4 sm:mb-6 md:mb-8 lg:mb-12">
          <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-lg p-3 sm:p-4 md:p-5 shadow-lg hover:shadow-xl transition-shadow">
            <h3 className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider truncate">Total Products</h3>
            <p className="text-2xl sm:text-3xl font-black text-[#0a192f]">{totalProducts || 0}</p>
            <p className="text-xs text-primary font-semibold mt-1 line-clamp-1">Active in store</p>
          </div>

          <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-lg p-3 sm:p-4 md:p-5 shadow-lg hover:shadow-xl transition-shadow">
            <h3 className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider truncate">Total Orders</h3>
            <p className="text-2xl sm:text-3xl font-black text-[#0a192f]">{totalOrders || 0}</p>
            <p className="text-xs text-primary font-semibold mt-1 line-clamp-1">All time</p>
          </div>

          <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-lg p-3 sm:p-4 md:p-5 shadow-lg hover:shadow-xl transition-shadow">
            <h3 className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider truncate">Accepted</h3>
            <p className="text-2xl sm:text-3xl font-black text-[#702538]">{acceptedOrders || 0}</p>
            <p className="text-xs text-[#702538] font-semibold mt-1 line-clamp-1">Processing</p>
          </div>

          <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-lg p-3 sm:p-4 md:p-5 shadow-lg hover:shadow-xl transition-shadow">
            <h3 className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider truncate">Completed</h3>
            <p className="text-2xl sm:text-3xl font-black text-[#702538]">{completedOrders || 0}</p>
            <p className="text-xs text-[#702538] font-semibold mt-1 line-clamp-1">Delivered</p>
          </div>

          <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-lg p-3 sm:p-4 md:p-5 shadow-lg hover:shadow-xl transition-shadow">
            <h3 className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider truncate">Cancelled</h3>
            <p className="text-2xl sm:text-3xl font-black text-red-600">{cancelledOrders || 0}</p>
            <p className="text-xs text-red-600 font-semibold mt-1 line-clamp-1">Cancelled</p>
          </div>

          <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-lg p-3 sm:p-4 md:p-5 shadow-lg hover:shadow-xl transition-shadow">
            <h3 className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider truncate">Customers</h3>
            <p className="text-2xl sm:text-3xl font-black text-[#0a192f]">{totalCustomers || 0}</p>
            <p className="text-xs text-primary font-semibold mt-1 line-clamp-1">Active</p>
          </div>

          <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-lg p-3 sm:p-4 md:p-5 shadow-lg hover:shadow-xl transition-shadow">
            <h3 className="text-xs font-bold text-slate-600 mb-2 uppercase tracking-wider truncate">Revenue</h3>
            <p className="text-xl sm:text-2xl font-black text-[#0a192f] truncate">₦{(totalRevenue / 1000).toFixed(1)}k</p>
            <p className="text-xs text-primary font-semibold mt-1 line-clamp-1">Completed</p>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3 lg:gap-8">
          {/* Sales Trend Chart */}
          <div className="lg:col-span-2">
            <Card className="bg-white/40 backdrop-blur-xl border-white/60">
              <CardHeader className="p-3 sm:p-4 md:p-5">
                <CardTitle className="text-base sm:text-lg font-bold text-[#0a192f]">Sales Trend (Last 7 Days)</CardTitle>
              </CardHeader>
              <CardContent className="p-3 sm:p-4 md:p-5">
                <ResponsiveContainer width="100%" height={200} minHeight={180}>
                  <BarChart data={chartData} margin={{ top: 5, right: 10, left: -25, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" stroke="#64748b" tick={{ fontSize: 11 }} />
                    <YAxis stroke="#64748b" tick={{ fontSize: 11 }} width={40} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', fontSize: '12px' }}
                      formatter={(value) => `₦${(value as number).toFixed(2)}`}
                    />
                    <Bar dataKey="sales" fill="#702538" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Sales Summary */}
          <div className="bg-white/40 backdrop-blur-xl border border-white/60 rounded-lg p-4 sm:p-5 md:p-6 shadow-lg lg:h-fit">
            <h3 className="text-base sm:text-lg font-bold text-[#0a192f] mb-3 md:mb-4 uppercase tracking-wider">Sales Summary</h3>
            <div className="space-y-3 md:space-y-4">
              <div>
                <p className="text-xs sm:text-sm text-slate-600 mb-1">7-Day Revenue</p>
                <p className="text-lg sm:text-xl font-black text-[#702538]">₦{chartData.reduce((sum, d) => sum + d.sales, 0).toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs sm:text-sm text-slate-600 mb-1">Average Daily</p>
                <p className="text-lg sm:text-xl font-black text-[#0a192f]">₦{(chartData.reduce((sum, d) => sum + d.sales, 0) / (chartData.length || 1)).toFixed(2)}</p>
              </div>
              <div>
                <p className="text-xs sm:text-sm text-slate-600 mb-1">Top Sale Day</p>
                <p className="text-lg sm:text-xl font-black text-[#ff7a00]">₦{Math.max(...chartData.map(d => d.sales), 0).toFixed(2)}</p>
              </div>
              <div className="pt-2 md:pt-3 border-t border-white/40">
                <p className="text-xs sm:text-sm font-semibold text-slate-600">Total Orders</p>
                <p className="text-2xl sm:text-3xl font-black text-[#0a192f] mt-1">{totalOrders}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
