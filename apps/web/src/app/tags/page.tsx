'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Sidebar from '@/components/layout/sidebar';
import { Plus, Trash2, Pencil, X, Tag as TagIcon } from 'lucide-react';
import toast from 'react-hot-toast';

interface Tag {
  id: string;
  name: string;
  color: string;
}

export default function TagsPage() {
  const router = useRouter();
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Tag | null>(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#3b82f6');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    loadTags();
  }, []);

  const loadTags = async () => {
    try {
      const res = await api.get('/tags');
      setTags(res.data);
    } catch {
      toast.error('Error al cargar etiquetas');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setName('');
    setColor('#3b82f6');
    setShowModal(true);
  };

  const openEdit = (t: Tag) => {
    setEditing(t);
    setName(t.name);
    setColor(t.color);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error('El nombre es obligatorio');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/tags/${editing.id}`, { name, color });
      } else {
        await api.post('/tags', { name, color });
      }
      toast.success(editing ? 'Etiqueta actualizada' : 'Etiqueta creada');
      setShowModal(false);
      loadTags();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: Tag) => {
    if (!confirm(`¿Eliminar la etiqueta "${t.name}"?`)) return;
    try {
      await api.delete(`/tags/${t.id}`);
      toast.success('Etiqueta eliminada');
      loadTags();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <main className="flex-1 flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </main>
      </div>
    );
  }
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 p-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Etiquetas</h1>
            <p className="text-muted-foreground mt-1">{tags.length} etiquetas para clasificar y segmentar clientes</p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-5 py-3 gradient-primary text-white rounded-xl font-medium hover:shadow-royal transition-all duration-300"
          >
            <Plus className="w-5 h-5" /> Nueva Etiqueta
          </button>
        </div>

        <div className="flex flex-wrap gap-3">
          {tags.map((t) => (
            <div
              key={t.id}
              className="flex items-center gap-2 px-4 py-2.5 bg-card border border-border rounded-xl"
            >
              <span className="w-3 h-3 rounded-full" style={{ backgroundColor: t.color }} />
              <span className="font-medium text-card-foreground text-sm">{t.name}</span>
              <button onClick={() => openEdit(t)} className="p-1 rounded hover:bg-muted text-muted-foreground">
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => handleDelete(t)} className="p-1 rounded hover:bg-red-50 text-red-500">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
          {tags.length === 0 && (
            <div className="text-muted-foreground py-10 w-full text-center">
              <TagIcon className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p>No hay etiquetas todavía</p>
            </div>
          )}
        </div>
      </main>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl border border-border w-full max-w-sm shadow-2xl">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-bold text-card-foreground">{editing ? 'Editar Etiqueta' : 'Nueva Etiqueta'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-muted">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-1.5">Nombre *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. VIP"
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-1.5">Color</label>
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-16 h-10 rounded-lg border border-border bg-background cursor-pointer" />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm border border-border rounded-xl hover:bg-muted">Cancelar</button>
                <button onClick={handleSave} disabled={saving} className="px-5 py-2.5 text-sm gradient-primary text-white rounded-xl disabled:opacity-50 inline-flex items-center gap-2">
                  {saving && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                  Guardar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}