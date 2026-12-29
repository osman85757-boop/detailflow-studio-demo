import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Car, Mail, MessageCircle, Phone, Plus, UserPlus } from 'lucide-react'
import { PlateBadge } from '@/components/shared/PlateBadge'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { WhatsAppPreviewModal } from '@/components/shared/WhatsAppPreviewModal'
import { formatDateTR } from '@/core/time/timeUtils'
import { useDemoStore } from '@/data/mock/DemoStoreContext'

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { state, createCustomer, updateCustomerNotes } = useDemoStore()

  const customer = state.customers.find((c) => c.id === id) ?? state.customers[0]
  const [notesDraft, setNotesDraft] = useState(customer?.internalNotes ?? '')
  const [notesSaved, setNotesSaved] = useState(false)
  const [waOpen, setWaOpen] = useState(false)

  // Quick Add Customer
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [newEmail, setNewEmail] = useState('')

  if (!customer) {
    return <p className="text-sm text-slate-400">Müşteri bulunamadı.</p>
  }

  const vehicles = state.vehicles.filter((v) => v.currentCustomerId === customer.id)
  const workOrders = state.workOrders.filter((w) => w.customerId === customer.id)

  const handleCreateCustomer = () => {
    if (!newName.trim() || !newPhone.trim()) return
    const created = createCustomer({
      fullName: newName,
      phone: newPhone,
      email: newEmail,
    })
    setShowAdd(false)
    setNewName('')
    setNewPhone('')
    setNewEmail('')
    navigate(`/app/customers/${created.id}`)
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Müşteri Kartı</h1>
          <p className="text-xs text-slate-400">
            İletişim bilgileri, müşteriye ait araçlar ve tüm işlem geçmişi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950"
        >
          <UserPlus className="h-4 w-4" /> Yeni Müşteri Oluştur
        </button>
      </div>

      {showAdd && (
        <div className="rounded-2xl border border-amber-500/40 bg-[#171A21] p-4 space-y-3">
          <h2 className="text-sm font-bold text-amber-300">Yeni Müşteri Ekle</h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ad Soyad *"
              className="min-h-11 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
            />
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="Telefon *"
              className="min-h-11 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="E-posta (Opsiyonel)"
              className="min-h-11 rounded-xl border border-[#2A303C] bg-[#0F1115] px-3 text-sm text-white"
            />
          </div>
          <button
            type="button"
            onClick={handleCreateCustomer}
            className="touch-target w-full rounded-xl bg-amber-500 text-sm font-bold text-slate-950"
          >
            Müşteriyi Kaydet
          </button>
        </div>
      )}

      {/* Customer Switcher Strip */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {state.customers.map((c) => (
          <Link
            key={c.id}
            to={`/app/customers/${c.id}`}
            onClick={() => {
              setNotesDraft(c.internalNotes)
              setNotesSaved(false)
            }}
            className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              c.id === customer.id
                ? 'border-amber-400 bg-amber-500/15 text-amber-200'
                : 'border-[#2A303C] bg-[#171A21] text-slate-300'
            }`}
          >
            {c.fullName}
          </Link>
        ))}
      </div>

      {/* Main Profile Card */}
      <section className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white">{customer.fullName}</h2>
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-amber-400" /> {customer.phone}
              </span>
              {customer.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-amber-400" /> {customer.email}
                </span>
              )}
              <span className="text-slate-500">Kayıt: {formatDateTR(customer.createdAt)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setWaOpen(true)}
            className="touch-target inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950"
          >
            <MessageCircle className="h-4 w-4" /> WhatsApp Mesajı Hazırla
          </button>
        </div>

        {/* Internal Notes */}
        <div className="space-y-2 border-t border-[#2A303C] pt-3">
          <label className="block text-xs font-semibold text-slate-300">
            Müşteri İç Notları (Müşteriye Görünmez)
          </label>
          <textarea
            rows={3}
            value={notesDraft}
            onChange={(e) => {
              setNotesDraft(e.target.value)
              setNotesSaved(false)
            }}
            className="w-full rounded-xl border border-[#2A303C] bg-[#0F1115] p-3 text-sm text-white"
          />
          <button
            type="button"
            onClick={() => {
              updateCustomerNotes(customer.id, notesDraft)
              setNotesSaved(true)
            }}
            className="min-h-10 rounded-xl border border-[#2A303C] bg-[#1F242E] px-4 text-xs font-semibold text-white hover:border-amber-500"
          >
            {notesSaved ? '✓ Kaydedildi' : 'Notu Kaydet'}
          </button>
        </div>
      </section>

      {/* Customer Vehicles */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold text-white">
            <Car className="h-4 w-4 text-amber-400" /> Müşterinin Araçları ({vehicles.length})
          </h3>
          <Link to="/app/intake" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
            <Plus className="h-3.5 w-3.5" /> Yeni Kabul
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {vehicles.map((v) => (
            <Link
              key={v.id}
              to={`/app/vehicles/${v.id}`}
              className="rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 hover:border-amber-500/50 space-y-2"
            >
              <PlateBadge plate={v.plateDisplay} />
              <p className="text-sm font-bold text-white">
                {v.brand} {v.model}
              </p>
              <p className="text-xs text-slate-400">
                {v.modelYear ?? '—'} • {v.color ?? '—'}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Work Orders History */}
      <section className="space-y-2.5">
        <h3 className="text-sm font-bold text-white">İşlem Geçmişi ({workOrders.length})</h3>
        {workOrders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2A303C] bg-[#171A21] p-5 text-xs text-slate-400">
            Henüz tamamlanmış veya aktif iş emri yok.
          </div>
        ) : (
          <div className="space-y-2">
            {workOrders.map((wo) => {
              const v = state.vehicles.find((x) => x.id === wo.vehicleId)
              return (
                <Link
                  key={wo.id}
                  to={`/app/work-orders/${wo.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#2A303C] bg-[#171A21] p-4 hover:border-amber-500/50"
                >
                  <div>
                    <p className="text-xs font-mono text-amber-300">
                      {wo.workOrderNumber} • {v?.plateDisplay}
                    </p>
                    <p className="text-sm font-bold text-white">
                      {wo.serviceNamesSnapshot.join(' + ')}
                    </p>
                  </div>
                  <StatusBadge status={wo.status} compact />
                </Link>
              )
            })}
          </div>
        )}
      </section>

      <WhatsAppPreviewModal
        open={waOpen}
        customerName={customer.fullName}
        phone={customer.phone}
        message={`Merhaba ${customer.fullName}, ${state.organization.name} olarak size nasıl yardımcı olabiliriz?`}
        onClose={() => setWaOpen(false)}
      />
    </div>
  )
}
