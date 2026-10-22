'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import Sidebar from '@/components/layout/sidebar';
import {
  Send,
  MessageSquare,
  Mail,
  Search,
  User,
  Phone,
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Customer {
  id: string;
  fullName: string;
  phone: string;
  email: string;
}

interface Message {
  id: string;
  channel: 'whatsapp' | 'email';
  direction: 'in' | 'out';
  status: 'pendiente' | 'enviado' | 'entregado' | 'leido' | 'fallido';
  payload: { content?: string; subject?: string; error?: string } | null;
  createdAt: string;
  template?: { id: number; name: string } | null;
}

interface Template {
  id: number;
  channel: 'whatsapp' | 'email';
  name: string;
  subject?: string;
  body: string;
}

const STATUS_CONFIG: Record<Message['status'], { label: string; icon: typeof CheckCircle2; className: string }> = {
  pendiente: { label: 'Pendiente', icon: Clock, className: 'text-yellow-500' },
  enviado: { label: 'Enviado', icon: CheckCircle2, className: 'text-green-500' },
  entregado: { label: 'Entregado', icon: CheckCircle2, className: 'text-green-500' },
  leido: { label: 'Leído', icon: CheckCircle2, className: 'text-green-500' },
  fallido: { label: 'Fallido', icon: AlertCircle, className: 'text-red-500' },
};

export default function MessagesPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [channel, setChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [message, setMessage] = useState('');
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const [history, setHistory] = useState<Message[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [channelsStatus, setChannelsStatus] = useState<Record<string, { configured: boolean; provider: string }> | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
      return;
    }
    loadCustomers();
    loadChannelsStatus();
    loadTemplates();
  }, []);

  useEffect(() => {
    if (selectedCustomer) {
      loadHistory(selectedCustomer.id);
    }
  }, [selectedCustomer?.id]);

  const loadChannelsStatus = async () => {
    try {
      const res = await api.get('/messages/channels/status');
      setChannelsStatus(res.data);
    } catch {
      setChannelsStatus(null);
    }
  };

  const loadTemplates = async () => {
    try {
      const res = await api.get('/templates');
      setTemplates(res.data);
    } catch {
      setTemplates([]);
    }
  };

  const loadHistory = async (customerId: string) => {
    setHistoryLoading(true);
    try {
      const res = await api.get(`/messages/customer/${customerId}`);
      setHistory(res.data);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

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

  const applyTemplate = (template: Template) => {
    setMessage(template.body);
    if (template.subject) setSubject(template.subject);
    toast.success(`Plantilla "${template.name}" aplicada`);
  };

  const channelTemplates = templates.filter((t) => t.channel === channel);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !message.trim()) return;

    setSending(true);
    try {
      const payload: Record<string, any> = { content: message };
      if (channel === 'email' && subject.trim()) payload.subject = subject;

      const res = await api.post('/messages', {
        customerId: selectedCustomer.id,
        channel,
        direction: 'out',
        payload,
      });

      const sent: Message = res.data;
      if (sent.status === 'fallido') {
        toast.error(`No se pudo enviar: ${sent.payload?.error || 'error desconocido'}`, {
          duration: 6000,
        });
      } else {
        toast.success(
          channel === 'whatsapp'
            ? 'Mensaje enviado por WhatsApp'
            : 'Email enviado exitosamente',
        );
        setMessage('');
        setSubject('');
      }
      loadHistory(selectedCustomer.id);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Error al enviar mensaje');
    } finally {
      setSending(false);
    }
  };

  const filteredCustomers = customers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(search.toLowerCase()) ||
      c.phone?.includes(search) ||
      c.email?.toLowerCase().includes(search.toLowerCase()),
  );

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
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Mensajería</h1>
            <p className="text-muted-foreground mt-1">Envía mensajes por WhatsApp o Email</p>
          </div>
          {channelsStatus && (
            <div className="flex items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                  channelsStatus.whatsapp?.configured
                    ? 'border-green-500/40 text-green-600 bg-green-500/10'
                    : 'border-yellow-500/40 text-yellow-600 bg-yellow-500/10'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                WhatsApp {channelsStatus.whatsapp?.configured ? 'activo' : 'sin configurar'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                  channelsStatus.email?.configured
                    ? 'border-green-500/40 text-green-600 bg-green-500/10'
                    : 'border-yellow-500/40 text-yellow-600 bg-yellow-500/10'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                Email ({channelsStatus.email?.provider || '—'}) {channelsStatus.email?.configured ? 'activo' : 'sin configurar'}
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-180px)]">
          {/* Customer List */}
          <div className="bg-card rounded-2xl border border-border flex flex-col">
            <div className="p-4 border-b border-border">
              <h3 className="font-semibold text-card-foreground mb-3">Contactos</h3>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Buscar..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {filteredCustomers.map((customer) => (
                <button
                  key={customer.id}
                  onClick={() => setSelectedCustomer(customer)}
                  className={`w-full text-left p-3 rounded-xl transition-all duration-200 mb-1 ${
                    selectedCustomer?.id === customer.id
                      ? 'bg-primary/10 border border-primary/30'
                      : 'hover:bg-muted border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                      {customer.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-card-foreground text-sm truncate">{customer.fullName}</p>
                      <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                        {customer.phone ? (
                          <>
                            <Phone className="w-3 h-3" />
                            {customer.phone}
                          </>
                        ) : (
                          <>
                            <Mail className="w-3 h-3" />
                            {customer.email || 'Sin contacto'}
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
              {filteredCustomers.length === 0 && (
                <div className="py-8 text-center">
                  <User className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                  <p className="text-xs text-muted-foreground">Sin contactos</p>
                </div>
              )}
            </div>
          </div>

          {/* Message Composer + History */}
          <div className="lg:col-span-2 bg-card rounded-2xl border border-border flex flex-col overflow-hidden">
            {selectedCustomer ? (
              <>
                {/* Header */}
                <div className="p-4 border-b border-border flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-bold">
                    {selectedCustomer.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-card-foreground">{selectedCustomer.fullName}</p>
                    <p className="text-xs text-muted-foreground">{selectedCustomer.phone || selectedCustomer.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadHistory(selectedCustomer.id)}
                    className="p-2 rounded-lg text-muted-foreground hover:text-card-foreground hover:bg-muted transition-all"
                    title="Actualizar historial"
                  >
                    <RefreshCw className={`w-4 h-4 ${historyLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {/* History */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-background/50 min-h-[140px]">
                  {historyLoading && history.length === 0 ? (
                    <div className="py-6 text-center text-sm text-muted-foreground">Cargando historial...</div>
                  ) : history.length === 0 ? (
                    <div className="py-6 text-center">
                      <MessageSquare className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                      <p className="text-sm text-muted-foreground">Sin mensajes con este contacto</p>
                    </div>
                  ) : (
                    history.map((msg) => {
                      const statusCfg = STATUS_CONFIG[msg.status] || STATUS_CONFIG.pendiente;
                      const StatusIcon = statusCfg.icon;
                      const isOut = msg.direction === 'out';
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isOut ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-2.5 border ${
                              isOut
                                ? msg.status === 'fallido'
                                  ? 'bg-red-500/10 border-red-500/30'
                                  : 'bg-primary/10 border-primary/20'
                                : 'bg-card border-border'
                            }`}
                          >
                            <div className="flex items-center gap-2 mb-1 text-[11px] text-muted-foreground">
                              {msg.channel === 'whatsapp' ? (
                                <MessageSquare className="w-3 h-3" />
                              ) : (
                                <Mail className="w-3 h-3" />
                              )}
                              <span className="uppercase">{msg.channel}</span>
                              <span>·</span>
                              <span>{new Date(msg.createdAt).toLocaleString('es-CO')}</span>
                            </div>
                            {msg.channel === 'email' && msg.payload?.subject && (
                              <p className="text-sm font-semibold text-card-foreground mb-0.5">
                                {msg.payload.subject}
                              </p>
                            )}
                            <p className="text-sm text-card-foreground whitespace-pre-wrap break-words">
                              {msg.payload?.content}
                            </p>
                            {msg.payload?.error && (
                              <p className="text-xs text-red-500 mt-1 flex items-start gap-1">
                                <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                                {msg.payload.error}
                              </p>
                            )}
                            <div className={`flex items-center gap-1 mt-1 text-[11px] ${statusCfg.className}`}>
                              <StatusIcon className="w-3 h-3" />
                              {statusCfg.label}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Channel Toggle */}
                <div className="p-4 border-t border-border">
                  <div className="flex items-center gap-2 p-1 bg-background rounded-xl">
                    <button
                      type="button"
                      onClick={() => setChannel('whatsapp')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        channel === 'whatsapp'
                          ? 'bg-green-500 text-white shadow-lg shadow-green-500/20'
                          : 'text-muted-foreground hover:text-card-foreground'
                      }`}
                    >
                      <MessageSquare className="w-4 h-4" />
                      WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => setChannel('email')}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                        channel === 'email'
                          ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/20'
                          : 'text-muted-foreground hover:text-card-foreground'
                      }`}
                    >
                      <Mail className="w-4 h-4" />
                      Email
                    </button>
                  </div>
                </div>

                {/* Message Input */}
                <form onSubmit={handleSend} className="p-4 pt-0">
                  {channelTemplates.length > 0 && (
                    <div className="mb-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs text-muted-foreground inline-flex items-center gap-1">
                          <FileText className="w-3.5 h-3.5" />
                          Plantillas:
                        </span>
                        {channelTemplates.map((tpl) => (
                          <button
                            key={tpl.id}
                            type="button"
                            onClick={() => applyTemplate(tpl)}
                            className="text-xs px-2.5 py-1 rounded-full border border-border bg-background hover:bg-muted text-muted-foreground hover:text-card-foreground transition-all"
                            title={tpl.body.slice(0, 120)}
                          >
                            {tpl.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {channel === 'email' && (
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Asunto del email"
                      className="w-full mb-3 px-4 py-2.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
                    />
                  )}

                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      channel === 'whatsapp'
                        ? 'Escribe tu mensaje de WhatsApp...'
                        : 'Escribe tu mensaje de email...'
                    }
                    className="w-full h-28 px-4 py-3 bg-background border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none transition-all text-sm"
                    required
                  />
                  <div className="flex items-center justify-between mt-3">
                    <p className="text-xs text-muted-foreground">
                      {channel === 'whatsapp' ? 'Envío vía WhatsApp Business API' : 'Envío vía email transaccional'}
                    </p>
                    <button
                      type="submit"
                      disabled={sending || !message.trim()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 gradient-primary text-white rounded-xl font-medium hover:shadow-royal transition-all duration-300 disabled:opacity-50"
                    >
                      {sending ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      {sending ? 'Enviando...' : 'Enviar'}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <MessageSquare className="w-8 h-8 text-primary" />
                  </div>
                  <p className="text-muted-foreground font-medium">Selecciona un contacto</p>
                  <p className="text-sm text-muted-foreground mt-1">para ver el historial y enviar un mensaje</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
