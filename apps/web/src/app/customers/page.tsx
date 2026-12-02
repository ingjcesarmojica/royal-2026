'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Sidebar from '@/components/layout/sidebar';
import {
  Plus,
  Search,
  Phone,
  Mail,
  Building2,
  User,
  X,
  Users,
  Filter,
  UserCheck,
  Check,
  MoreVertical,
  Pencil,
  Trash2,
  MessageCircle,
  Send,
  FileText,
  Image as ImageIcon,
  Mic,
  AlertCircle,
  QrCode,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { openWhatsApp } from '@/lib/whatsapp';

interface Customer {
  id: string;
  fullName: string;
  company: string;
  email: string;
  phone: string;
  status: { id?: number; name: string; color: string };
  owner: { fullName: string; id: string };
  ownerId: string;
  createdAt: string;
}

interface UserOption {
  id: string;
  fullName: string;
  email: string;
  role?: string;
}

/** Convierte HTML a texto plano para mostrarlo en las burbujas del chat */
const toPlainText = (value: string): string =>
  String(value || '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

export default function CustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [assignModal, setAssignModal] = useState<{ customerId: string; currentOwner: string } | null>(null);
  const [selectedOwner, setSelectedOwner] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [formData, setFormData] = useState({
    fullName: '',
    company: '',
    email: '',
    phone: '',
    notes: '',
  });
  const [statuses, setStatuses] = useState<any[]>([]);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [contactModal, setContactModal] = useState<{ customer: Customer; channel: 'whatsapp' | 'email' } | null>(null);
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactIsHtml, setContactIsHtml] = useState(false);
  const [contactInitialHtml, setContactInitialHtml] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);
  const contactBodyRef = useRef<HTMLDivElement>(null);
  const [contactTemplates, setContactTemplates] = useState<any[]>([]);
  const [contactSelectedTemplate, setContactSelectedTemplate] = useState('');
  const [contactQuotes, setContactQuotes] = useState<any[]>([]);
  const [contactSelectedQuote, setContactSelectedQuote] = useState('');
  const [contactAttachments, setContactAttachments] = useState<
    { filename: string; content: string; contentType: string }[]
  >([]);
  const [attaching, setAttaching] = useState(false);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [waModal, setWaModal] = useState<Customer | null>(null);
  const [waMessage, setWaMessage] = useState('');
  const [waConfigured, setWaConfigured] = useState<boolean | null>(null);
  const [connectWa, setConnectWa] = useState(false);
  const [waQr, setWaQr] = useState('');
  const [waStatus, setWaStatus] = useState('cerrado');
  const [waPhone, setWaPhone] = useState('');
  const [loadingQr, setLoadingQr] = useState(false);

  useEffect(() => {
    if (contactModal && contactIsHtml && contactBodyRef.current) {
      contactBodyRef.current.innerHTML = contactInitialHtml;
    }
  }, [contactModal, contactIsHtml, contactInitialHtml]);
  const [editForm, setEditForm] = useState({
    fullName: '', company: '', email: '', phone: '', notes: '', statusId: '', ownerId: '',
  });

  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    const stored = localStorage.getItem('user');
    if (stored) {
      const user = JSON.parse(stored);
      setCurrentUser(user);
      if (user.role === 'admin') {
        loadUsers();
      }
    }
    loadCustomers();
    loadStatuses();

    const interval = setInterval(loadCustomers, 2 * 60 * 1000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') loadCustomers();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const loadCustomers = async () => {
    try {
      const response = await api.get('/customers');
      setCustomers(response.data);
    } catch (error) {
      console.error('Error loading customers:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      console.error('Error loading users:', error);
    }
  };

  const loadStatuses = async () => {
    try {
      const response = await api.get('/statuses');
      setStatuses(response.data);
    } catch (error) {
      console.error('Error loading statuses:', error);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/customers', formData);
      toast.success('Cliente creado exitosamente');
      setShowModal(false);
      setFormData({ fullName: '', company: '', email: '', phone: '', notes: '' });
      loadCustomers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al crear cliente');
    }
  };

  const openEdit = (customer: Customer) => {
    setMenuOpenId(null);
    setEditingCustomer(customer);
    setEditForm({
      fullName: customer.fullName,
      company: customer.company || '',
      email: customer.email || '',
      phone: customer.phone || '',
      notes: (customer as any).notes || '',
      statusId: String(customer.status?.id ?? ''),
      ownerId: customer.ownerId || '',
    });
  };

  const handleSaveEdit = async () => {
    if (!editingCustomer) return;
    try {
      const payload: any = {
        fullName: editForm.fullName,
        company: editForm.company,
        email: editForm.email || undefined,
        phone: editForm.phone || undefined,
        notes: editForm.notes,
      };
      if (editForm.statusId) payload.statusId = editForm.statusId;
      if (isAdmin && editForm.ownerId) payload.ownerId = editForm.ownerId;
      await api.put(`/customers/${editingCustomer.id}`, payload);
      toast.success('Cliente actualizado');
      setEditingCustomer(null);
      loadCustomers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al actualizar cliente');
    }
  };

  const handleDelete = async (customer: Customer) => {
    setMenuOpenId(null);
    if (!confirm(`¿Eliminar al cliente ${customer.fullName}?`)) return;
    try {
      await api.delete(`/customers/${customer.id}`);
      toast.success('Cliente eliminado');
      loadCustomers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al eliminar cliente');
    }
  };

  const handleAssign = async () => {
    if (!assignModal || !selectedOwner || assigning) return;
    setAssigning(true);
    try {
      await api.put(`/customers/${assignModal.customerId}/assign`, { ownerId: selectedOwner });
      toast.success('Cliente asignado exitosamente');
      setAssignModal(null);
      setSelectedOwner('');
      loadCustomers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al asignar cliente');
    } finally {
      setAssigning(false);
    }
  };

  const loadChat = async (customerId: string) => {
    setLoadingChat(true);
    try {
      const res = await api.get(`/messages/customer/${customerId}`);
      const list: any[] = Array.isArray(res.data) ? res.data : [];
      setChatMessages(
        list
          .filter((m) => m.channel === 'whatsapp')
          .map((m) => ({
            ...m,
            payload: { ...m.payload, content: toPlainText(m.payload?.content) },
          })),
      );
    } catch {
      setChatMessages([]);
    } finally {
      setLoadingChat(false);
      setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  };

  const openWhatsAppChat = (customer: Customer) => {
    setMenuOpenId(null);
    setWaMessage('');
    setWaModal(customer);
  };

  const quickMessages = (customer: Customer): string[] => {
    const name = String(customer.fullName || '').split(' ')[0] || 'hola';
    return [
      `Hola ${name}, ¿cómo estás? Te escribo de Royal Gaming.`,
      `Hola ${name}, te comparto la cotización que preparamos para ${customer.company || 'tu casino'}. ¿La revisamos?`,
      `Hola ${name}, quería hacerte seguimiento a nuestra propuesta. ¿Te gustaría que agendemos una llamada?`,
    ];
  };

  const refreshWaQr = async () => {
    setLoadingQr(true);
    try {
      const res = await api.get('/messages/whatsapp/qr');
      setWaStatus(res.data?.status || 'cerrado');
      setWaQr(res.data?.qr || '');
      setWaPhone(res.data?.phone || '');
    } catch {
      setWaStatus('cerrado');
      setWaQr('');
    } finally {
      setLoadingQr(false);
    }
  };

  const openConnectWa = () => {
    setConnectWa(true);
    setWaQr('');
    setWaStatus('inicializando');
    refreshWaQr();
  };

  useEffect(() => {
    if (!connectWa || waStatus === 'conectado') return;
    const id = setInterval(() => {
      refreshWaQr();
    }, 3000);
    return () => clearInterval(id);
  }, [connectWa, waStatus]);

  const openContact = async (customer: Customer, channel: 'whatsapp' | 'email') => {
    setMenuOpenId(null);
    setContactMessage('');
    setContactSubject('');
    setContactIsHtml(false);
    setContactInitialHtml('');
    setContactAttachments([]);
    setContactSelectedQuote('');
    setContactSelectedTemplate('');
    setContactTemplates([]);
    setContactQuotes([]);
    setContactModal({ customer, channel });
    if (channel === 'whatsapp') {
      setChatMessages([]);
      loadChat(customer.id);
      api
        .get('/messages/channels/status')
        .then((r) => setWaConfigured(Boolean(r.data?.whatsapp?.configured)))
        .catch(() => setWaConfigured(null));
      api
        .get('/quotes', { params: { customerId: customer.id } })
        .then((r) => setContactQuotes(r.data || []))
        .catch(() => setContactQuotes([]));
      return;
    }
    if (channel === 'email') {
      try {
        const [tplRes, qRes] = await Promise.all([
          api.get('/templates', { params: { channel: 'email' } }),
          api.get('/quotes', { params: { customerId: customer.id } }),
        ]);
        const list: any[] = tplRes.data || [];
        setContactTemplates(list);
        setContactQuotes(qRes.data || []);
        const def = list.find((t) => t.isDefault) || list[0] || null;
        if (def) applyTemplate(def, customer);
      } catch {
        setContactIsHtml(true);
        setContactInitialHtml('');
      }
    }
  };

  const applyTemplate = (def: any, customer: Customer) => {
    const body = renderVars(def.body || '', customer);
    setContactSelectedTemplate(String(def.id));
    setContactSubject(renderVars(def.subject || '', customer));
    setContactIsHtml(true);
    setContactInitialHtml(body);
    if (contactBodyRef.current) contactBodyRef.current.innerHTML = body;
  };

  const onSelectTemplate = (id: string) => {
    const def = contactTemplates.find((t) => String(t.id) === id);
    if (def && contactModal) applyTemplate(def, contactModal.customer);
  };

  const renderVars = (content: string, customer: Customer): string => {
    const vars: Record<string, string> = {
      nombre: customer.fullName,
      fullName: customer.fullName,
      empresa: customer.company || '',
      company: customer.company || '',
      email: customer.email || '',
    };
    return content.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_m, key: string) => vars[key] ?? '');
  };
  const buildQuoteHtml = (quote: any, customer: Customer): string => {
    const items = quote.items || [];
    const rows = items
      .map(
        (it: any) =>
          `<tr><td style="padding:8px;border-bottom:1px solid #eee;">${it.product?.name || it.name || 'Producto'}</td><td style="padding:8px;text-align:center;border-bottom:1px solid #eee;">${it.quantity}</td><td style="padding:8px;text-align:right;border-bottom:1px solid #eee;">$${Number(it.unitPrice).toLocaleString()}</td><td style="padding:8px;text-align:right;border-bottom:1px solid #eee;">$${Number(it.subtotal).toLocaleString()}</td></tr>`,
      )
      .join('');
    return `<div style="font-family:Arial,sans-serif;padding:32px;color:#111;max-width:700px;">
      <h1 style="color:#7c3aed;margin:0 0 4px;">${quote.title || 'Cotización'}</h1>
      <p style="color:#666;margin:0 0 20px;">Cliente: <strong>${customer.fullName}</strong>${customer.company ? ' · ' + customer.company : ''}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead><tr style="background:#f5f3ff;"><th style="padding:8px;text-align:left;">Producto</th><th style="padding:8px;">Cant.</th><th style="padding:8px;text-align:right;">Precio</th><th style="padding:8px;text-align:right;">Subtotal</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="text-align:right;margin-top:20px;font-size:16px;">
        <p>Subtotal: <strong>$${Number(quote.subtotal || 0).toLocaleString()}</strong></p>
        <p style="font-size:20px;color:#7c3aed;">Total: <strong>$${Number(quote.total || 0).toLocaleString()}</strong></p>
      </div>
      ${quote.notes ? `<p style="color:#666;margin-top:20px;font-size:13px;">${quote.notes}</p>` : ''}
    </div>`;
  };

  const generateQuotePdfBase64 = async (quote: any, customer: Customer): Promise<string> => {
    const html2canvas = (await import('html2canvas')).default;
    const { jsPDF } = await import('jspdf');
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.left = '-9999px';
    container.style.top = '0';
    container.style.background = '#ffffff';
    container.innerHTML = buildQuoteHtml(quote, customer);
    document.body.appendChild(container);
    try {
      const canvas = await html2canvas(container, { scale: 2, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgW = pageW;
      const imgH = (canvas.height * imgW) / canvas.width;
      let heightLeft = imgH;
      let position = 0;
      pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
      heightLeft -= pageH;
      while (heightLeft > 0) {
        position = heightLeft - imgH;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgW, imgH);
        heightLeft -= pageH;
      }
      return pdf.output('datauristring').split(',')[1];
    } finally {
      document.body.removeChild(container);
    }
  };

  const attachQuote = async () => {
    if (!contactSelectedQuote || !contactModal) return;
    const quote = contactQuotes.find((q) => String(q.id) === contactSelectedQuote);
    if (!quote) return;
    setAttaching(true);
    try {
      const content = await generateQuotePdfBase64(quote, contactModal.customer);
      setContactAttachments((prev) => [
        ...prev,
        { filename: `Cotizacion_${quote.title || quote.id}.pdf`, content, contentType: 'application/pdf' },
      ]);
      toast.success('Cotización adjuntada');
    } catch (e: any) {
      toast.error('No se pudo generar el PDF: ' + (e?.message || 'error'));
    } finally {
      setAttaching(false);
    }
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = String(reader.result).split(',')[1];
        setContactAttachments((prev) => [
          ...prev,
          { filename: file.name, content: base64, contentType: file.type || 'application/octet-stream' },
        ]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleSendMessage = async () => {
    if (!contactModal || sendingMessage) return;
    const { customer, channel } = contactModal;
    // En email con editor gráfico, leer el HTML renderizado del contenteditable
    const body =
      channel === 'email' && contactBodyRef.current
        ? contactBodyRef.current.innerHTML.trim()
        : contactMessage.trim();
    if (!body && !(channel === 'whatsapp' && contactAttachments.length > 0)) return;
    setSendingMessage(true);
    try {
      const payload: Record<string, any> = { content: body };
      if (channel === 'email' && contactSubject.trim()) payload.subject = contactSubject;
      if (channel === 'email' && contactIsHtml) payload.html = true;
      if (contactAttachments.length) payload.attachments = contactAttachments;
      if (channel === 'email' && contactSelectedTemplate)
        payload.templateId = Number(contactSelectedTemplate);

      const res = await api.post('/messages', {
        customerId: customer.id,
        channel,
        direction: 'out',
        payload,
      });

      const sent = res.data;
      if (sent.status === 'fallido') {
        toast.error(`No se pudo enviar: ${sent.payload?.error || 'error desconocido'}`, { duration: 6000 });
      } else {
        toast.success(channel === 'whatsapp' ? 'Mensaje enviado por WhatsApp' : 'Email enviado exitosamente');
        setContactMessage('');
        setContactSubject('');
        if (channel === 'whatsapp') {
          setContactAttachments([]);
          setContactSelectedQuote('');
          await loadChat(customer.id);
        } else {
          setContactModal(null);
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al enviar mensaje');
    } finally {
      setSendingMessage(false);
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(search.toLowerCase()) ||
      c.company?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase()),
  );

  const sellerOptions = users.filter((u) => u.id !== currentUser?.id);
  const vendedores = sellerOptions.filter((u) => u.role === 'vendedor');
  const assignOptions = vendedores.length > 0 ? vendedores : sellerOptions;
  const assignCustomer = assignModal
    ? customers.find((c) => c.id === assignModal.customerId)
    : null;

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
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {isAdmin ? 'Todos los Clientes' : 'Mis Clientes'}
            </h1>
            <p className="text-muted-foreground mt-1">{customers.length} clientes registrados</p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-5 py-3 gradient-primary text-white rounded-xl font-medium hover:shadow-royal transition-all duration-300"
          >
            <Plus className="w-5 h-5" />
            Nuevo Cliente
          </button>
        </div>

        {/* Search & Filters */}
        <div className="mb-6 flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar por nombre, empresa o email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
            />
          </div>
          <button className="inline-flex items-center gap-2 px-4 py-3 bg-card border border-border rounded-xl hover:bg-accent transition-colors text-sm font-medium">
            <Filter className="w-4 h-4" />
            Filtrar
          </button>
        </div>

        {/* Table */}
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Empresa
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Contacto
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Vendedor
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} onClick={() => router.push(`/customers/${customer.id}`)} className="hover:bg-muted/50 transition-colors cursor-pointer">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                          {customer.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-card-foreground">{customer.fullName}</p>
                          <p className="text-xs text-muted-foreground">{customer.email || 'Sin email'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-card-foreground">
                        <Building2 className="w-4 h-4 text-muted-foreground" />
                        {customer.company || <span className="text-muted-foreground italic">Sin empresa</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {customer.phone && (
                          <div className="flex items-center gap-1.5 text-sm text-card-foreground">
                            <Phone className="w-3.5 h-3.5 text-green-500" />
                            {customer.phone}
                          </div>
                        )}
                        {customer.email && (
                          <div className="flex items-center gap-1.5 text-sm text-card-foreground">
                            <Mail className="w-3.5 h-3.5 text-blue-500" />
                            {customer.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {customer.status ? (
                        <span
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full"
                          style={{
                            backgroundColor: customer.status.color + '20',
                            color: customer.status.color,
                          }}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: customer.status.color }}
                          />
                          {customer.status.name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-sm">Sin estado</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-card-foreground">
                        <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                          <User className="w-3.5 h-3.5 text-muted-foreground" />
                        </div>
                        <span className="text-sm">{customer.owner?.fullName || 'Sin asignar'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="relative inline-block text-left">
                        <button
                          onClick={(e) => { e.stopPropagation(); setMenuOpenId(menuOpenId === customer.id ? null : customer.id); }}
                          className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
                          title="Acciones"
                        >
                          <MoreVertical className="w-5 h-5" />
                        </button>
                        {menuOpenId === customer.id && (
                          <div className="absolute right-0 mt-1 w-44 bg-card border border-border rounded-xl shadow-lg z-20 py-1">
                            <button
                              onClick={(e) => { e.stopPropagation(); openEdit(customer); }}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted transition-colors text-card-foreground"
                            >
                              <Pencil className="w-4 h-4" /> Editar
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); openContact(customer, 'whatsapp'); }}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted transition-colors text-card-foreground"
                            >
                              <MessageCircle className="w-4 h-4 text-green-600" /> Enviar mensaje por WhatsApp
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); openWhatsAppChat(customer); }}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted transition-colors text-card-foreground"
                            >
                              <Send className="w-4 h-4 text-muted-foreground" /> Usar interfaz de WhatsApp Web
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); openContact(customer, 'email'); }}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted transition-colors text-card-foreground"
                            >
                              <Mail className="w-4 h-4 text-blue-500" /> Enviar Email
                            </button>
                            {isAdmin && (
                              <button
                                onClick={(e) => { e.stopPropagation(); setMenuOpenId(null); setAssignModal({ customerId: customer.id, currentOwner: customer.ownerId || '' }); setSelectedOwner(customer.ownerId || ''); if (users.length === 0) loadUsers(); }}
                                className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-muted transition-colors text-card-foreground"
                              >
                                <UserCheck className="w-4 h-4" /> Asignar
                              </button>
                            )}
                            <button
                              onClick={(e) => { e.stopPropagation(); handleDelete(customer); }}
                              className="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-red-600"
                            >
                              <Trash2 className="w-4 h-4" /> Eliminar
                            </button>
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
                      <p className="text-muted-foreground font-medium">No se encontraron clientes</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {search ? 'Intenta con otro término de búsqueda' : 'Crea tu primer cliente para comenzar'}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Create Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-card rounded-2xl border border-border w-full max-w-md shadow-2xl">
              <div className="flex items-center justify-between p-6 border-b border-border">
                <h2 className="text-xl font-bold text-card-foreground">Nuevo Cliente</h2>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              <form onSubmit={handleCreate} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">
                    Nombre completo *
                  </label>
                  <input
                    type="text"
                    placeholder="Juan Pérez"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">
                    Empresa
                  </label>
                  <input
                    type="text"
                    placeholder="Acme Corp"
                    value={formData.company}
                    onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-card-foreground mb-1.5">
                      Email
                    </label>
                    <input
                      type="email"
                      placeholder="juan@email.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-card-foreground mb-1.5">
                      Teléfono
                    </label>
                    <input
                      type="tel"
                      placeholder="+57 300 123 4567"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">
                    Notas
                  </label>
                  <textarea
                    placeholder="Información adicional sobre el cliente..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-5 py-2.5 text-sm font-medium border border-border rounded-xl hover:bg-muted transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-medium gradient-primary text-white rounded-xl hover:shadow-royal transition-all duration-300"
                  >
                    Crear Cliente
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Edit Modal */}
        {editingCustomer && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-card rounded-2xl border border-border w-full max-w-md shadow-2xl">
              <div className="flex items-center justify-between p-6 border-b border-border">
                <h2 className="text-xl font-bold text-card-foreground">Editar Cliente</h2>
                <button onClick={() => setEditingCustomer(null)} className="p-2 rounded-lg hover:bg-muted transition-colors">
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); handleSaveEdit(); }} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">Nombre completo *</label>
                  <input type="text" required value={editForm.fullName}
                    onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">Empresa</label>
                  <input type="text" value={editForm.company}
                    onChange={(e) => setEditForm({ ...editForm, company: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-card-foreground mb-1.5">Email</label>
                    <input type="email" value={editForm.email}
                      onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-card-foreground mb-1.5">Teléfono</label>
                    <input type="tel" value={editForm.phone}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">Estado</label>
                  <select value={editForm.statusId}
                    onChange={(e) => setEditForm({ ...editForm, statusId: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all">
                    <option value="">Sin estado</option>
                    {statuses.map((s) => (<option key={s.id} value={String(s.id)}>{s.name}</option>))}
                  </select>
                </div>
                {isAdmin && (
                  <div>
                    <label className="block text-sm font-medium text-card-foreground mb-1.5">Vendedor</label>
                    <select value={editForm.ownerId}
                      onChange={(e) => setEditForm({ ...editForm, ownerId: e.target.value })}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all">
                      <option value="">Sin asignar</option>
                      {users.map((u) => (<option key={u.id} value={u.id}>{u.fullName}</option>))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-1.5">Notas</label>
                  <textarea rows={3} value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none" />
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button type="button" onClick={() => setEditingCustomer(null)}
                    className="px-5 py-2.5 text-sm font-medium border border-border rounded-xl hover:bg-muted transition-colors">Cancelar</button>
                  <button type="submit"
                    className="px-5 py-2.5 text-sm font-medium gradient-primary text-white rounded-xl hover:shadow-royal transition-all duration-300">Guardar Cambios</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Assign Modal */}
        {assignModal && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setAssignModal(null)}
          >
            <div
              className="bg-card rounded-2xl border border-border w-full max-w-md shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-6 border-b border-border">
                <div>
                  <h2 className="text-xl font-bold text-card-foreground">Asignar Cliente</h2>
                  {assignCustomer && (
                    <p className="text-sm text-muted-foreground mt-0.5">{assignCustomer.fullName}</p>
                  )}
                </div>
                <button
                  onClick={() => setAssignModal(null)}
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-card-foreground mb-2">
                    Seleccionar vendedor
                  </label>
                  <div className="max-h-72 overflow-y-auto space-y-2">
                    {assignOptions.map((u) => {
                      const selected = selectedOwner === u.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => setSelectedOwner(u.id)}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition-all ${
                            selected
                              ? 'border-primary bg-primary/5 ring-2 ring-primary/30'
                              : 'border-border bg-background hover:bg-muted'
                          }`}
                        >
                          <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                            {u.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-card-foreground truncate">
                              {u.fullName}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                          </div>
                          <div
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                              selected ? 'border-primary bg-primary' : 'border-border'
                            }`}
                          >
                            {selected && <Check className="w-3 h-3 text-white" />}
                          </div>
                        </button>
                      );
                    })}
                    {assignOptions.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-6">
                        No hay vendedores disponibles
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    onClick={() => setAssignModal(null)}
                    className="px-5 py-2.5 text-sm font-medium border border-border rounded-xl hover:bg-muted transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={handleAssign}
                    disabled={!selectedOwner || assigning}
                    className="px-5 py-2.5 text-sm font-medium gradient-primary text-white rounded-xl hover:shadow-royal transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
                  >
                    {assigning && (
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    )}
                    Asignar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* WhatsApp directo: cada vendedor envía desde su propio número */}
        {waModal && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setWaModal(null)}
          >
            <div
              className="bg-card rounded-3xl border border-border w-full max-w-md shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 p-5 border-b border-border bg-gradient-to-r from-green-500/15 via-green-500/5 to-transparent">
                <div className="w-11 h-11 rounded-full bg-green-500/20 flex items-center justify-center">
                  <MessageCircle className="w-5 h-5 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-card-foreground truncate">{waModal.fullName}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {waModal.company || 'Sin empresa'} · {waModal.phone || 'Sin teléfono'}
                  </p>
                </div>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-green-500/15 text-green-700 dark:text-green-400 rounded-full whitespace-nowrap">
                  WhatsApp Web
                </span>
                <button
                  onClick={() => setWaModal(null)}
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <div className="p-5 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {['Saludo', 'Cotización', 'Seguimiento'].map((label, i) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setWaMessage(quickMessages(waModal)[i])}
                      className="px-3 py-1.5 text-xs font-medium border border-border rounded-full hover:bg-muted transition-colors text-card-foreground"
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <textarea
                  placeholder={`Hola ${String(waModal.fullName || '').split(' ')[0]}, ...`}
                  value={waMessage}
                  onChange={(e) => setWaMessage(e.target.value)}
                  rows={5}
                  className="w-full px-4 py-3 bg-background border border-border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500/50 resize-none"
                />

                <div className="flex items-start gap-2 p-3 bg-green-500/10 rounded-2xl">
                  <AlertCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <p className="text-xs text-green-700 dark:text-green-400">
                    Se abrirá <strong>WhatsApp Web</strong> con el mensaje listo y se enviará desde{' '}
                    <strong>tu propio número</strong>. Solo pulsa <strong>Enviar</strong>.
                  </p>
                </div>
              </div>

              <div className="flex justify-end gap-2 px-5 pb-5">
                <button
                  type="button"
                  onClick={() => setWaModal(null)}
                  className="px-5 py-2.5 text-sm font-medium border border-border rounded-xl hover:bg-muted transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (openWhatsApp(waModal.phone, waMessage)) {
                      toast.success('Abriendo WhatsApp...');
                      setWaModal(null);
                    } else {
                      toast.error('El cliente no tiene teléfono válido');
                    }
                  }}
                  className="px-5 py-2.5 text-sm font-medium gradient-primary text-white rounded-xl hover:shadow-royal transition-all duration-300 inline-flex items-center gap-2"
                >
                  <Send className="w-4 h-4" /> Abrir en WhatsApp
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Conectar mi WhatsApp (QR por vendedor) */}
        {connectWa && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setConnectWa(false)}
          >
            <div
              className="bg-card rounded-3xl border border-border w-full max-w-sm shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between p-5 border-b border-border bg-gradient-to-r from-green-500/15 via-green-500/5 to-transparent">
                <h2 className="text-lg font-bold text-card-foreground flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-green-600" /> Conectar mi WhatsApp
                </h2>
                <button
                  onClick={() => setConnectWa(false)}
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <div className="p-5 flex flex-col items-center gap-3">
                {waStatus === 'conectado' ? (
                  <>
                    <div className="w-14 h-14 rounded-full bg-green-500/15 flex items-center justify-center">
                      <Check className="w-7 h-7 text-green-600" />
                    </div>
                    <p className="font-semibold text-card-foreground">WhatsApp conectado</p>
                    {waPhone && <p className="text-sm text-muted-foreground">Número: +{waPhone}</p>}
                    <p className="text-xs text-muted-foreground text-center">
                      Ya puedes enviar mensajes desde tu propio número.
                    </p>
                    <button
                      onClick={async () => {
                        await api.post('/messages/whatsapp/disconnect');
                        setWaQr('');
                        setWaPhone('');
                        setWaStatus('cerrado');
                        refreshWaQr();
                      }}
                      className="mt-2 px-4 py-2 text-sm border border-border rounded-xl hover:bg-muted transition-colors"
                    >
                      Desvincular
                    </button>
                  </>
                ) : waQr ? (
                  <>
                    <img
                      src={waQr}
                      alt="Código QR"
                      className="w-56 h-56 rounded-xl border border-border bg-white p-2"
                    />
                    <p className="text-sm text-card-foreground text-center">
                      Escanea este QR en WhatsApp → <strong>Dispositivos vinculados</strong>
                    </p>
                    <p className="text-xs text-muted-foreground text-center">
                      Solo una vez; la sesión queda guardada para los próximos envíos.
                    </p>
                  </>
                ) : (
                  <div className="py-8 flex flex-col items-center gap-2">
                    {loadingQr ? (
                      <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
                    ) : (
                      <p className="text-sm text-muted-foreground">Generando código QR...</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Contact Modal */}
        {contactModal && (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => !sendingMessage && setContactModal(null)}
          >
            <div
              className={`bg-card rounded-2xl border border-border w-full shadow-2xl flex flex-col ${
                contactModal.channel === 'whatsapp' ? 'max-w-lg h-[80vh]' : 'max-w-md'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className={`flex items-center justify-between p-5 border-b border-border ${
                  contactModal.channel === 'whatsapp'
                    ? 'bg-gradient-to-r from-green-500/15 via-green-500/5 to-transparent'
                    : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {contactModal.channel === 'whatsapp' && (
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
                      <MessageCircle className="w-5 h-5 text-green-600" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-card-foreground flex items-center gap-2 truncate">
                      {contactModal.channel === 'whatsapp' ? (
                        <>Enviar WhatsApp</>
                      ) : (
                        <>
                          <Mail className="w-5 h-5 text-blue-500" /> Enviar Email
                        </>
                      )}
                    </h2>
                    <p className="text-sm text-muted-foreground truncate">
                      {contactModal.customer.fullName}
                      {' · '}
                      {contactModal.channel === 'whatsapp'
                        ? contactModal.customer.phone || 'Sin teléfono'
                        : contactModal.customer.email || 'Sin email'}
                    </p>
                  </div>
                </div>
                {contactModal.channel === 'whatsapp' && (
                  <button
                    onClick={openConnectWa}
                    className="p-2 rounded-lg hover:bg-muted transition-colors"
                    title="Conectar mi WhatsApp"
                  >
                    <QrCode className="w-5 h-5 text-muted-foreground" />
                  </button>
                )}
                <button
                  onClick={() => setContactModal(null)}
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              {contactModal.channel === 'whatsapp' && (
                <>
                  <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2 bg-muted/30">
                    {loadingChat ? (
                      <div className="flex justify-center py-8">
                        <div className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
                      </div>
                    ) : chatMessages.length === 0 ? (
                      <div className="text-center py-10">
                        <MessageCircle className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-40" />
                        <p className="text-sm text-muted-foreground">Aún no hay mensajes con este cliente.</p>
                        <p className="text-xs text-muted-foreground mt-1">Escribe el primero 👇</p>
                      </div>
                    ) : (
                      chatMessages.map((m) => {
                        const out = m.direction === 'out';
                        return (
                          <div key={m.id} className={`flex ${out ? 'justify-end' : 'justify-start'}`}>
                            <div
                              className={`max-w-[80%] px-3 py-2 rounded-2xl text-sm shadow-sm ${
                                out
                                  ? 'bg-green-600 text-white rounded-br-md'
                                  : 'bg-card text-card-foreground border border-border rounded-bl-md'
                              }`}
                            >
                              <p className="whitespace-pre-wrap break-words">
                                {m.payload?.content || (m.payload?.attachments?.length ? '📎 Adjunto' : '')}
                              </p>
                              <p
                                className={`text-[10px] mt-1 text-right ${
                                  out ? 'text-green-100' : 'text-muted-foreground'
                                }`}
                              >
                                {new Date(m.createdAt).toLocaleTimeString('es-CO', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                                {out ? ' ✓' : ''}
                              </p>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>
                  <div className="p-3 border-t border-border space-y-2">
                    {contactAttachments.length > 0 && (
                      <ul className="flex flex-wrap gap-1.5">
                        {contactAttachments.map((a, i) => (
                          <li
                            key={i}
                            className="flex items-center gap-1 px-2 py-1 bg-muted rounded-lg text-xs"
                          >
                            <span className="truncate max-w-[140px] text-card-foreground">{a.filename}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setContactAttachments((prev) => prev.filter((_, idx) => idx !== i))
                              }
                              className="text-red-500"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="flex items-end gap-2">
                      <textarea
                        placeholder="Escribe tu mensaje..."
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                          }
                        }}
                        rows={1}
                        className="flex-1 px-3 py-2.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none max-h-32"
                      />
                      <button
                        type="button"
                        onClick={handleSendMessage}
                        disabled={sendingMessage || (!contactMessage.trim() && contactAttachments.length === 0)}
                        className="p-2.5 gradient-primary text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed"
                        title="Enviar"
                      >
                        {sendingMessage ? (
                          <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border border-border rounded-lg hover:bg-muted cursor-pointer">
                        <ImageIcon className="w-3.5 h-3.5 text-purple-500" /> Imagen
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFileAttach}
                          className="hidden"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border border-border rounded-lg hover:bg-muted cursor-pointer">
                        <Mic className="w-3.5 h-3.5 text-orange-500" /> Audio
                        <input
                          type="file"
                          accept="audio/*"
                          multiple
                          onChange={handleFileAttach}
                          className="hidden"
                        />
                      </label>
                      {contactQuotes.length > 0 && (
                        <div className="flex items-center gap-1.5">
                          <select
                            value={contactSelectedQuote}
                            onChange={(e) => setContactSelectedQuote(e.target.value)}
                            className="px-2 py-1.5 bg-background border border-border rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 max-w-[170px]"
                          >
                            <option value="">Cotización...</option>
                            {contactQuotes.map((q) => (
                              <option key={q.id} value={String(q.id)}>
                                {q.title || 'Cotización'} · ${Number(q.total || 0).toLocaleString()}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={attachQuote}
                            disabled={!contactSelectedQuote || attaching}
                            className="px-2.5 py-1.5 text-xs bg-primary text-white rounded-lg disabled:opacity-50 inline-flex items-center gap-1"
                          >
                            {attaching ? (
                              <span className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                            ) : (
                              <FileText className="w-3.5 h-3.5" />
                            )}
                            Adjuntar
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}
              {contactModal.channel === 'email' && (
              <form onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }} className="p-6 space-y-4">
                {contactModal.channel === 'email' && contactTemplates.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-card-foreground mb-1.5">Plantilla</label>
                    <select
                      value={contactSelectedTemplate}
                      onChange={(e) => onSelectTemplate(e.target.value)}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    >
                      {contactTemplates.map((t) => (
                        <option key={t.id} value={String(t.id)}>
                          {t.name}
                          {t.isDefault ? ' ★' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {contactModal.channel === 'email' && (
                  <div>
                    <label className="block text-sm font-medium text-card-foreground mb-1.5">Asunto</label>
                    <input
                      type="text"
                      placeholder="Asunto del correo"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all"
                    />
                  </div>
                )}
                {contactModal.channel === 'email' ? (
                  <div>
                    <label className="block text-sm font-medium text-card-foreground mb-1.5">
                      Mensaje (puedes editar directamente sobre el diseño) *
                    </label>
                    <div
                      ref={contactBodyRef}
                      contentEditable
                      suppressContentEditableWarning
                      className="w-full min-h-[220px] max-h-[50vh] overflow-y-auto px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-card-foreground"
                      style={{ outline: 'none' }}
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-card-foreground mb-1.5">Mensaje *</label>
                    <textarea
                      placeholder="Escribe tu mensaje..."
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      className="w-full px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all resize-none"
                      rows={4}
                      required
                    />
                  </div>
                )}
                {contactModal.channel === 'email' && (
                  <div className="space-y-2 pt-2 border-t border-border">
                    <label className="block text-sm font-medium text-card-foreground">Adjuntos</label>
                    {contactQuotes.length > 0 && (
                      <div className="flex items-center gap-2">
                        <select
                          value={contactSelectedQuote}
                          onChange={(e) => setContactSelectedQuote(e.target.value)}
                          className="flex-1 px-3 py-2 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                          <option value="">Seleccionar cotización...</option>
                          {contactQuotes.map((q) => (
                            <option key={q.id} value={String(q.id)}>
                              {q.title || 'Cotización'} · ${Number(q.total || 0).toLocaleString()}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={attachQuote}
                          disabled={!contactSelectedQuote || attaching}
                          className="px-3 py-2 text-sm bg-primary text-white rounded-xl disabled:opacity-50 inline-flex items-center gap-1.5"
                        >
                          {attaching ? (
                            <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                          ) : (
                            <FileText className="w-4 h-4" />
                          )}
                          Adjuntar PDF
                        </button>
                      </div>
                    )}
                    <label className="inline-flex items-center gap-2 px-3 py-2 text-sm border border-border rounded-xl hover:bg-muted cursor-pointer">
                      <Plus className="w-4 h-4" /> Subir archivo
                      <input type="file" multiple onChange={handleFileAttach} className="hidden" />
                    </label>
                    {contactAttachments.length > 0 && (
                      <ul className="space-y-1">
                        {contactAttachments.map((a, i) => (
                          <li key={i} className="flex items-center justify-between px-3 py-1.5 bg-muted rounded-lg text-sm">
                            <span className="truncate text-card-foreground">{a.filename}</span>
                            <button
                              type="button"
                              onClick={() => setContactAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                              className="p-1 rounded hover:bg-card text-red-500"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setContactModal(null)}
                    disabled={sendingMessage}
                    className="px-5 py-2.5 text-sm font-medium border border-border rounded-xl hover:bg-muted transition-colors disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={sendingMessage}
                    className="px-5 py-2.5 text-sm font-medium gradient-primary text-white rounded-xl hover:shadow-royal transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
                  >
                    {sendingMessage ? (
                      <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    Enviar
                  </button>
                </div>
              </form>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
