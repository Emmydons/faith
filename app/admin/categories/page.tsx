'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth-context';
import { ChevronLeft, Plus, Edit2, Trash2, AlertCircle } from 'lucide-react';

interface Category {
  id: string;
  name: string;
  description: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
}

export default function CategoriesPage() {
  const { user, profile, loading } = useAuth();
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    display_order: '0',
    is_active: true,
  });

  useEffect(() => {
    if (!loading && (!user || !profile?.is_admin)) {
      router.push('/auth/login');
      return;
    }

    if (user && profile?.is_admin) {
      fetchCategories();
    }
  }, [user, profile, loading, router]);

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);
      const { data, error: err } = await supabase
        .from('categories')
        .select('*')
        .order('display_order', { ascending: true });

      if (err) {
        setError(`Error fetching categories: ${err.message}`);
        return;
      }

      setCategories(data || []);
    } catch (err: any) {
      setError(`Exception: ${err.message}`);
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    if (type === 'checkbox') {
      setFormData(prev => ({
        ...prev,
        [name]: (e.target as HTMLInputElement).checked
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (!formData.name.trim()) {
        setError('Category name is required');
        return;
      }

      // Generate slug from name
      const slug = formData.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      if (editingId) {
        // Update existing category
        const { error: err } = await supabase
          .from('categories')
          .update({
            name: formData.name,
            slug: slug,
            description: formData.description,
            display_order: parseInt(formData.display_order),
            is_active: formData.is_active,
          })
          .eq('id', editingId);

        if (err) throw err;
        console.log('✅ Category updated successfully');
      } else {
        // Create new category
        const { error: err } = await supabase
          .from('categories')
          .insert({
            name: formData.name,
            slug: slug,
            description: formData.description,
            display_order: parseInt(formData.display_order),
            is_active: formData.is_active,
          });

        if (err) throw err;
        console.log('✅ Category created successfully');
      }

      // Reset form and refresh list
      setFormData({
        name: '',
        description: '',
        display_order: '0',
        is_active: true,
      });
      setEditingId(null);
      setShowForm(false);
      await fetchCategories();
    } catch (err: any) {
      setError(`Error: ${err.message}`);
    }
  };

  const handleEdit = (category: Category) => {
    setFormData({
      name: category.name,
      description: category.description,
      display_order: category.display_order.toString(),
      is_active: category.is_active,
    });
    setEditingId(category.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this category?')) return;

    try {
      setDeleting(id);
      const response = await fetch('/api/admin/categories/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categoryId: id }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to delete category');
      }

      console.log('✅ Category deleted successfully');
      await fetchCategories();
    } catch (err: any) {
      setError(`Error deleting category: ${err.message}`);
    } finally {
      setDeleting(null);
    }
  };

  const handleCancel = () => {
    setFormData({
      name: '',
      description: '',
      display_order: '0',
      is_active: true,
    });
    setEditingId(null);
    setShowForm(false);
  };

  if (loading || loadingCategories) {
    return <div className="flex items-center justify-center p-8">Loading...</div>;
  }

  return (
    <div className="p-8">
      <div className="flex items-center gap-4 mb-8">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
          className="gap-2 text-[#0a192f] border-[#702538] hover:bg-[#702538]/10"
        >
          <ChevronLeft className="h-4 w-4" />
          Back
        </Button>
        <h1 className="text-3xl font-bold text-[#0a192f]">Product Categories</h1>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          {error}
        </div>
      )}

      {!showForm && (
        <Button
          onClick={() => setShowForm(true)}
          className="mb-6 gap-2 bg-[#702538] hover:bg-[#541b2a]"
        >
          <Plus className="w-4 h-4" />
          Add New Category
        </Button>
      )}

      {/* Form */}
      {showForm && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="text-[#0a192f]">
              {editingId ? 'Edit Category' : 'Create New Category'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-bold mb-2 text-[#0a192f]">
                  Category Name *
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g., Laptops"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#702538]"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2 text-[#0a192f]">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Category description"
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#702538]"
                />
              </div>

              <div>
                <label className="block text-sm font-bold mb-2 text-[#0a192f]">
                  Display Order
                </label>
                <input
                  type="number"
                  name="display_order"
                  value={formData.display_order}
                  onChange={handleInputChange}
                  placeholder="0"
                  className="w-full px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#702538]"
                />
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="is_active"
                  name="is_active"
                  checked={formData.is_active}
                  onChange={handleInputChange}
                  className="w-4 h-4 text-[#702538] rounded"
                />
                <label htmlFor="is_active" className="text-sm font-medium text-[#0a192f]">
                  Active
                </label>
              </div>

              <div className="flex gap-3">
                <Button
                  type="submit"
                  className="bg-[#702538] hover:bg-[#541b2a]"
                >
                  {editingId ? 'Update' : 'Create'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancel}
                  className="border-slate-200"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Categories List */}
      <div className="grid gap-4">
        {categories.length === 0 ? (
          <Card>
            <CardContent className="pt-8 text-center">
              <p className="text-slate-500">No categories yet. Create your first one!</p>
            </CardContent>
          </Card>
        ) : (
          categories.map(category => (
            <Card key={category.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-bold text-[#0a192f]">{category.name}</h3>
                      {!category.is_active && (
                        <span className="px-2 py-1 bg-slate-200 text-slate-700 text-xs font-medium rounded">
                          Inactive
                        </span>
                      )}
                    </div>
                    {category.description && (
                      <p className="text-slate-600 text-sm mb-2">{category.description}</p>
                    )}
                    <p className="text-xs text-slate-500">
                      Display Order: {category.display_order} • Created: {new Date(category.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleEdit(category)}
                      className="gap-2 text-[#0a192f] border-[#702538] hover:bg-[#702538]/10"
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(category.id)}
                      disabled={deleting === category.id}
                      className="gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      {deleting === category.id ? 'Deleting...' : 'Delete'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
