'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Sidebar from '@/components/layout/sidebar';
import { Plus, Send, Trash2, X, Mail, Eye, Code, Users } from 'lucide-react';
import toast from 'react-hot-toast';

interface Campaign {
  id: string;
  name: string;
  subject: string;
  bodyHtml: string;
  status: string;
  segmentId: string | null;
  tagIds: string[] | null;
  stats: Record<string, number>;
  createdAt: string;
}
interface Segment { id: string; name: string; }
interface Tag { id: string; name: string; color: string; }

export default function CampaignsPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(true);
  const [audience, setAudience] = useState<number | null>(null);
  const [form, setForm] = useState({
    name: '',
    subject: '',
    bodyHtml: '',
    segmentId: '',
    tagIds: [] as string[],
  });

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { router.push('/login'); return; }
    loadAll();
  }, []);

  const loadAll = async () => {
    try {
      const [c, s, t] = await Promise.all([
        api.get('/campaigns'),
        api.get('/segments'),
        api.get('/tags'),
      ]);
      setCampaigns(c.data);
      setSegments(s.data);
      setTags(t.data);
    } catch {
      toast.error('Error al cargar');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setForm({ name: '', subject: '', bodyHtml: '', segmentId: '', tagIds: [] });
    setAudience(null);
    setPreview(true);
    setShowModal(true);
  };

  const toggleTag = (id: string) =>
    setForm((f) => ({
      ...f,
      tagIds: f.tagIds.includes(id) ? f.tagIds.filter((x) => x !== id) : [...f.tagIds, id],
    }));

  const handleSave = async (sendAfter = false) => {
    if (!form.name.trim() || !form.bodyHtml.trim()) {
      toast.error('Nombre y contenido son obligatorios');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        subject: form.subject || undefined,
        bodyHtml: form.bodyHtml,
        segmentId: form.segmentId || null,
        tagIds: form.tagIds.length ? form.tagIds : null,
      };
      const res = await api.post('/campaigns', payload);
      if (sendAfter) {
        await api.post(`/campaigns/${res.data.id}/send`);
        toast.success('Campaña enviada');
      } else {
        toast.success('Campaña creada (borrador)');
      }
      setShowModal(false);
      loadAll();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleSend = async (c: Campaign) => {
    if (!confirm(`¿Enviar la campaña "${c.name}" a todos sus destinatarios?`)) return;
    try {
      const res = await api.post(`/campaigns/${c.id}/send`);
      const s = res.data.stats || {};
      toast.success(`Enviada: ${s.sent ?? 0} enviados, ${s.failed ?? 0} fallidos, ${s.skipped ?? 0} omitidos`);
      loadAll();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Error al enviar');
    }
  };

  const handleDelete = async (c: Campaign) => {
    if (!confirm(`¿Eliminar la campaña "${c.name}"?`)) return;
    try { await api.delete(`/campaigns/${c.id}`); toast.success('Campaña eliminada'); loadAll(); }
    catch { toast.error('Error al eliminar'); }
  };

  const previewDoc = (body: string) =>
    `<!doctype html><html><head><meta charset="utf-8"/></head><body style="margin:0;">${body}</body></html>`;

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
            <h1 className="text-3xl font-bold text-foreground">Campañas de Email</h1>
            <p className="text-muted-foreground mt-1">Envía correos masivos a segmentos o etiquetas</p>
          </div>
          <button onClick={openCreate} className="inline-flex items-center gap-2 px-5 py-3 gradient-primary text-white rounded-xl font-medium hover:shadow-royal transition-all duration-300">
            <Plus className="w-5 h-5" /> Nueva Campaña
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {campaigns.map((c) => (
            <div key={c.id} className="bg-card rounded-2xl border border-border p-5 flex flex-col">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <p className="font-semibold text-card-foreground">{c.name}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${c.status === 'enviada' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{c.status}</span>
              </div>
              {c.subject && <p className="text-sm text-muted-foreground mb-2 line-clamp-1">Asunto: {c.subject}</p>}
              {c.status === 'enviada' && c.stats && (
                <p className="text-xs text-muted-foreground mb-2">
                  {c.stats.sent ?? 0} enviados · {c.stats.failed ?? 0} fallidos · {c.stats.skipped ?? 0} omitidos
                </p>
              )}
              <div className="flex items-center gap-2 mt-auto pt-3 border-t border-border">
                {c.status !== 'enviada' && (
                  <button onClick={() => handleSend(c)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-primary text-white hover:opacity-90">
                    <Send className="w-4 h-4" /> Enviar
                  </button>
                )}
                <button onClick={() => handleDelete(c)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg hover:bg-red-50 text-red-600">
                  <Trash2 className="w-4 h-4" /> Eliminar
                </button>
              </div>
            </div>
          ))}
          {campaigns.length === 0 && (
            <div className="col-span-full text-center py-16 text-muted-foreground">
              <Mail className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">No hay campañas todavía</p>
            </div>
          )}
        </div>
      </main>
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl border border-border w-full max-w-2xl shadow-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-bold text-card-foreground">Nueva Campaña</h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-muted"><X className="w-5 h-5 text-muted-foreground" /></button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">Nombre *</label>
                  <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ej. Promo enero"
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">Asunto</label>
                  <input type="text" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Hola {{nombre}}"
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-card-foreground mb-1.5">Audiencia</label>
                <select value={form.segmentId} onChange={(e) => setForm({ ...form, segmentId: e.target.value })}
                  className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50">
                  <option value="">Todos los clientes (o por etiquetas abajo)</option>
                  {segments.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                {!form.segmentId && tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {tags.map((t) => (
                      <button key={t.id} onClick={() => toggleTag(t.id)}
                        className={`px-3 py-1.5 text-sm rounded-lg border flex items-center gap-1.5 ${form.tagIds.includes(t.id) ? 'border-primary bg-primary/10 text-primary' : 'border-border text-card-foreground'}`}>
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />{t.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-card-foreground">Contenido (HTML) *</label>
                  <button onClick={() => setPreview(!preview)} className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-muted hover:bg-accent">
                    {preview ? <Code className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {preview ? 'Ver código' : 'Vista previa'}
                  </button>
                </div>
                {preview ? (
                  <iframe title="Vista previa" srcDoc={previewDoc(form.bodyHtml)} className="w-full h-56 bg-white border border-border rounded-xl" />
                ) : (
                  <textarea id="camp-body" value={form.bodyHtml} onChange={(e) => setForm({ ...form, bodyHtml: e.target.value })} rows={8}
                    placeholder="<div>Hola <strong>{{nombre}}</strong>...</div>"
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 font-mono text-sm resize-none" />
                )}
              </div>
            </div>
            <div className="flex justify-end gap-3 p-6 border-t border-border">
              <button onClick={() => setShowModal(false)} disabled={saving} className="px-5 py-2.5 text-sm border border-border rounded-xl hover:bg-muted disabled:opacity-50">Cancelar</button>
              <button onClick={() => handleSave(false)} disabled={saving} className="px-5 py-2.5 text-sm border border-border rounded-xl hover:bg-muted disabled:opacity-50">Guardar borrador</button>
              <button onClick={() => handleSave(true)} disabled={saving} className="px-5 py-2.5 text-sm gradient-primary text-white rounded-xl disabled:opacity-50 inline-flex items-center gap-2">
                {saving ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
                Crear y enviar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}