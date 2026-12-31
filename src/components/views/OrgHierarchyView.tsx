'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useCRM } from '@/context/crm-context';
import { formatCurrency } from '@/lib/utils';
import { Employee, SalesTeam } from '@/types/crm';
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Crown,
  GitFork,
  Mail,
  Maximize2,
  Minimize2,
  Phone,
  Search,
  ShieldCheck,
  Users,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';

function roleStyle(role: string) {
  switch (role) {
    case 'SUPER_ADMIN':
      return {
        ring: 'border-rose-400 dark:border-rose-500/70',
        bg: 'bg-gradient-to-br from-rose-950 via-indigo-950 to-slate-900 text-white',
        badge: 'bg-rose-500/25 text-rose-100 border-rose-400/40'
      };
    case 'ADMIN':
      return {
        ring: 'border-fuchsia-300 dark:border-fuchsia-800',
        bg: 'bg-white dark:bg-slate-900',
        badge: 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800'
      };
    case 'BRANCH_MANAGER':
      return {
        ring: 'border-indigo-400 dark:border-indigo-600',
        bg: 'bg-gradient-to-br from-indigo-900 to-slate-900 text-white',
        badge: 'bg-indigo-400/25 text-indigo-100 border-indigo-300/40'
      };
    case 'TL':
      return {
        ring: 'border-amber-300 dark:border-amber-700',
        bg: 'bg-white dark:bg-slate-900',
        badge: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
      };
    case 'BDM':
      return {
        ring: 'border-blue-200 dark:border-blue-900',
        bg: 'bg-white dark:bg-slate-900',
        badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
      };
    case 'HR':
      return {
        ring: 'border-emerald-200 dark:border-emerald-900',
        bg: 'bg-white dark:bg-slate-900',
        badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
      };
    case 'TECH':
      return {
        ring: 'border-sky-200 dark:border-sky-900',
        bg: 'bg-white dark:bg-slate-900',
        badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800'
      };
    default:
      return {
        ring: 'border-slate-200 dark:border-slate-800',
        bg: 'bg-white dark:bg-slate-900',
        badge: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800'
      };
  }
}

