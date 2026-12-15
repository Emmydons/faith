'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { ArrowLeft, Loader, Save } from 'lucide-react';
import { toast } from 'sonner';

interface DeliveryLocation {
  id: string;
  state_name: string;
  delivery_price: number;
  is_active: boolean;
}

export default function EditDeliveryLocationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const { isAdmin, loading: authLoading } = useAuth();
  const [resolvedId, setResolvedId] = useState<string | null>(null);
  const [pageReady, setPageReady] = useState(false);
  
  const [location, setLocation] = useState<DeliveryLocation>({
    id: '',
    state_name: '',
    delivery_price: 0,
    is_active: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const isNew = resolvedId === 'new';

  // Resolve params from Promise
  useEffect(() => {
    params.then((resolved) => {
      console.log('✅ Params resolved:', resolved.id);
      setResolvedId(resolved.id);
    });
  }, [params]);

  // Initialize page (auth check + data loading)
  useEffect(() => {
    if (!resolvedId) return; // Wait for params to resolve
    if (authLoading) return; // Wait for auth to load

    console.log('✅ Ready to initialize - checking permissions');

    // Check admin permission
    if (!isAdmin) {
      console.log('❌ Not admin, redirecting');
      router.push('/admin');
      return;
    }

    // Load data
    if (isNew) {
      console.log('✅ New location mode');
      setLoading(false);
      setPageReady(true);
    } else {
      console.log('✅ Edit mode - loading location:', resolvedId);
      fetchLocationData();
    }
  }, [resolvedId, authLoading, isAdmin, router]);

  const fetchLocationData = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('delivery_locations')
        .select('*')
        .eq('id', resolvedId)
        .single();

      if (error) throw error;
      setLocation(data);
      setPageReady(true);
    } catch (err: any) {
      console.error('Error fetching location:', err);
      toast.error('Failed to load location');
      router.push('/admin/delivery');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (!location.state_name) {
        toast.error('State name is required');
        return;
      }
      if (location.delivery_price <= 0) {
        toast.error('Delivery price must be greater than 0');
        return;
      }

      if (isNew) {
        // Create new location
        const { id: _emptyId, ...locationPayload } = location;
        const { error } = await supabase
          .from('delivery_locations')
          .insert([locationPayload]);

        if (error) throw error;
        toast.success('Location created successfully');
      } else {
        // Update existing location
        const { error } = await supabase
          .from('delivery_locations')
          .update(location)
          .eq('id', resolvedId);

        if (error) throw error;
        toast.success('Location updated successfully');
      }

      router.push('/admin/delivery');
    } catch (err: any) {
      console.error('Error saving location:', err);
      toast.error(err.message || 'Failed to save location');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading || !pageReady) {
    return (
      <div className="flex flex-col min-h-screen">
        <main className="flex-1 flex items-center justify-center">
          <Loader className="h-8 w-8 animate-spin" />
        </main>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8 max-w-2xl">
          {/* Back Button */}
          <Link href="/admin/delivery" className="flex items-center gap-2 text-primary hover:text-primary/80 mb-6">
            <ArrowLeft className="w-4 h-4" />
            Back to Delivery Locations
          </Link>

          {/* Header */}
          <h1 className="text-3xl font-bold mb-8">
            {isNew ? 'Add Delivery Location' : 'Edit Delivery Location'}
          </h1>

          {/* Form */}
          <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-6">
            {/* State Name */}
            <div>
              <label className="block text-sm font-semibold mb-2">State Name *</label>
              <input
                type="text"
                value={location.state_name}
                onChange={(e) => setLocation({ ...location, state_name: e.target.value })}
                placeholder="e.g., Lagos, Benin, Abuja"
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Delivery Price */}
            <div>
              <label className="block text-sm font-semibold mb-2">Delivery Price (₦) *</label>
              <input
                type="number"
                value={location.delivery_price}
                onChange={(e) => setLocation({ ...location, delivery_price: parseFloat(e.target.value) || 0 })}
                placeholder="2500"
                step="100"
                min="0"
                className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            {/* Active Status */}
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="is_active"
                checked={location.is_active}
                onChange={(e) => setLocation({ ...location, is_active: e.target.checked })}
                className="w-4 h-4"
              />
              <label htmlFor="is_active" className="text-sm font-semibold cursor-pointer">
                Active (customers can use this location)
              </label>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Location'}
              </Button>
              <Link href="/admin/delivery">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
