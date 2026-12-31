'use client'

import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, BadgeCheck, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

const money = (value) => `Rs ${Number(value || 0).toLocaleString('en-PK', { maximumFractionDigits: 2 })}`
const date = (value) => value ? new Date(value).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

export default function FinancePaymentIssues() {
  const [rows, setRows] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [reason, setReason] = useState({}); const [saving, setSaving] = useState(''); const [notice, setNotice] = useState('')
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { const response = await fetch('/api/finance/payment-issues', { cache: 'no-store' }); const result = await response.json(); if (!response.ok || !result.success) throw new Error(result.message || 'Could not load payment issues.'); setRows(result.data) } catch (e) { setError(e.message) } finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])
  const update = async (transaction, status) => {
    setSaving(transaction); setNotice(''); setError('')
    try { const response = await fetch('/api/finance/payment-issues', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transaction, status, reason: reason[transaction] || '' }) }); const result = await response.json(); if (!response.ok || !result.success) throw new Error(result.message || 'Could not update payment status.'); setNotice(result.message); await load() } catch (e) { setError(e.message) } finally { setSaving('') }
  }
  return <div className="space-y-5">
    <section className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-5"><div className="flex gap-3"><AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" /><div><h2 className="font-semibold">Delivered COD payments awaiting reconciliation</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">Marking a COD order delivered records it as paid automatically. If the rider did not collect the money, mark that transaction as failed here. The order stays delivered, the unpaid balance is restored, and the change is kept in transaction history. Courier remittance still updates cash separately.</p></div></div></section>
    {error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{error}</p>}{notice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-400">{notice}</p>}
    <section className="rounded-2xl border bg-card p-5"><div className="mb-4 flex items-center justify-between"><div><h2 className="font-semibold">Payment reconciliation queue</h2><p className="mt-1 text-xs text-muted-foreground">Pending courier remittance or payment verification</p></div><Button variant="outline" size="icon" aria-label="Refresh payment issues" onClick={load}><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></Button></div>{loading ? <div className="h-32 animate-pulse rounded-xl bg-muted/50" /> : rows.length ? <div className="space-y-3">{rows.map((item) => <article key={item._id} className="grid gap-3 rounded-xl border p-4 lg:grid-cols-[1fr_1fr_1fr_1.2fr_auto]"><div><p className="text-xs text-muted-foreground">Order</p><p className="mt-1 font-semibold">{item.orderId}</p><p className="text-xs text-muted-foreground">{item.order?.firstName} {item.order?.lastName} · {item.order?.phone}</p></div><div><p className="text-xs text-muted-foreground">Delivery marked</p><p className="mt-1 text-sm">{date(item.date)}</p><p className="text-xs text-muted-foreground">{item.order?.status}</p></div><div><p className="text-xs text-muted-foreground">COD payment</p><p className="mt-1 font-semibold">{money(item.amount)}</p><p className="text-xs text-muted-foreground">{item.status} · courier {item.settlementStatus}</p></div><label className="space-y-1 text-xs text-muted-foreground">Issue note<input className="finance-field" value={reason[item._id] || ''} onChange={(e) => setReason({ ...reason, [item._id]: e.target.value })} placeholder="Why was it not received?" /></label><div className="flex flex-wrap items-center gap-2"><Button disabled={saving === item._id} onClick={() => update(item._id, 'Paid')}>Mark received</Button><Button disabled={saving === item._id} variant="destructive" onClick={() => update(item._id, 'Payment Failed')}>Mark unpaid</Button><Button disabled={saving === item._id} variant="outline" onClick={() => update(item._id, 'Pending Verification')}><BadgeCheck size={15} className="mr-1" />Needs verification</Button></div></article>)}</div> : <div className="flex min-h-36 items-center justify-center text-sm text-muted-foreground">No delivered COD payments need reconciliation.</div>}</section>
  </div>
}
