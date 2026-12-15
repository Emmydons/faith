'use client';

import { Fragment, useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { supabase } from '@/lib/supabase';
import { Plus, Edit, Trash2, ArrowLeft, Loader } from 'lucide-react';
import { toast } from 'sonner';

interface DeliveryLocation {
  id: string;
  state_name: string;
  delivery_price: number;
  is_active: boolean;
}

interface DeliveryArea {
  id: string;
  delivery_location_id: string;
  area_name: string;
  delivery_price: number;
  is_active: boolean;
}

export default function DeliveryLocationsPage() {
  const router = useRouter();
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [locations, setLocations] = useState<DeliveryLocation[]>([]);
  const [areas, setAreas] = useState<DeliveryArea[]>([]);
  const [areaDrafts, setAreaDrafts] = useState<Record<string, Array<{ name: string; price: string }>>>({});
  const [savingAreaFor, setSavingAreaFor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      router.push('/admin');
      return;
    }

    if (user && isClient) {
      fetchLocations();
    }
  }, [user, isAdmin, authLoading, isClient, router]);

  const fetchLocations = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('delivery_locations')
        .select('*')
        .order('state_name', { ascending: true });

      if (error) throw error;
      setLocations(data || []);
      const { data: areaData, error: areaError } = await supabase
        .from('delivery_areas')
        .select('*')
        .order('area_name', { ascending: true });
      if (areaError) throw areaError;
      setAreas(areaData || []);
    } catch (err: any) {
      console.error('Error fetching locations:', err);
      toast.error('Failed to load delivery locations');
    } finally {
      setLoading(false);
    }
  };

  const updateAreaDraft = (locationId: string, index: number, key: 'name' | 'price', value: string) => {
    setAreaDrafts((current) => {
      const drafts = current[locationId] || [{ name: '', price: '' }];
      return { ...current, [locationId]: drafts.map((draft, draftIndex) => draftIndex === index ? { ...draft, [key]: value } : draft) };
    });
  };

  const addAreaDraft = (locationId: string) => {
    setAreaDrafts((current) => ({ ...current, [locationId]: [...(current[locationId] || [{ name: '', price: '' }]), { name: '', price: '' }] }));
  };

  const addAreas = async (locationId: string) => {
    const rows = areaDrafts[locationId] || [];
    const filledRows = rows.filter((row) => row.name.trim() || row.price.trim());
    const areasToInsert = filledRows.map((row) => ({
      delivery_location_id: locationId,
      area_name: row.name.trim(),
      delivery_price: Number(row.price),
    }));
    if (!areasToInsert.length || areasToInsert.some((area) => !area.area_name || !Number.isFinite(area.delivery_price) || area.delivery_price <= 0)) {
      toast.error('Complete each sublocation name and enter a delivery price greater than zero');
      return;
    }
    setSavingAreaFor(locationId);
    try {
      const { data, error } = await supabase.from('delivery_areas').insert(areasToInsert).select('*');
      if (error) throw error;
      setAreas((current) => [...current, ...(data || [])]);
      setAreaDrafts((current) => ({ ...current, [locationId]: [{ name: '', price: '' }] }));
      toast.success(`${areasToInsert.length} sublocation${areasToInsert.length === 1 ? '' : 's'} added`);
    } catch (err: any) {
      console.error('Error adding sublocation:', err);
      toast.error(err.message || 'Could not add sublocation');
    } finally {
      setSavingAreaFor(null);
    }
  };

  const toggleArea = async (area: DeliveryArea) => {
    const { error } = await supabase.from('delivery_areas').update({ is_active: !area.is_active }).eq('id', area.id);
    if (error) return toast.error('Could not update sublocation');
    setAreas((current) => current.map((item) => item.id === area.id ? { ...item, is_active: !item.is_active } : item));
  };

  const deleteArea = async (area: DeliveryArea) => {
    if (!confirm(`Delete ${area.area_name}?`)) return;
    const { error } = await supabase.from('delivery_areas').delete().eq('id', area.id);
    if (error) return toast.error('Could not delete sublocation');
    setAreas((current) => current.filter((item) => item.id !== area.id));
    toast.success('Sublocation deleted');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this location?')) return;

    try {
      const { error } = await supabase
        .from('delivery_locations')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setLocations(locations.filter(l => l.id !== id));
      toast.success('Location deleted successfully');
    } catch (err: any) {
      console.error('Error deleting location:', err);
      toast.error('Failed to delete location');
    }
  };

  const handleToggle = async (id: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('delivery_locations')
        .update({ is_active: !isActive })
        .eq('id', id);

      if (error) throw error;
      setLocations(locations.map(l => 
        l.id === id ? { ...l, is_active: !isActive } : l
      ));
      toast.success(`Location ${!isActive ? 'enabled' : 'disabled'}`);
    } catch (err: any) {
      console.error('Error toggling location:', err);
      toast.error('Failed to update location');
    }
  };

  if (authLoading || !isClient) {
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
        <div className="container mx-auto px-4 py-8">
          {/* Back Button */}
          <Link href="/admin" className="flex items-center gap-2 text-primary hover:text-primary/80 mb-6">
            <ArrowLeft className="w-4 h-4" />
            Back to Admin
          </Link>

          {/* Header */}
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Delivery Locations</h1>
              <p className="text-muted-foreground">Manage shipping prices for each state</p>
            </div>
            <Link href="/admin/delivery/new">
              <Button className="flex items-center gap-2">
                <Plus className="w-4 h-4" />
                Add Location
              </Button>
            </Link>
          </div>

          {/* Locations Table */}
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader className="h-8 w-8 animate-spin" />
            </div>
          ) : locations.length === 0 ? (
            <div className="text-center py-12 bg-muted rounded-lg">
              <p className="text-muted-foreground mb-4">No delivery locations found</p>
              <Link href="/admin/delivery/new">
                <Button>Create First Location</Button>
              </Link>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow">
              {/* Mobile hint */}
              <div className="delivery-mobile-hint md:hidden px-4 py-2 bg-[#fff8dc] border-b border-[#ead58a] text-sm text-[#80651b]">
                💡 Slide left/right to see all options
              </div>
              
              {/* Horizontally scrollable container on mobile */}
              <div className="overflow-hidden">
                <table className="w-full table-fixed">
                  <thead className="bg-muted">
                    <tr>
                      <th className="w-[28%] px-2 py-3 text-left text-xs font-semibold break-words sm:px-6 sm:text-sm">State</th>
                      <th className="w-[25%] px-2 py-3 text-left text-xs font-semibold break-words sm:px-6 sm:text-sm">Delivery Price</th>
                      <th className="w-[20%] px-2 py-3 text-left text-xs font-semibold break-words sm:px-6 sm:text-sm">Status</th>
                      <th className="w-[27%] px-2 py-3 text-right text-xs font-semibold break-words sm:px-6 sm:text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {locations.map((location) => (<Fragment key={location.id}>
                      <tr key={location.id} className="hover:bg-muted/50">
                        <td className="px-2 py-4 text-sm break-words sm:px-6">
                          <span className="font-medium">{location.state_name}</span>
                        </td>
                        <td className="px-2 py-4 sm:px-6">
                          <span className="text-lg font-semibold text-primary">₦{location.delivery_price.toFixed(2)}</span>
                        </td>
                        <td className="px-2 py-4 sm:px-6">
                          <button
                            onClick={() => handleToggle(location.id, location.is_active)}
                            className={`px-3 py-1 rounded text-xs font-semibold whitespace-nowrap ${
                              location.is_active
                                ? 'bg-green-100 text-green-800'
                                : 'bg-gray-100 text-gray-800'
                            }`}
                          >
                            {location.is_active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="px-2 py-4 text-right sm:px-6">
                          <div className="flex flex-wrap gap-1 justify-end">
                            <Link href={`/admin/delivery/${location.id}`}>
                              <Button variant="outline" size="sm">
                                <Edit className="w-4 h-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(location.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                      <tr key={`${location.id}-areas`} className="bg-slate-50">
                        <td colSpan={4} className="px-2 py-4 sm:px-6">
                          <div className="space-y-3">
                            <p className="text-sm font-semibold">Sublocations in {location.state_name}</p>
                            <div className="flex flex-wrap gap-2">
                              {areas.filter((area) => area.delivery_location_id === location.id).map((area) => (
                                <div key={area.id} className="flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-sm">
                                  <span>{area.area_name} · ₦{Number(area.delivery_price).toLocaleString('en-NG')}</span>
                                  <button type="button" onClick={() => toggleArea(area)} className="text-xs underline">{area.is_active ? 'Active' : 'Inactive'}</button>
                                  <button type="button" onClick={() => deleteArea(area)} aria-label={`Delete ${area.area_name}`} className="text-red-700"><Trash2 className="h-4 w-4" /></button>
                                </div>
                              ))}
                              {!areas.some((area) => area.delivery_location_id === location.id) && <span className="text-sm text-muted-foreground">No sublocations yet; checkout uses the state price.</span>}
                            </div>
                            <div className="space-y-2">
                              {(areaDrafts[location.id] || [{ name: '', price: '' }]).map((draft, index) => (
                                <div key={index} className="flex flex-wrap gap-2">
                                  <input aria-label={`Sublocation ${index + 1} name for ${location.state_name}`} value={draft.name} onChange={(event) => updateAreaDraft(location.id, index, 'name', event.target.value)} placeholder="e.g. Lekki" className="min-w-0 flex-1 rounded-md border px-3 py-2 text-sm" />
                                  <input aria-label={`Delivery price for ${location.state_name} sublocation ${index + 1}`} type="number" min="1" value={draft.price} onChange={(event) => updateAreaDraft(location.id, index, 'price', event.target.value)} placeholder="Price (₦)" className="w-full rounded-md border px-3 py-2 text-sm sm:w-36" />
                                </div>
                              ))}
                              <div className="flex flex-wrap gap-2">
                                <Button type="button" size="sm" variant="outline" onClick={() => addAreaDraft(location.id)}><Plus className="mr-1 h-4 w-4" />Add another sublocation</Button>
                                <Button type="button" size="sm" disabled={savingAreaFor === location.id} onClick={() => addAreas(location.id)}>{savingAreaFor === location.id ? 'Saving…' : 'Save sublocations'}</Button>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    </Fragment>))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
