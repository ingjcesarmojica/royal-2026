'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Sidebar from '@/components/layout/sidebar';
import { Plus, Trash2, Pencil, X, Users, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

interface Segment {
  id: string;
  name: string;
  rules: { statusIds?: number[]; sources?: string[]; tagIds?: string[] };
}
interface Status { id: number; name: string; }
interface Tag { id: string; name: string; color: string; }

const SOURCES = [
  { value: 'manual', label: 'Manual' },
  { value: 'csv_import', label: 'CSV' },
  { value: 'web_form', label: 'Web' },
];

export default function SegmentsPage() {
  const router = useRouter();
  const [segments, setSegments] = useState<Segment[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Segment | null>(null);
  const [name, setName] = useState('');
  const [statusIds, setStatusIds] = useState<number[]>([]);
  const [sources, setSources] = useState<string[]>([]);
  const [tagIds, setTagIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/login'); return; }
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      const [s, st, tg] = await Promise.all([
        api.get('/segments'),
        api.get('/statuses'),
        api.get('/tags'),
      ]);
      setSegments(s.data);
      setStatuses(st.data);
      setTags(tg.data);
      loadCounts(s.data);
    } catch {
      toast.error('Error al cargar');
    } finally {
      setLoading(false);
    }
  };

  const loadCounts = async (list: Segment[]) => {
    const entries = await Promise.all(
      list.map(async (seg) => {
        try {
          const r = await api.get(`/segments/${seg.id}/count`);
          return [seg.id, r.data.count] as const;
        } catch {
          return [seg.id, 0] as const;
        }
      }),
    );
    setCounts(Object.fromEntries(entries));
  };

  const openCreate = () => {
    setEditing(null); setName(''); setStatusIds([]); setSources([]); setTagIds([]);
    setShowModal(true);
  };

  const openEdit = (seg: Segment) => {
    setEditing(seg); setName(seg.name);
    setStatusIds(seg.rules?.statusIds || []);
    setSources(seg.rules?.sources || []);
    setTagIds(seg.rules?.tagIds || []);
    setShowModal(true);
  };

  const toggle = <T,>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const handleSave = async () => {
    if (!name.trim()) { toast.error('El nombre es obligatorio'); return; }
    setSaving(true);
    try {
      const rules = { statusIds, sources, tagIds };
      if (editing) await api.put(`/segments/${editing.id}`, { name, rules });
      else await api.post('/segments', { name, rules });
      toast.success(editing ? 'Segmento actualizado' : 'Segmento creado');
      setShowModal(false);
      loadAll();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (seg: Segment) => {
    if (!confirm(`¿Eliminar el segmento "${seg.name}"?`)) return;
    try { await api.delete(`/segments/${seg.id}`); toast.success('Segmento eliminado'); loadAll(); }
    catch { toast.error('Error al eliminar'); }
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
            <h1 className="text-3xl font-bold text-foreground">Segmentos</h1>
            <p className="text-muted-foreground mt-1">Listas dinámicas que se actualizan solas según reglas</p>
          </div>
          <button onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-3 gradient-primary text-white rounded-xl font-medium hover:shadow-royal transition-all duration-300">
            <Plus className="w-5 h-5" /> Nuevo Segmento
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {segments.map((seg) => (
            <div key={seg.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <p className="font-semibold text-card-foreground">{seg.name}</p>
                </div>
                <span className="text-sm font-semibold text-primary">{counts[seg.id] ?? 0} clientes</span>
              </div>
              <div className="flex items-center gap-2 mt-auto pt-3 border-t border-border">
                <button onClick={() => openEdit(seg)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg hover:bg-muted text-card-foreground">
                  <Pencil className="w-4 h-4" /> Editar
                </button>
                <button onClick={() => handleDelete(seg)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg hover:bg-red-50 text-red-600">
                  <Trash2 className="w-4 h-4" /> Eliminar
                </button>
                <button onClick={() => loadCounts(segments)} title="Actualizar conteo" className="ml-auto p-1.5 rounded-lg hover:bg-muted text-muted-foreground">
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {segments.length === 0 && (
            <div className="col-span-full text-center py-16 text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">No hay segmentos todavía</p>
            </div>
          )}
        </div>
      </main>
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl border border-border w-full max-w-lg shadow-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-bold text-card-foreground">{editing ? 'Editar Segmento' : 'Nuevo Segmento'}</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-muted"><X className="w-5 h-5 text-muted-foreground" /></button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-1.5">Nombre *</label>
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Clientes sin contactar"
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-1.5">Estados (vacío = todos)</label>
                <div className="flex flex-wrap gap-2">
                  {statuses.map((s) => (
                    <button key={s.id} onClick={() => setStatusIds(toggle(statusIds, s.id))}
                      className={`px-3 py-1.5 text-sm rounded-lg border ${statusIds.includes(s.id) ? 'border-primary bg-primary/10 text-primary' : 'border-border text-card-foreground'}`}>
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-1.5">Origen (vacío = todos)</label>
                <div className="flex flex-wrap gap-2">
                  {SOURCES.map((s) => (
                    <button key={s.value} onClick={() => setSources(toggle(sources, s.value))}
                      className={`px-3 py-1.5 text-sm rounded-lg border ${sources.includes(s.value) ? 'border-primary bg-primary/10 text-primary' : 'border-border text-card-foreground'}`}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-1.5">Etiquetas (vacío = todas)</label>
                <div className="flex flex-wrap gap-2">
                  {tags.map((t) => (
                    <button key={t.id} onClick={() => setTagIds(toggle(tagIds, t.id))}
                      className={`px-3 py-1.5 text-sm rounded-lg border flex items-center gap-1.5 ${tagIds.includes(t.id) ? 'border-primary bg-primary/10 text-primary' : 'border-border text-card-foreground'}`}>
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />{t.name}
                    </button>
                  ))}
                  {tags.length === 0 && <span className="text-sm text-muted-foreground">No hay etiquetas</span>}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-3 p-6 border-t border-border">
              <button onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm border border-border rounded-xl hover:bg-muted">Cancelar</button>
              <button onClick={handleSave} disabled={saving} className="px-5 py-2.5 text-sm gradient-primary text-white rounded-xl disabled:opacity-50 inline-flex items-center gap-2">
                {saving && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}