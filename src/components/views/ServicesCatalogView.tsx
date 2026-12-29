'use client';

import React, { useMemo, useState } from 'react';
import { useCRM } from '@/context/crm-context';
import { formatCurrency } from '@/lib/utils';
import {
  SATYA_SERVICE_CATALOG,
  CATALOG_SECTORS,
  CatalogSector
} from '@/lib/service-catalog';
import {
  Search,
  Award,
  Coins,
  Code2,
  Landmark,
  ShieldCheck,
  FileText,
  Download,
  Plus,
  Copy,
  Check
} from 'lucide-react';

const SECTOR_ICON: Record<CatalogSector, any> = {
  Funding: Award,
  Loan: Coins,
  Digital: Code2,
  CA: Landmark,
  Certificate: ShieldCheck,
  Report: FileText
};

const SECTOR_BADGE: Record<CatalogSector, string> = {
  Funding: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Loan: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  Digital: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
  CA: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Certificate: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800',
  Report: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
};

export default function ServicesCatalogView() {
  const { setIsBookingModalOpen } = useCRM();

  const [activeSector, setActiveSector] = useState<'ALL' | CatalogSector>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ARCHIVED'>('ALL');
  const [search, setSearch] = useState('');
  const [showWithGst, setShowWithGst] = useState(false);
  const [sortBy, setSortBy] = useState<'sector' | 'price-asc' | 'price-desc' | 'name'>('sector');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeCount = useMemo(
    () => SATYA_SERVICE_CATALOG.filter((s) => !s.archived).length,
    []
  );
  const archivedCount = SATYA_SERVICE_CATALOG.length - activeCount;

  const sectorCounts = useMemo(() => {
    const base = SATYA_SERVICE_CATALOG.filter((s) =>
      statusFilter === 'ACTIVE' ? !s.archived : statusFilter === 'ARCHIVED' ? s.archived : true
    );
    const map: Record<string, number> = { ALL: base.length };
    CATALOG_SECTORS.forEach((sec) => {
      map[sec.id] = base.filter((s) => s.sector === sec.id).length;
    });
    return map;
  }, [statusFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = SATYA_SERVICE_CATALOG.filter((s) => {
      if (statusFilter === 'ACTIVE' && s.archived) return false;
      if (statusFilter === 'ARCHIVED' && !s.archived) return false;
      if (activeSector !== 'ALL' && s.sector !== activeSector) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') list.sort((a, b) => a.minPrice - b.minPrice);
    else if (sortBy === 'price-desc') list.sort((a, b) => b.minPrice - a.minPrice);
    else if (sortBy === 'name') list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [activeSector, statusFilter, search, sortBy]);

  const handleCopyQuote = (name: string, price: number, gstRate: number, id: string) => {
    const gstAmt = gstRate > 0 ? Math.round((price * gstRate) / 100) : 0;
    const text =
      gstAmt > 0
        ? `${name} — Min Price: ${formatCurrency(price)} + ${gstRate}% GST (${formatCurrency(gstAmt)}) = ${formatCurrency(price + gstAmt)}`
        : `${name} — Min Price: ${formatCurrency(price)}`;
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1400);
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'Service Name', 'Sector', 'Min Price (INR)', 'GST Rate', 'Total With GST (INR)', 'Description'];
    const rows = [
      headers.join(','),
      ...filtered.map((s) => {
        const total = s.gstRate > 0 ? s.minPrice + Math.round((s.minPrice * s.gstRate) / 100) : s.minPrice;
        return [
          s.id,
          `"${s.name.replace(/"/g, '""')}"`,
          s.sector,
          s.minPrice,
          s.taxLabel,
          total,
          `"${s.description.replace(/"/g, '""')}"`
        ].join(',');
      })
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `satya-services-catalog-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-900 to-slate-900 p-6 text-white shadow-md">
        <div>
          <span className="rounded-full bg-indigo-500/30 border border-indigo-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-100">
            Master Rate Card
          </span>
          <h1 className="mt-2 text-2xl font-black tracking-tight">
            Services &amp; Sectors Catalog ({SATYA_SERVICE_CATALOG.length})
          </h1>
          <p className="mt-1 text-xs text-indigo-200">
            Complete master rate card — {activeCount} active + {archivedCount} archived services across 6 sectors.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/20 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer transition"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setIsBookingModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-900 hover:bg-indigo-50 shadow-sm cursor-pointer transition"
          >
            <Plus className="h-4 w-4" />
            <span>New Booking</span>
          </button>
        </div>
      </div>

      {/* Sector Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {CATALOG_SECTORS.map((sec) => {
          const Icon = SECTOR_ICON[sec.id];
          const active = activeSector === sec.id;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSector(active ? 'ALL' : sec.id)}
              className={`flex flex-col text-left rounded-2xl border p-3.5 transition cursor-pointer ${
                active
                  ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/20 dark:bg-indigo-950/40 dark:border-indigo-500'
                  : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <Icon className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span className="font-mono text-sm font-black text-slate-900 dark:text-white">
                  {sectorCounts[sec.id]}
                </span>
              </div>
              <p className="mt-2 text-xs font-bold text-slate-900 dark:text-white truncate">{sec.id}</p>
              <p className="text-[10px] text-slate-400 truncate">{sec.label}</p>
            </button>
          );
        })}
      </div>

      {/* Search & Controls */}
      <div className="flex flex-col md:flex-row gap-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search any service, scheme, ISO, website, report..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All ({SATYA_SERVICE_CATALOG.length})</option>
            <option value="ACTIVE">Active ({activeCount})</option>
            <option value="ARCHIVED">Archived ({archivedCount})</option>
          </select>

          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={showWithGst}
              onChange={(e) => setShowWithGst(e.target.checked)}
              className="h-3.5 w-3.5 rounded text-indigo-600"
            />
            <span>Show Incl. 18% GST</span>
          </label>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="sector">Sort: By Sector</option>
            <option value="price-asc">Sort: Price Low → High</option>
            <option value="price-desc">Sort: Price High → Low</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>

          <span className="text-[11px] font-semibold text-slate-400 px-1">
            {filtered.length} services
          </span>
        </div>
      </div>

      {/* Services Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/40">
                <th className="py-3 px-4">Service Name</th>
                <th className="py-3 px-3">Sector</th>
                <th className="py-3 px-3">Description</th>
                <th className="py-3 px-3 text-right">
                  {showWithGst ? 'Price (Incl. GST)' : 'Min Price'}
                </th>
                <th className="py-3 px-3 text-center">Tax</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No services matched your search.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const displayPrice =
                    showWithGst && s.gstRate > 0
                      ? s.minPrice + Math.round((s.minPrice * s.gstRate) / 100)
                      : s.minPrice;
                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{s.name}</span>
                          {s.archived && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              Archived
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${SECTOR_BADGE[s.sector]}`}
                        >
                          {s.sector}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500 dark:text-slate-400 max-w-md">
                        {s.description}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                        {s.minPrice > 0 ? formatCurrency(displayPrice) : 'Custom'}
                      </td>
                      <td className="py-3 px-3 text-center text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                        {s.taxLabel}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleCopyQuote(s.name, s.minPrice, s.gstRate, s.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer transition"
                        >
                          {copiedId === s.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" />
                              <span className="text-emerald-600">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy Quote</span>
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