export default function OrgHierarchyView() {
  const { employees, teams, currentUser } = useCRM();

  const [branchFilter, setBranchFilter] = useState<'ALL' | 'ND802' | 'ND804' | 'CORP'>('ALL');
  const [search, setSearch] = useState('');
  const [expandedTeams, setExpandedTeams] = useState<Set<string>>(() => {
    return new Set(teams.map((t) => t.id));
  });
  const [userCollapsed, setUserCollapsed] = useState(false);

  // Keep newly loaded teams from Supabase expanded automatically (unless user manually collapsed all)
  useEffect(() => {
    if (userCollapsed || teams.length === 0) return;
    setExpandedTeams((prev) => {
      const next = new Set(prev);
      let changed = false;
      for (const t of teams) {
        if (!next.has(t.id)) {
          next.add(t.id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [teams, userCollapsed]);
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [zoom, setZoom] = useState(100);

  const ceo = useMemo(
    () => employees.find((e) => e.role === 'SUPER_ADMIN') || employees[0],
    [employees]
  );

  const bm802 = useMemo(
    () => employees.find((e) => e.role === 'BRANCH_MANAGER' && e.branch === 'ND802'),
    [employees]
  );

  const bm804 = useMemo(
    () => employees.find((e) => e.role === 'BRANCH_MANAGER' && e.branch === 'ND804'),
    [employees]
  );

  // Corporate direct staff (Admin, HR, Tech) + direct teams (Aman Parmar, Sanchya Diwedi)
  const corpStaff = useMemo(
    () =>
      employees.filter(
        (e) =>
          e.id !== ceo?.id &&
          e.role !== 'BRANCH_MANAGER' &&
          (e.role === 'ADMIN' || e.role === 'HR' || e.role === 'TECH')
      ),
    [employees, ceo]
  );

  const corpTeams = useMemo(
    () => teams.filter((t) => t.branchName === 'ND802 & ND804'),
    [teams]
  );
  const teams802 = useMemo(
    () =>
      teams
        .filter((t) => t.branchName === 'ND802')
        .sort((a, b) => (b.members.length > 0 ? 1 : 0) - (a.members.length > 0 ? 1 : 0) || a.name.localeCompare(b.name)),
    [teams]
  );
  const teams804 = useMemo(
    () =>
      teams
        .filter((t) => t.branchName === 'ND804')
        .sort((a, b) => (b.members.length > 0 ? 1 : 0) - (a.members.length > 0 ? 1 : 0) || a.name.localeCompare(b.name)),
    [teams]
  );

  const getTeamTotals = (teamList: SalesTeam[]) => {
    const target = teamList.reduce((s, t) => s + (Number(t.targetRevenue) || 0), 0);
    const achieved = teamList.reduce((s, t) => {
      const mSum = (t.members || []).reduce((ms, m) => ms + (Number(m.achievedRevenue) || 0), 0);
      return s + Math.max(mSum, Number(t.achievedRevenue) || 0);
    }, 0);
    const pct = target > 0 ? Math.round((achieved / target) * 100) : 0;
    return { target, achieved, pct };
  };

  const totals802 = useMemo(() => getTeamTotals(teams802), [teams802]);
  const totals804 = useMemo(() => getTeamTotals(teams804), [teams804]);
  const totalsCorp = useMemo(() => getTeamTotals(corpTeams), [corpTeams]);
  const totalsAll = useMemo(() => getTeamTotals(teams), [teams]);

  const query = search.trim().toLowerCase();
  const matchesQuery = (emp?: { name?: string; role?: string; employeeCode?: string; email?: string }) => {
    if (!query || !emp) return false;
    return (
      (emp.name || '').toLowerCase().includes(query) ||
      (emp.role || '').toLowerCase().includes(query) ||
      (emp.employeeCode || '').toLowerCase().includes(query) ||
      (emp.email || '').toLowerCase().includes(query)
    );
  };

  const toggleTeam = (teamId: string) => {
    setExpandedTeams((prev) => {
      const next = new Set(prev);
      if (next.has(teamId)) next.delete(teamId);
      else next.add(teamId);
      return next;
    });
  };

  const expandAll = () => {
    setUserCollapsed(false);
    setExpandedTeams(new Set(teams.map((t) => t.id)));
  };
  const collapseAll = () => {
    setUserCollapsed(true);
    setExpandedTeams(new Set());
  };

  const findEmpById = (id: string) => employees.find((e) => e.id === id);

  const selectedEmpStats = useMemo(() => {
    if (!selectedEmp) return null;
    const ownTeam = teams.find((t) => t.teamLeadId === selectedEmp.id);
    if (ownTeam) {
      const mSum = (ownTeam.members || []).reduce((s, m) => s + (Number(m.achievedRevenue) || 0), 0);
      const achieved = Math.max(mSum, Number(ownTeam.achievedRevenue) || 0);
      const target = Number(ownTeam.targetRevenue) || 0;
      return {
        label: `${ownTeam.name} (Team Total)`,
        target,
        achieved,
        pct: target > 0 ? Math.round((achieved / target) * 100) : 0
      };
    }
    if (selectedEmp.role === 'BRANCH_MANAGER') {
      const bTeams = teams.filter((t) => t.branchName === selectedEmp.branch);
      const tot = getTeamTotals(bTeams);
      return {
        label: `Branch ${selectedEmp.branch} (${bTeams.length} Teams)`,
        ...tot
      };
    }
    for (const t of teams) {
      const mem = (t.members || []).find((m) => m.id === selectedEmp.id);
      if (mem) {
        const target = Number(mem.targetRevenue) || 0;
        const achieved = Number(mem.achievedRevenue) || 0;
        return {
          label: t.name,
          target,
          achieved,
          pct: target > 0 ? Math.round((achieved / target) * 100) : 0
        };
      }
    }
    return null;
  }, [selectedEmp, teams]);

  const renderPersonCard = (emp: Employee, subtitle?: string, compact = false) => {
    const st = roleStyle(emp.role);
    const isYou = emp.id === currentUser.id || emp.email.toLowerCase() === currentUser.email.toLowerCase();
    const isHit = matchesQuery(emp);

    return (
      <button
        type="button"
        onClick={() => setSelectedEmp(emp)}
        className={`relative text-left rounded-xl border-2 transition cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 ${st.ring} ${st.bg} ${
          compact ? 'px-2.5 py-2 w-full' : 'px-3.5 py-2.5 min-w-[200px]'
        } ${isHit ? 'ring-4 ring-amber-400/70 border-amber-400!' : ''} ${
          isYou ? 'ring-2 ring-emerald-400/80' : ''
        }`}
      >
        {isYou && (
          <span className="absolute -top-2 -right-2 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[8px] font-black uppercase text-white shadow">
            YOU
          </span>
        )}
        <div className="flex items-center gap-2.5">
          <img
            src={emp.avatar}
            alt={emp.name}
            className={`${compact ? 'h-7 w-7' : 'h-9 w-9'} rounded-full object-cover shrink-0 ring-2 ring-white/40`}
          />
          <div className="min-w-0 flex-1">
            <p className={`${compact ? 'text-[11px]' : 'text-xs'} font-bold truncate leading-tight`}>
              {emp.name}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-1">
              <span className={`inline-block rounded border px-1.5 py-0.2 text-[8px] font-bold uppercase ${st.badge}`}>
                {emp.role.replace('_', ' ')}
              </span>
              <span className={`text-[9px] font-mono ${emp.role === 'SUPER_ADMIN' || emp.role === 'BRANCH_MANAGER' ? 'text-white/70' : 'text-slate-400'}`}>
                {emp.employeeCode}
              </span>
            </div>
            {subtitle && (
              <p className={`mt-0.5 text-[10px] truncate ${emp.role === 'SUPER_ADMIN' || emp.role === 'BRANCH_MANAGER' ? 'text-white/75' : 'text-slate-500 dark:text-slate-400'}`}>
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </button>
    );
  };

  const renderTeamPod = (team: SalesTeam) => {
    const tl = findEmpById(team.teamLeadId);
    const mSum = (team.members || []).reduce((s, m) => s + (Number(m.achievedRevenue) || 0), 0);
    const achieved = Math.max(mSum, Number(team.achievedRevenue) || 0);
    const target = Number(team.targetRevenue) || 0;
    const pct = target > 0 ? Math.round((achieved / target) * 100) : 0;

    const anyMemberHit = query && (team.members || []).some((m) => matchesQuery({ name: m.name, role: m.role, email: m.email }));
    const isExpanded = expandedTeams.has(team.id) || Boolean(anyMemberHit);

    const tlIsYou = tl && (tl.id === currentUser.id || tl.email.toLowerCase() === currentUser.email.toLowerCase());
    const tlHit = tl && matchesQuery(tl);

    return (
      <div key={team.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-900/50">
        {/* TL Header Node */}
        <div
          className={`relative rounded-xl border-2 border-amber-300 bg-white p-2.5 shadow-xs dark:border-amber-700/80 dark:bg-slate-900 ${
            tlHit ? 'ring-4 ring-amber-400/70' : ''
          } ${tlIsYou ? 'ring-2 ring-emerald-400/80' : ''}`}
        >
          {tlIsYou && (
            <span className="absolute -top-2 -right-2 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[8px] font-black uppercase text-white shadow">
              YOU
            </span>
          )}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => tl && setSelectedEmp(tl)}
              className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
            >
              {tl && (
                <img
                  src={tl.avatar}
                  alt={tl.name}
                  className="h-8 w-8 rounded-full object-cover shrink-0 ring-2 ring-amber-200 dark:ring-amber-800"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-black text-slate-900 dark:text-white truncate">
                  {team.teamLeadName}
                </p>
                <div className="flex flex-wrap items-center gap-1 mt-0.5">
                  <span className="rounded border border-amber-200 bg-amber-100 px-1.5 py-0.2 text-[8px] font-bold text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                    TL
                  </span>
                  <span className="text-[9px] font-mono text-slate-400">
                    {team.members.length} rep{team.members.length === 1 ? '' : 's'}
                  </span>
                  {tl && tl.reportingManager !== team.branchManagerName && (
                    <span className="text-[9px] text-amber-600 dark:text-amber-400 truncate">
                      ↳ via {tl.reportingManager.split(' ')[0]}
                    </span>
                  )}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => toggleTeam(team.id)}
              title={isExpanded ? 'Collapse team' : 'Expand team'}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>
          </div>

          {/* Mini Target Bar */}
          {target > 0 && (
            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-mono">
                <span className="text-slate-500">
                  {formatCurrency(achieved)} / {formatCurrency(target)}
                </span>
                <span
                  className={`font-black ${
                    pct >= 100
                      ? 'text-emerald-600'
                      : pct >= 70
                      ? 'text-indigo-600'
                      : 'text-amber-600'
                  }`}
                >
                  {pct}%
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full ${
                    pct >= 100
                      ? 'bg-emerald-500'
                      : pct >= 70
                      ? 'bg-indigo-500'
                      : 'bg-amber-500'
                  }`}
                  style={{ width: `${Math.min(100, pct)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Vertical Connector + Members Tree */}
        {isExpanded && (
          <div className="mt-2 ml-4 border-l-2 border-dashed border-indigo-300 pl-3 space-y-1.5 dark:border-indigo-800">
            {team.members.length === 0 ? (
              <p className="py-1.5 text-[10px] italic text-slate-400">
                No direct reps assigned yet
              </p>
            ) : (
              team.members.map((m) => {
                const emp = findEmpById(m.id);
                const mTarget = Number(m.targetRevenue) || 0;
                const mAch = Number(m.achievedRevenue) || 0;
                const mPct = mTarget > 0 ? Math.round((mAch / mTarget) * 100) : 0;
                const isYou = emp && (emp.id === currentUser.id || emp.email.toLowerCase() === currentUser.email.toLowerCase());
                const isHit = matchesQuery({ name: m.name, role: m.role, employeeCode: emp?.employeeCode, email: m.email });

                return (
                  <div key={m.id} className="relative">
                    {/* Horizontal branch tick */}
                    <span className="absolute -left-3 top-1/2 h-0.5 w-3 -translate-y-1/2 bg-indigo-300 dark:bg-indigo-800" />
                    <button
                      type="button"
                      onClick={() => emp && setSelectedEmp(emp)}
                      className={`relative w-full text-left flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 bg-white hover:border-indigo-400 transition cursor-pointer dark:bg-slate-900 dark:hover:border-indigo-700 ${
                        m.role === 'BDM'
                          ? 'border-blue-200 dark:border-blue-900/70'
                          : 'border-slate-200 dark:border-slate-800'
                      } ${isHit ? 'ring-2 ring-amber-400 border-amber-400!' : ''} ${
                        isYou ? 'ring-2 ring-emerald-400' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {emp && (
                          <img
                            src={emp.avatar}
                            alt={m.name}
                            className="h-6 w-6 rounded-full object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-slate-900 dark:text-white truncate">
                            {m.name} {isYou ? '(You)' : ''}
                          </p>
                          <p className="text-[9px] text-slate-400 flex items-center gap-1">
                            <span
                              className={`font-bold ${
                                m.role === 'BDM' ? 'text-blue-600 dark:text-blue-400' : 'text-teal-600 dark:text-teal-400'
                              }`}
                            >
                              {m.role}
                            </span>
                            {emp?.employeeCode && <span>• {emp.employeeCode}</span>}
                          </p>
                        </div>
                      </div>
                      {mTarget > 0 && (
                        <span
                          className={`shrink-0 font-mono text-[10px] font-black px-1.5 py-0.5 rounded ${
                            mPct >= 100
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : mPct >= 60
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                              : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {mPct}%
                        </span>
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 p-6 text-white shadow-md">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/30 border border-indigo-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-100">
            <GitFork className="h-3 w-3" />
            Graphical Organization Chart
          </span>
          <h1 className="mt-2 text-2xl font-black tracking-tight">
            Satya CRM Organization Hierarchy
          </h1>
          <p className="mt-1 text-xs text-indigo-200">
            {employees.length} Active Staff • {teams.length} Teams • Org Target:{' '}
            <strong className="font-mono text-white">{formatCurrency(totalsAll.target)}</strong> • Achieved:{' '}
            <strong className="font-mono text-emerald-300">
              {formatCurrency(totalsAll.achieved)} ({totalsAll.pct}%)
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            onClick={expandAll}
            className="inline-flex items-center gap-1 rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" /> Expand All
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="inline-flex items-center gap-1 rounded-xl bg-white/10 border border-white/20 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 cursor-pointer"
          >
            <Minimize2 className="h-3.5 w-3.5" /> Collapse
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find anyone in org chart (name, SSS code, role, email)..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'ALL', label: 'Full Org' },
            { id: 'ND802', label: 'ND802 (Pushkar)' },
            { id: 'ND804', label: 'ND804 (Parth)' },
            { id: 'CORP', label: 'Corporate & Direct' }
          ].map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBranchFilter(b.id as any)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                branchFilter === b.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
            >
              {b.label}
            </button>
          ))}

          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(70, z - 10))}
              className="p-0.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300 w-9 text-center">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(120, z + 10))}
              className="p-0.5 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Role Legend */}
      <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
        {[
          { label: 'SUPER ADMIN (CEO)', cls: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' },
          { label: 'BRANCH MGR (ND802 / ND804)', cls: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300' },
          { label: 'ADMIN', cls: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950/60 dark:text-fuchsia-300' },
          { label: 'TL (TEAM LEAD)', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' },
          { label: 'BDM', cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' },
          { label: 'BDE', cls: 'bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300' },
          { label: 'HR', cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' },
          { label: 'TECH', cls: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' },
        ].map((item) => (
          <span key={item.label} className={`rounded-full px-2.5 py-0.5 ${item.cls}`}>
            {item.label}
          </span>
        ))}
        <span className="ml-auto text-slate-400 font-medium">
          Click any card for details
        </span>
      </div>

      {/* ================= GRAPHICAL ORG TREE ================= */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 dark:border-slate-800 dark:bg-slate-950/60">
        <div
          className="flex flex-col items-center origin-top transition-transform duration-200"
          style={{ transform: `scale(${zoom / 100})`, width: zoom > 100 ? `${zoom}%` : '100%' }}
        >
          {/* LEVEL 0: CEO / SUPER ADMIN */}
          {ceo && (
            <div className="flex flex-col items-center">
              <div className="mb-1.5 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[9px] font-black uppercase text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                <Crown className="h-3 w-3" /> Founder (Piyush Sir) → CEO
              </div>
              {renderPersonCard(ceo, 'Head of ND802 & ND804')}
              {/* Vertical trunk line down from CEO */}
              <div className="h-8 w-0.5 bg-indigo-400 dark:bg-indigo-600" />
            </div>
          )}

          {/* Horizontal connector bar */}
          <div className="hidden lg:block h-0.5 w-3/4 bg-indigo-400 dark:bg-indigo-600" />

          {/* LEVEL 1: CORPORATE & DIRECT REPORTS */}
          {(branchFilter === 'ALL' || branchFilter === 'CORP') && (
            <div className="mt-4 w-full max-w-5xl rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-900/40">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  <ShieldCheck className="h-4 w-4 text-indigo-500" />
                  Executive, Corporate &amp; Direct to Aakash Sir (ND802 &amp; ND804)
                </span>
                <span className="text-[11px] font-mono text-slate-500">
                  Direct Teams: {formatCurrency(totalsCorp.achieved)} / {formatCurrency(totalsCorp.target)} ({totalsCorp.pct}%)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {corpStaff.map((emp) => (
                  <div key={emp.id}>{renderPersonCard(emp, emp.designation, true)}</div>
                ))}
              </div>

              {corpTeams.length > 0 && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {corpTeams.map((team) => renderTeamPod(team))}
                </div>
              )}
            </div>
          )}

          {/* Vertical connector down into Branches */}
          {branchFilter !== 'CORP' && (
            <div className="h-8 w-0.5 bg-indigo-400 dark:bg-indigo-600" />
          )}

          {/* LEVEL 2: BRANCH WINGS (ND802 & ND804) */}
          {branchFilter !== 'CORP' && (
            <div
              className={`grid w-full gap-6 ${
                branchFilter === 'ALL' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1 max-w-4xl'
              }`}
            >
              {/* BRANCH ND802 (Pushkar Sharma) */}
              {(branchFilter === 'ALL' || branchFilter === 'ND802') && (
                <div className="flex flex-col items-center rounded-2xl border-2 border-indigo-200 bg-indigo-50/30 p-4 dark:border-indigo-900/70 dark:bg-indigo-950/15">
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                    <Building2 className="h-3 w-3" /> Branch ND802
                  </div>

                  {bm802 &&
                    renderPersonCard(
                      bm802,
                      `${teams802.length} Teams • ${formatCurrency(totals802.achieved)} / ${formatCurrency(totals802.target)} (${totals802.pct}%)`
                    )}

                  <div className="h-6 w-0.5 bg-indigo-400 dark:bg-indigo-600" />

                  <div className="grid w-full grid-cols-1 md:grid-cols-2 gap-3">
                    {teams802.map((team) => renderTeamPod(team))}
                  </div>
                </div>
              )}

              {/* BRANCH ND804 (Parth Deep) */}
              {(branchFilter === 'ALL' || branchFilter === 'ND804') && (
                <div className="flex flex-col items-center rounded-2xl border-2 border-violet-200 bg-violet-50/30 p-4 dark:border-violet-900/70 dark:bg-violet-950/15">
                  <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-violet-600 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                    <Building2 className="h-3 w-3" /> Branch ND804
                  </div>

                  {bm804 &&
                    renderPersonCard(
                      bm804,
                      `${teams804.length} Teams • ${formatCurrency(totals804.achieved)} / ${formatCurrency(totals804.target)} (${totals804.pct}%)`
                    )}

                  <div className="h-6 w-0.5 bg-violet-400 dark:bg-violet-600" />

                  <div className="grid w-full grid-cols-1 md:grid-cols-2 gap-3">
                    {teams804.map((team) => renderTeamPod(team))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Employee Detail Inspector Modal */}
      {selectedEmp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedEmp(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={selectedEmp.avatar}
                  alt={selectedEmp.name}
                  className="h-14 w-14 rounded-2xl object-cover ring-2 ring-indigo-200 dark:ring-indigo-800"
                />
                <div>
                  <h3 className="text-lg font-black text-slate-900 dark:text-white">
                    {selectedEmp.name}
                  </h3>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {selectedEmp.designation}
                  </p>
                  <p className="text-[10px] font-mono text-slate-400">
                    {selectedEmp.employeeCode} • {selectedEmp.branch}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEmp(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5"><Users className="h-3.5 w-3.5" /> Reporting To</span>
                <strong className="text-slate-900 dark:text-white">{selectedEmp.reportingManager}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> Department</span>
                <strong className="text-slate-900 dark:text-white">{selectedEmp.department}</strong>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 flex items-center gap-1.5 shrink-0"><Mail className="h-3.5 w-3.5" /> Email</span>
                <strong className="font-mono text-[11px] text-slate-900 dark:text-white truncate">{selectedEmp.email}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Phone</span>
                <strong className="font-mono text-slate-900 dark:text-white">{selectedEmp.phone}</strong>
              </div>
            </div>

            {selectedEmpStats && selectedEmpStats.target > 0 && (
              <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
                <p className="text-[10px] font-bold uppercase text-indigo-700 dark:text-indigo-300">
                  {selectedEmpStats.label}
                </p>
                <div className="mt-2 flex items-center justify-between text-xs font-mono">
                  <span>
                    <strong className="text-emerald-600">{formatCurrency(selectedEmpStats.achieved)}</strong> /{' '}
                    {formatCurrency(selectedEmpStats.target)}
                  </span>
                  <span className="font-black text-indigo-600">{selectedEmpStats.pct}%</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${
                      selectedEmpStats.pct >= 100
                        ? 'bg-emerald-500'
                        : selectedEmpStats.pct >= 70
                        ? 'bg-indigo-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${Math.min(100, selectedEmpStats.pct)}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
