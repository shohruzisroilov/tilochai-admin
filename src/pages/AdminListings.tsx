import React, { useState, useEffect } from 'react';
import {
  Megaphone,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  Eye,
  ToggleLeft,
  ToggleRight,
  Edit,
  Trash2,
  AlertCircle,
  User,
  ExternalLink,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import {
  getAdminListings,
  updateAdminListingStatus,
  toggleAdminListingActive,
  updateAdminListing,
  deleteAdminListing,
} from '../api/adminApi';

interface AdminListingsProps {
  secret: string;
}

export default function AdminListings({ secret }: AdminListingsProps) {
  const [listings, setListings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending'); // default to pending for easy moderation
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });

  // Modal states
  const [rejectModalListing, setRejectModalListing] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [editModalListing, setEditModalListing] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    type: 'partner',
    targetLevel: '',
    genderPreference: 'any',
    contactInfo: '',
    status: 'pending',
    adminNote: '',
  });

  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchListings();
  }, [secret, statusFilter, typeFilter, page]);

  async function fetchListings() {
    setLoading(true);
    try {
      const data = await getAdminListings(secret, statusFilter, typeFilter, search, page, 15);
      setListings(data.listings || []);
      setTotalPages(data.totalPages || 1);
      if (data.counts) {
        setCounts(data.counts);
      }
      window.dispatchEvent(new Event('admin:refresh-counts'));
    } catch (err: any) {
      console.error('Failed to fetch listings:', err);
      showMessage('error', 'E\'lonlarni yuklashda xatolik yuz berdi');
    } finally {
      setLoading(false);
    }
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    fetchListings();
  }

  function showMessage(type: 'success' | 'error', text: string) {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  }

  async function handleApprove(id: string) {
    setActionLoading(id);
    try {
      await updateAdminListingStatus(secret, id, 'approved');
      showMessage('success', 'E\'lon tasdiqlandi va chop etildi!');
      fetchListings();
    } catch (err: any) {
      showMessage('error', 'Tasdiqlashda xatolik yuz berdi');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleConfirmReject() {
    if (!rejectModalListing) return;
    setActionLoading(rejectModalListing.id);
    try {
      await updateAdminListingStatus(secret, rejectModalListing.id, 'rejected', rejectReason);
      showMessage('success', 'E\'lon rad etildi.');
      setRejectModalListing(null);
      setRejectReason('');
      fetchListings();
    } catch (err: any) {
      showMessage('error', 'Rad etishda xatolik');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleToggleActive(id: string) {
    setActionLoading(id);
    try {
      await toggleAdminListingActive(secret, id);
      fetchListings();
    } catch (err: any) {
      showMessage('error', 'Holatni o\'zgartirishda xatolik');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Haqiqatdan ham ushbu e\'lonni o\'chirmoqchimisiz?')) return;
    setActionLoading(id);
    try {
      await deleteAdminListing(secret, id);
      showMessage('success', 'E\'lon o\'chirib tashlandi');
      fetchListings();
    } catch (err: any) {
      showMessage('error', 'O\'chirishda xatolik');
    } finally {
      setActionLoading(null);
    }
  }

  function openEditModal(listing: any) {
    setEditModalListing(listing);
    setEditForm({
      title: listing.title || '',
      description: listing.description || '',
      type: listing.type || 'partner',
      targetLevel: listing.targetLevel || '',
      genderPreference: listing.genderPreference || 'any',
      contactInfo: listing.contactInfo || '',
      status: listing.status || 'pending',
      adminNote: listing.adminNote || '',
    });
  }

  async function handleConfirmEdit() {
    if (!editModalListing) return;
    setActionLoading(editModalListing.id);
    try {
      await updateAdminListing(secret, editModalListing.id, editForm);
      showMessage('success', 'E\'lon muvaffaqiyatli tahrirlandi');
      setEditModalListing(null);
      fetchListings();
    } catch (err: any) {
      showMessage('error', 'Tahrirlashda xatolik');
    } finally {
      setActionLoading(null);
    }
  }

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'partner':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent/15 text-accent border border-accent/30">
            👥 Partner kerak
          </span>
        );
      case 'teacher':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/15 text-purple-400 border border-purple-500/30">
            🎓 Ustoz kerak
          </span>
        );
      case 'student':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            📚 Shogird kerak
          </span>
        );
      default:
        return <span className="text-xs text-muted-foreground">{type}</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-400 border border-amber-500/40 animate-pulse">
            <Clock className="w-3 h-3" /> Moderatsiya Kutilmoqda
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3" /> Tasdiqlangan
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
            <XCircle className="w-3 h-3" /> Rad etilgan
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Alert Banner */}
      {message && (
        <div
          className={`p-4 rounded-xl border flex items-center gap-3 font-medium text-sm transition-all animate-in fade-in slide-in-from-top-2 ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
          }`}
        >
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/50 pb-5">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Megaphone className="h-6 w-6 text-primary" />
            E'lonlar Moderatsiyasi
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Foydalanuvchilar tomonidan Partner, Ustoz yoki Shogird izlash uchun berilgan e'lonlarni tekshirish va boshqarish
          </p>
        </div>

        <button
          onClick={fetchListings}
          className="self-start sm:self-auto px-3.5 py-1.5 rounded-xl border border-border/80 bg-card hover:bg-accent text-xs font-semibold text-foreground transition-all"
        >
          Yangilash
        </button>
      </div>

      {/* Stats Summary Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div
          onClick={() => { setStatusFilter('pending'); setPage(1); }}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${
            statusFilter === 'pending'
              ? 'bg-amber-500/10 border-amber-500/40 ring-1 ring-amber-500/30 shadow-lg shadow-amber-500/5'
              : 'bg-card border-border/60 hover:border-amber-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Tasdiq Kutilayotgan
            </span>
            <Clock className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400 mt-2">{counts.pending}</div>
        </div>

        <div
          onClick={() => { setStatusFilter('approved'); setPage(1); }}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${
            statusFilter === 'approved'
              ? 'bg-emerald-500/10 border-emerald-500/40 ring-1 ring-emerald-500/30 shadow-lg shadow-emerald-500/5'
              : 'bg-card border-border/60 hover:border-emerald-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Faol Tasdiqlangan
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-black text-emerald-400 mt-2">{counts.approved}</div>
        </div>

        <div
          onClick={() => { setStatusFilter('rejected'); setPage(1); }}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${
            statusFilter === 'rejected'
              ? 'bg-rose-500/10 border-rose-500/40 ring-1 ring-rose-500/30 shadow-lg shadow-rose-500/5'
              : 'bg-card border-border/60 hover:border-rose-500/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Rad Etilgan
            </span>
            <XCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-black text-rose-400 mt-2">{counts.rejected}</div>
        </div>

        <div
          onClick={() => { setStatusFilter('all'); setPage(1); }}
          className={`p-4 rounded-2xl border cursor-pointer transition-all ${
            statusFilter === 'all'
              ? 'bg-primary/10 border-primary/40 ring-1 ring-primary/30 shadow-lg shadow-primary/5'
              : 'bg-card border-border/60 hover:border-primary/30'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Jami E'lonlar
            </span>
            <Sparkles className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-black text-foreground mt-2">{counts.total}</div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-card border border-border/60 p-3 rounded-2xl">
        {/* Status Tabs */}
        <div className="flex items-center gap-1 bg-background/80 p-1 rounded-xl border border-border/50 overflow-x-auto">
          {[
            { key: 'pending', label: `Tasdiqlash Kutilmoqda (${counts.pending})` },
            { key: 'approved', label: `Faol (${counts.approved})` },
            { key: 'rejected', label: `Rad etilgan (${counts.rejected})` },
            { key: 'all', label: `Barchasi (${counts.total})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => {
                setStatusFilter(tab.key);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                statusFilter === tab.key
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Type Filter & Search Form */}
        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-1.5 text-xs font-medium bg-background border border-border rounded-xl text-foreground focus:outline-none focus:border-primary"
          >
            <option value="all">Barcha Turlar</option>
            <option value="partner">Partner kerak</option>
            <option value="teacher">Ustoz kerak</option>
            <option value="student">Shogird kerak</option>
          </select>

          <form onSubmit={handleSearchSubmit} className="relative flex-1 sm:w-64">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Qidirish (Sarlavha, ism...)"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
            />
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
          </form>
        </div>
      </div>

      {/* Main Listings Grid / Cards */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-xs text-muted-foreground font-medium">E'lonlar yuklanmoqda...</span>
        </div>
      ) : listings.length === 0 ? (
        <div className="bg-card border border-border/60 rounded-2xl p-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
            <Megaphone className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-foreground">Hech qanday e'lon topilmadi</h3>
          <p className="text-xs text-muted-foreground max-w-sm">
            Tanlangan filtr va qidiruv parametrlariga mos ravishda e'lon mavjud emas.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {listings.map((item) => (
            <div
              key={item.id}
              className={`bg-card border rounded-2xl p-4 sm:p-5 transition-all shadow-sm ${
                item.status === 'pending'
                  ? 'border-amber-500/40 bg-amber-500/[0.02]'
                  : item.status === 'approved'
                  ? 'border-border/80 hover:border-primary/40'
                  : 'border-rose-500/20 bg-rose-500/[0.02]'
              }`}
            >
              {/* Card Header: User Info & Badges */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/40 pb-3">
                <div className="flex items-center gap-3">
                  {/* User Avatar */}
                  <div className="relative">
                    {item.user?.avatarUrl ? (
                      <img
                        src={item.user.avatarUrl}
                        alt=""
                        className="w-10 h-10 rounded-xl object-cover border border-border"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary font-bold text-sm">
                        {item.user?.displayName?.charAt(0) || 'U'}
                      </div>
                    )}
                  </div>

                  {/* User name & metadata */}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {item.user?.displayName || 'Noma\'lum Foydalanuvchi'}
                      </span>
                      {item.user?.username && (
                        <span className="text-xs text-muted-foreground">@{item.user.username}</span>
                      )}
                      {item.user?.isPremium && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 text-[10px] font-black uppercase border border-amber-500/30">
                          PRO
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                      <span>Daraja: Lvl {item.user?.level || 1}</span>
                      <span>•</span>
                      <span>Sana: {new Date(item.createdAt).toLocaleString('uz-UZ')}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Eye className="w-3 h-3 text-muted-foreground" /> {item.viewsCount || 0} marta ko'rildi
                      </span>
                    </div>
                  </div>
                </div>

                {/* Listing Badges */}
                <div className="flex items-center gap-2 flex-wrap">
                  {getTypeBadge(item.type)}
                  {getStatusBadge(item.status)}
                </div>
              </div>

              {/* Card Body: Title, Description, Contact */}
              <div className="py-3 space-y-2">
                <h4 className="text-base font-bold text-foreground tracking-tight">{item.title}</h4>
                <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                  {item.description}
                </p>

                {/* Metadata Pills (Target level, Gender preference, Contact) */}
                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {item.targetLevel && (
                    <span className="px-2.5 py-1 rounded-lg bg-accent/80 border border-border text-[11px] font-semibold text-foreground">
                      🎯 Mo'ljallangan Daraja: <strong className="text-primary">{item.targetLevel}</strong>
                    </span>
                  )}
                  {item.genderPreference && (
                    <span className="px-2.5 py-1 rounded-lg bg-accent/80 border border-border text-[11px] font-semibold text-foreground">
                      👤 Jins: {item.genderPreference === 'male' ? 'Erkak' : item.genderPreference === 'female' ? 'Ayol' : 'Farqi yo\'q'}
                    </span>
                  )}
                  {item.contactInfo && (
                    <a
                      href={
                        item.contactInfo.startsWith('http')
                          ? item.contactInfo
                          : `https://t.me/${encodeURIComponent(item.contactInfo.replace(/^@/, ''))}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg bg-accent/15 border border-accent/30 text-accent hover:bg-accent/25 text-[11px] font-bold flex items-center gap-1 transition-colors"
                    >
                      <MessageSquare className="w-3 h-3" />
                      <span>{item.contactInfo}</span>
                      <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                    </a>
                  )}
                </div>

                {/* Admin Note if Rejected */}
                {item.adminNote && (
                  <div className="mt-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Rad etilish sababi:</span> {item.adminNote}
                    </div>
                  </div>
                )}
              </div>

              {/* Card Footer: Moderation Action Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border/40 pt-3">
                {/* Active Toggle Switch */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-medium">Faollik:</span>
                  <button
                    onClick={() => handleToggleActive(item.id)}
                    disabled={actionLoading === item.id}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      item.isActive
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-accent text-muted-foreground border border-border'
                    }`}
                  >
                    {item.isActive ? (
                      <>
                        <ToggleRight className="w-4 h-4 text-emerald-400" /> FAOL
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-4 h-4 text-muted-foreground" /> NOFAOL
                      </>
                    )}
                  </button>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-2 flex-wrap">
                  {item.status !== 'approved' && (
                    <button
                      onClick={() => handleApprove(item.id)}
                      disabled={actionLoading === item.id}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-sm shadow-emerald-600/20"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Tasdiqlash</span>
                    </button>
                  )}

                  {item.status !== 'rejected' && (
                    <button
                      onClick={() => {
                        setRejectModalListing(item);
                        setRejectReason('');
                      }}
                      disabled={actionLoading === item.id}
                      className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 font-bold text-xs flex items-center gap-1.5 transition-all"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Rad Etish</span>
                    </button>
                  )}

                  <button
                    onClick={() => openEditModal(item)}
                    disabled={actionLoading === item.id}
                    className="px-3 py-1.5 rounded-xl bg-card hover:bg-accent border border-border text-foreground font-semibold text-xs flex items-center gap-1.5 transition-all"
                  >
                    <Edit className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Tahrirlash</span>
                  </button>

                  <button
                    onClick={() => handleDelete(item.id)}
                    disabled={actionLoading === item.id}
                    className="p-1.5 rounded-xl text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    title="O'chirish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-border/50">
          <button
            disabled={page <= 1}
            onClick={() => setPage(p => p - 1)}
            className="px-3.5 py-1.5 rounded-xl border border-border bg-card text-xs font-semibold disabled:opacity-40"
          >
            Oldingisi
          </button>
          <span className="text-xs text-muted-foreground font-medium">
            Sahifa {page} / {totalPages}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
            className="px-3.5 py-1.5 rounded-xl border border-border bg-card text-xs font-semibold disabled:opacity-40"
          >
            Keyingisi
          </button>
        </div>
      )}

      {/* Rejection Modal */}
      {rejectModalListing && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in-0">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-500" />
                E'lonni Rad Etish
              </h3>
              <button
                onClick={() => setRejectModalListing(null)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-muted-foreground">
              Siz "<strong>{rejectModalListing.title}</strong>" sarlavhali e'lonni rad etmoqdasiz. Foydalanuvchiga rad etish sababini ko'rsatishingiz mumkin.
            </p>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1">
                Rad etish sababi — INGLIZ TILIDA yozing (foydalanuvchi ilovada shu matnni ko'radi):
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="For example: Please add your Telegram username so people can contact you."
                className="w-full h-24 p-3 text-xs bg-background border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectModalListing(null)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-accent"
              >
                Bekor qilish
              </button>
              <button
                onClick={handleConfirmReject}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors"
              >
                Tasdiqlash va Rad Etish
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editModalListing && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in-0">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-lg w-full space-y-4 my-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Edit className="w-5 h-5 text-primary" />
                E'lonni Tahrirlash (Admin)
              </h3>
              <button
                onClick={() => setEditModalListing(null)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-foreground mb-1">E'lon Turi:</label>
                <select
                  value={editForm.type}
                  onChange={(e) => setEditForm({ ...editForm, type: e.target.value })}
                  className="w-full p-2.5 bg-background border border-border rounded-xl text-foreground"
                >
                  <option value="partner">👥 Partner kerak</option>
                  <option value="teacher">🎓 Ustoz kerak</option>
                  <option value="student">📚 Shogird kerak</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-foreground mb-1">Sarlavha:</label>
                <input
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full p-2.5 bg-background border border-border rounded-xl text-foreground"
                />
              </div>

              <div>
                <label className="block font-semibold text-foreground mb-1">Batafsil matn:</label>
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full h-28 p-2.5 bg-background border border-border rounded-xl text-foreground"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-foreground mb-1">Mo'ljallangan daraja:</label>
                  <input
                    type="text"
                    value={editForm.targetLevel}
                    onChange={(e) => setEditForm({ ...editForm, targetLevel: e.target.value })}
                    placeholder="IELTS 6.5+, CEFR B2..."
                    className="w-full p-2.5 bg-background border border-border rounded-xl text-foreground"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-foreground mb-1">Jins afzalligi:</label>
                  <select
                    value={editForm.genderPreference}
                    onChange={(e) => setEditForm({ ...editForm, genderPreference: e.target.value })}
                    className="w-full p-2.5 bg-background border border-border rounded-xl text-foreground"
                  >
                    <option value="any">Farqi yo'q</option>
                    <option value="male">Erkak</option>
                    <option value="female">Ayol</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-foreground mb-1">Bog'lanish (Telegram):</label>
                <input
                  type="text"
                  value={editForm.contactInfo}
                  onChange={(e) => setEditForm({ ...editForm, contactInfo: e.target.value })}
                  className="w-full p-2.5 bg-background border border-border rounded-xl text-foreground"
                />
              </div>

              <div>
                <label className="block font-semibold text-foreground mb-1">Status:</label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className="w-full p-2.5 bg-background border border-border rounded-xl text-foreground"
                >
                  <option value="pending">🟡 Moderatsiya kutilmoqda (Pending)</option>
                  <option value="approved">🟢 Tasdiqlangan (Approved)</option>
                  <option value="rejected">🔴 Rad etilgan (Rejected)</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-foreground mb-1">Admin Izohi — ingliz tilida (foydalanuvchi ko'radi):</label>
                <input
                  type="text"
                  value={editForm.adminNote}
                  onChange={(e) => setEditForm({ ...editForm, adminNote: e.target.value })}
                  placeholder="Moderator note, in English…"
                  className="w-full p-2.5 bg-background border border-border rounded-xl text-foreground"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
              <button
                onClick={() => setEditModalListing(null)}
                className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-accent"
              >
                Bekor qilish
              </button>
              <button
                onClick={handleConfirmEdit}
                className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-colors"
              >
                Saqlash
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
