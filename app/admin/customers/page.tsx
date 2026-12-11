'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'

export default function AdminCustomers() {
  const { user, profile, loading } = useAuth()
  const router = useRouter()
  const [customers, setCustomers] = useState<any[]>([])
  const [pageLoading, setPageLoading] = useState(true)
  const [page, setPage] = useState(0)
  const itemsPerPage = 20

  useEffect(() => {
    if (!loading && (!user || !profile?.is_admin)) {
      router.push('/auth/login')
      return
    }

    if (user && profile?.is_admin) {
      fetchCustomers()
    }
  }, [user, profile, loading, router])

  const fetchCustomers = async () => {
    try {
      const from = page * itemsPerPage
      const to = from + itemsPerPage - 1
      const { data, error } = await supabase
        .from('users_profile')
        .select('id, full_name, email, phone, address, city, created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) {
        console.error('Error fetching customers:', error)
      } else {
        setCustomers(data || [])
      }
    } catch (err) {
      console.error('Exception fetching customers:', err)
    } finally {
      setPageLoading(false)
    }
  }

  if (loading) {
    return null
  }

  return (
    <div className="p-4 md:p-8">
      <h1 className="text-2xl md:text-3xl font-bold text-[#0a192f] mb-6 md:mb-8">Customers</h1>

      <Card>
        <CardContent className="pt-6">
          {!customers || customers.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No customers found</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">Name</th>
                    <th className="text-left py-3 px-4 font-medium">Email</th>
                    <th className="text-left py-3 px-4 font-medium">Phone</th>
                    <th className="text-left py-3 px-4 font-medium">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer: any) => (
                    <tr key={customer.id} className="border-b hover:bg-muted/50">
                      <td className="py-4 px-4 font-medium">{customer.full_name || 'N/A'}</td>
                      <td className="py-4 px-4">{customer.email}</td>
                      <td className="py-4 px-4">{customer.phone || 'N/A'}</td>
                      <td className="py-4 px-4">
                        {new Date(customer.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
