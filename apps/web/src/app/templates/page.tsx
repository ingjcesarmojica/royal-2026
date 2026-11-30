'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Sidebar from '@/components/layout/sidebar';
import {
  Plus,
  Pencil,
  Trash2,
  Star,
  X,
  Bold,
  Italic,
  Heading2,
  Link2,
  Image as ImageIcon,
  List,
  Eye,
  Code,
  Mail,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Template {
  id: number;
  channel: 'email' | 'whatsapp';
  name: string;
  subject?: string;
  body: string;
  variables?: string[];
  isDefault: boolean;
}

const emptyForm = {
  channel: 'email' as 'email' | 'whatsapp',
  name: '',
  subject: '',
  body: '',
  isDefault: false,
};

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const res = await api.get('/templates');
      setTemplates(res.data);
    } catch {
      toast.error('Error al cargar plantillas');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setPreview(true);
    setShowModal(true);
  };

  const openEdit = (t: Template) => {
    setEditing(t);
    setForm({
      channel: t.channel,
      name: t.name,
      subject: t.subject || '',
      body: t.body,
      isDefault: t.isDefault,
    });
    setPreview(true);
    setShowModal(true);
  };

  const insertHtml = (before: string, after = '') => {
    const el = document.getElementById('tpl-body') as HTMLTextAreaElement | null;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const sel = form.body.slice(start, end) || 'texto';
    const newBody =
      form.body.slice(0, start) + before + sel + after + form.body.slice(end);
    setForm({ ...form, body: newBody });
    requestAnimationFrame(() => {
      el.focus();
      el.selectionStart = start + before.length;
      el.selectionEnd = start + before.length + sel.length;
    });
  };

  const insertImage = () => {
    const url = prompt('URL de la imagen:', 'https://');
    if (!url) return;
    insertHtml(`<img src="${url}" alt="" style="max-width:100%;border-radius:8px;" />`);
  };

  const insertLink = () => {
    const url = prompt('URL del enlace:', 'https://');
    if (!url) return;
    insertHtml(`<a href="${url}" style="color:#7c3aed;">`, '</a>');
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.body.trim()) {
      toast.error('El nombre y el contenido son obligatorios');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        channel: form.channel,
        name: form.name,
        subject: form.subject || undefined,
        body: form.body,
        isDefault: form.isDefault,
        variables: [],
      };
      if (editing) {
        await api.put(`/templates/${editing.id}`, payload);
      } else {
        await api.post('/templates', payload);
      }
      toast.success(editing ? 'Plantilla actualizada' : 'Plantilla creada');
      setShowModal(false);
      loadTemplates();
    } catch (e: any) {
      toast.error(e.response?.data?.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: Template) => {
    if (!confirm(`¿Eliminar la plantilla "${t.name}"?`)) return;
    try {
      await api.delete(`/templates/${t.id}`);
      toast.success('Plantilla eliminada');
      loadTemplates();
    } catch {
      toast.error('Error al eliminar');
    }
  };

  const setDefault = async (t: Template) => {
    try {
      await api.patch(`/templates/${t.id}/default`);
      toast.success(`"${t.name}" ahora es la predeterminada`);
      loadTemplates();
    } catch {
      toast.error('Error al marcar predeterminada');
    }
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
            <h1 className="text-3xl font-bold text-foreground">Plantillas de Correo</h1>
            <p className="text-muted-foreground mt-1">
              {templates.length} plantillas · La marcada con ★ se usa automáticamente al enviar
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-5 py-3 gradient-primary text-white rounded-xl font-medium hover:shadow-royal transition-all duration-300"
          >
            <Plus className="w-5 h-5" /> Nueva Plantilla
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((t) => (
            <div
              key={t.id}
              className={`bg-card rounded-2xl border p-5 flex flex-col ${
                t.isDefault ? 'border-primary ring-2 ring-primary/30' : 'border-border'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-semibold text-card-foreground">{t.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t.channel === 'email' ? 'Email' : 'WhatsApp'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setDefault(t)}
                  title={t.isDefault ? 'Predeterminada' : 'Marcar como predeterminada'}
                  className={`p-2 rounded-lg transition-colors ${
                    t.isDefault
                      ? 'text-yellow-500 hover:bg-yellow-50'
                      : 'text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <Star className={`w-5 h-5 ${t.isDefault ? 'fill-yellow-400' : ''}`} />
                </button>
              </div>
              {t.subject && (
                <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                  <span className="font-medium text-foreground">Asunto: </span>
                  {t.subject}
                </p>
              )}
              <div className="flex items-center gap-2 mt-auto pt-3 border-t border-border">
                <button
                  onClick={() => openEdit(t)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg hover:bg-muted transition-colors text-card-foreground"
                >
                  <Pencil className="w-4 h-4" /> Editar
                </button>
                <button
                  onClick={() => handleDelete(t)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg hover:bg-red-50 text-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" /> Eliminar
                </button>
                {t.isDefault && (
                  <span className="ml-auto text-xs font-semibold text-primary">★ Predeterminada</span>
                )}
              </div>
            </div>
          ))}
          {templates.length === 0 && (
            <div className="col-span-full text-center py-16 text-muted-foreground">
              <Mail className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">No hay plantillas todavía</p>
              <p className="text-sm mt-1">Crea tu primera plantilla con el botón de arriba</p>
            </div>
          )}
        </div>
      </main>
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl border border-border w-full max-w-3xl shadow-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-border">
              <h2 className="text-xl font-bold text-card-foreground">
                {editing ? 'Editar Plantilla' : 'Nueva Plantilla'}
              </h2>
              <button onClick={() => setShowModal(false)} className="p-2 rounded-lg hover:bg-muted transition-colors">
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">Nombre *</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Ej. Bienvenida"
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">Canal</label>
                  <select
                    value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value as 'email' | 'whatsapp' })}
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  >
                    <option value="email">Email</option>
                    <option value="whatsapp">WhatsApp</option>
                  </select>
                </div>
              </div>

              {form.channel === 'email' && (
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">Asunto</label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    placeholder="Hola {{nombre}}, ..."
                    className="w-full px-4 py-2.5 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
              )}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-card-foreground">Contenido (HTML) *</label>
                  <button
                    onClick={() => setPreview(!preview)}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-muted hover:bg-accent transition-colors"
                  >
                    {preview ? <Code className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {preview ? 'Ver código' : 'Vista previa'}
                  </button>
                </div>

                {!preview && (
                  <div className="flex flex-wrap items-center gap-1 mb-2 p-1.5 bg-muted rounded-lg">
                    <button onClick={() => insertHtml('<strong>', '</strong>')} title="Negrita" className="p-2 rounded hover:bg-card"><Bold className="w-4 h-4" /></button>
                    <button onClick={() => insertHtml('<em>', '</em>')} title="Cursiva" className="p-2 rounded hover:bg-card"><Italic className="w-4 h-4" /></button>
                    <button onClick={() => insertHtml('<h2 style="color:#7c3aed;">', '</h2>')} title="Título" className="p-2 rounded hover:bg-card"><Heading2 className="w-4 h-4" /></button>
                    <button onClick={insertLink} title="Enlace" className="p-2 rounded hover:bg-card"><Link2 className="w-4 h-4" /></button>
                    <button onClick={insertImage} title="Imagen" className="p-2 rounded hover:bg-card"><ImageIcon className="w-4 h-4" /></button>
                    <button onClick={() => insertHtml('<ul><li>', '</li></ul>')} title="Lista" className="p-2 rounded hover:bg-card"><List className="w-4 h-4" /></button>
                    <span className="text-xs text-muted-foreground ml-2">Variables: {'{{nombre}} {{empresa}} {{email}}'}</span>
                  </div>
                )}

                {preview ? (
                  <iframe
                    title="Vista previa"
                    srcDoc={previewDoc(form.body)}
                    className="w-full h-64 bg-white border border-border rounded-xl"
                  />
                ) : (
                  <textarea
                    id="tpl-body"
                    value={form.body}
                    onChange={(e) => setForm({ ...form, body: e.target.value })}
                    rows={9}
                    placeholder="<div>Hola <strong>{{nombre}}</strong>...</div>"
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none font-mono text-sm"
                  />
                )}
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  className="w-4 h-4 accent-purple-600"
                />
                <span className="text-sm text-card-foreground">
                  Usar esta plantilla por defecto al enviar (se desmarcarán las demás de este canal)
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-border">
              <button
                onClick={() => setShowModal(false)}
                disabled={saving}
                className="px-5 py-2.5 text-sm font-medium border border-border rounded-xl hover:bg-muted transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-5 py-2.5 text-sm font-medium gradient-primary text-white rounded-xl hover:shadow-royal transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
              >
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