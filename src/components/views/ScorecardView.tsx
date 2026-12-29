'use client';

import React, { useMemo, useState } from 'react';
import { useCRM } from '@/context/crm-context';
import { formatCurrency } from '@/lib/utils';
import { Employee } from '@/types/crm';
import { Download, Search, Target, TrendingUp, Percent, ShieldCheck } from 'lucide-react';

interface ScorecardRow {
  employee: Employee;
  teamName: string;
  targetAmount: number;
  achievedAmount: number;
  percentAchieved: number;
}

export default function ScorecardView() {
  const { currentUser, employees, teams, bookings } = useCRM();

  const role = currentUser.role;
  const userBranch = currentUser.branch || '';

  // Strict role-based scope:
  // - SUPER_ADMIN / ADMIN / RM / HR -> All (ND802 & ND804)
  // - BRANCH_MANAGER -> Parth Sir = ND804, Pushkar Sir = ND802
  // - TL -> Their own team only
  // - BDM / BDE / TECH -> Strictly their own team / scorecard only
  const isOrgWide =
    role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'RM' || role === 'HR';
  const isBranchManager = role === 'BRANCH_MANAGER';
  const isTL = role === 'TL';
  const isIndividual = !isOrgWide && !isBranchManager && !isTL;

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<'ALL' | 'ND802' | 'ND804'>('ALL');

  const myTLTeam = useMemo(() => {
    if (!isTL) return null;
    return (
      teams.find(
        (t) =>
          t.teamLeadId === currentUser.id ||
          t.teamLeadName.toLowerCase() === currentUser.name.toLowerCase()
      ) || null
    );
  }, [isTL, teams, currentUser.id, currentUser.name]);

  const scopedEmployees = useMemo(() => {
    if (isOrgWide) return employees;

    if (isBranchManager) {
      const bmBranch =
        userBranch === 'ND804'
          ? 'ND804'
          : userBranch === 'ND802'
          ? 'ND802'
          : userBranch;
      return employees.filter(
        (e) =>
          e.id === currentUser.id ||
          (bmBranch && e.branch === bmBranch) ||
          e.reportingManager?.toLowerCase() === currentUser.name.toLowerCase()
      );
    }

    if (isTL) {
      const memberIds = new Set((myTLTeam?.members || []).map((m) => m.id));
      const memberNames = new Set(
        (myTLTeam?.members || []).map((m) => m.name.toLowerCase())
      );
      return employees.filter(
        (e) =>
          e.id === currentUser.id ||
          e.email.toLowerCase() === currentUser.email.toLowerCase() ||
          memberIds.has(e.id) ||
          memberNames.has(e.name.toLowerCase()) ||
          e.reportingManager?.toLowerCase() === currentUser.name.toLowerCase() ||
          (myTLTeam && e.teamName === `Team ${myTLTeam.teamLeadName}`)
      );
    }

    const self = employees.find(
      (e) =>
        e.id === currentUser.id ||
        e.email.toLowerCase() === currentUser.email.toLowerCase()
    );
    if (self) return [self];

    return [
      {
        id: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        phone: currentUser.phone || '',
        department: currentUser.department,
        designation: currentUser.designation,
        role: currentUser.role,
        reportingManager: currentUser.reportingManager || '-',
        joiningDate: currentUser.createdDate || '-',
        status: currentUser.status,
        avatar: currentUser.avatar,
        employeeCode: currentUser.id,
        branch: currentUser.branch || 'ND802 & ND804',
        teamName: '-'
      } as Employee
    ];
  }, [isOrgWide, isBranchManager, isTL, employees, currentUser, userBranch, myTLTeam]);

  // Compute ONLY Team Target Amount, Achieved Amount, and Achieved %
  const scorecards = useMemo<ScorecardRow[]>(() => {
    const getTeamAchieved = (teamId: string) => {
      const team = teams.find((t) => t.id === teamId);
      if (!team) return 0;

      const memberIds = new Set((team.members || []).map((m) => m.id));
      const memberNames = new Set(
        (team.members || []).map((m) => m.name.toLowerCase())
      );

      const memberSum = (team.members || []).reduce(
        (sum, m) => sum + (Number(m.achievedRevenue) || 0),
        0
      );

      const liveBookingPaid = bookings
        .filter(
          (b) =>
            (b.assignedSalespersonId && memberIds.has(b.assignedSalespersonId)) ||
            (b.createdById && memberIds.has(b.createdById)) ||
            b.assignedSalespersonId === team.teamLeadId ||
            b.createdById === team.teamLeadId ||
            (!b.assignedSalespersonId &&
              b.assignedSalesperson &&
              (memberNames.has(b.assignedSalesperson.toLowerCase()) ||
                b.assignedSalesperson.toLowerCase() === team.teamLeadName.toLowerCase()))
        )
        .reduce((sum, b) => sum + (Number(b.paidAmount) || 0), 0);

      return Math.max(memberSum, Number(team.achievedRevenue) || 0, liveBookingPaid);
    };

    return scopedEmployees.map((emp) => {
      const empNameLower = emp.name.toLowerCase();

      // Match team for TL or member
      const ownTeam =
        teams.find(
          (t) =>
            t.teamLeadId === emp.id ||
            t.teamLeadName.toLowerCase() === empNameLower
        ) ||
        teams.find((t) =>
          (t.members || []).some(
            (m) => m.id === emp.id || m.name.toLowerCase() === empNameLower
          )
        ) ||
        teams.find((t) => emp.teamName === `Team ${t.teamLeadName}`);

      let targetAmount = ownTeam?.targetRevenue || 0;
      let achievedAmount = ownTeam ? getTeamAchieved(ownTeam.id) : 0;
      let teamName = ownTeam?.name || emp.teamName || '-';

      // Branch Manager roll-up (ND802 / ND804)
      if (emp.role === 'BRANCH_MANAGER' && (emp.branch === 'ND802' || emp.branch === 'ND804')) {
        const branchTeams = teams.filter((t) => t.branchName === emp.branch);
        targetAmount = branchTeams.reduce((s, t) => s + (Number(t.targetRevenue) || 0), 0);
        achievedAmount = branchTeams.reduce((s, t) => s + getTeamAchieved(t.id), 0);
        teamName = `Branch ${emp.branch} (${branchTeams.length} Teams)`;
      }

      const percentAchieved =
        targetAmount > 0 ? Math.round((achievedAmount / targetAmount) * 100) : 0;

      return {
        employee: emp,
        teamName,
        targetAmount,
        achievedAmount,
        percentAchieved
      };
    });
  }, [scopedEmployees, teams, bookings]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scorecards
      .filter((sc) => {
        if (isOrgWide && branchFilter !== 'ALL' && sc.employee.branch !== branchFilter) {
          return false;
        }
        if (!q) return true;
        return (
          sc.employee.name.toLowerCase().includes(q) ||
          sc.employee.employeeCode.toLowerCase().includes(q) ||
          sc.teamName.toLowerCase().includes(q) ||
          sc.employee.role.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.percentAchieved - a.percentAchieved || b.achievedAmount - a.achievedAmount);
  }, [scorecards, search, isOrgWide, branchFilter]);

  // Unique team totals (no double-counting when multiple employees share a team)
  const summaryStats = useMemo(() => {
    const relevantTeams = teams.filter((t) => {
      if (isOrgWide) {
        return branchFilter === 'ALL' || t.branchName === branchFilter;
      }
      if (isBranchManager) {
        return t.branchName === userBranch;
      }
      if (isTL) {
        return myTLTeam ? t.id === myTLTeam.id : false;
      }
      return false;
    });

    const totalTarget = relevantTeams.reduce(
      (s, t) => s + (Number(t.targetRevenue) || 0),
      0
    );

    const seenTeamIds = new Set<string>();
    const totalAchieved = filteredCards.reduce((s, r) => {
      const team = teams.find((t) => t.name === r.teamName);
      if (!team || seenTeamIds.has(team.id)) return s;
      seenTeamIds.add(team.id);
      return s + r.achievedAmount;
    }, 0);

    const overallPct =
      totalTarget > 0 ? Math.round((totalAchieved / totalTarget) * 100) : 0;

    return { totalTarget, totalAchieved, overallPct };
  }, [teams, isOrgWide, isBranchManager, isTL, branchFilter, userBranch, myTLTeam, filteredCards]);

  const handleExportCSV = () => {
    const headers = ['Code', 'Name', 'Role', 'Branch', 'Team', 'Team Target (INR)', 'Achieved (INR)', 'Achieved %'];
    const rows = [
      headers.join(','),
      ...filteredCards.map((r) =>
        [
          r.employee.employeeCode,
          `"${r.employee.name}"`,
          r.employee.role,
          `"${r.employee.branch || ''}"`,
          `"${r.teamName}"`,
          r.targetAmount,
          r.achievedAmount,
          `${r.percentAchieved}%`
        ].join(',')
      )
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `satya-team-target-scorecards-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Individual (BDE / BDM / TECH) — Strictly Team Target Amount & % Achieved
  if (isIndividual && scorecards[0]) {
    const mine = scorecards[0];
    return (
      <div className="space-y-6 max-w-3xl">
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-900 to-slate-900 p-6 text-white shadow-md">
          <p className="text-xs font-semibold text-indigo-200">
            {mine.employee.name} • {mine.employee.role} • {mine.employee.branch}
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight">{mine.teamName}</h1>
          <p className="mt-1 text-xs text-indigo-200">Team Target Progress</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase">Team Target</span>
              <Target className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="mt-2 text-2xl font-black font-mono text-slate-900 dark:text-white">
              {formatCurrency(mine.targetAmount)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase">Achieved Amount</span>
              <TrendingUp className="h-4 w-4 text-emerald-500" />
            </div>
            <p className="mt-2 text-2xl font-black font-mono text-emerald-600">
              {formatCurrency(mine.achievedAmount)}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase">Achieved %</span>
              <Percent className="h-4 w-4 text-indigo-500" />
            </div>
            <p className="mt-2 text-2xl font-black font-mono text-indigo-600">
              {mine.percentAchieved}%
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-xs font-bold mb-2">
            <span className="text-slate-600 dark:text-slate-300">Progress</span>
            <span className="font-mono text-indigo-600">{mine.percentAchieved}%</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                mine.percentAchieved >= 90
                  ? 'bg-emerald-500'
                  : mine.percentAchieved >= 60
                  ? 'bg-indigo-500'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min(100, mine.percentAchieved)}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <ShieldCheck className="h-4 w-4 text-indigo-500 shrink-0" />
          <span>Sirf aapki apni team ka target amount aur achieved % yahan dikh raha hai.</span>
        </div>
      </div>
    );
  }

  // Managers (TL / Parth ND804 / Pushkar ND802 / Super Admin / Admin / HR / RM)
  const scopeTitle = isOrgWide
    ? 'Team Target Scorecards (ND802 & ND804)'
    : isBranchManager
    ? `Branch ${userBranch} Target Scorecards`
    : `Team Target Scorecard — ${currentUser.name}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-900 to-slate-900 p-6 text-white shadow-md">
        <div>
          <h1 className="text-2xl font-black tracking-tight">{scopeTitle}</h1>
          <p className="mt-1 text-xs text-indigo-200">
            Har employee ki team ka target amount, achieved amount, aur achieved percentage.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 self-start sm:self-center rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-900 hover:bg-indigo-50 shadow-sm cursor-pointer transition"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* 3 Simple Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase">Total Target Amount</span>
            <Target className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-black font-mono text-slate-900 dark:text-white">
            {formatCurrency(summaryStats.totalTarget)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase">Total Achieved Amount</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-black font-mono text-emerald-600">
            {formatCurrency(summaryStats.totalAchieved)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase">Overall Achieved %</span>
            <Percent className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-black font-mono text-indigo-600">
            {summaryStats.overallPct}%
          </p>
        </div>
      </div>

      {/* Search & Branch Filter */}
      <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee name, code, or team..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        {isOrgWide && (
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Branches (ND802 &amp; ND804)</option>
            <option value="ND802">Branch ND802 (Pushkar Sir)</option>
            <option value="ND804">Branch ND804 (Parth Sir)</option>
          </select>
        )}
      </div>

      {/* Minimal Scorecard Table: Team Target Amount & % Only */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/40">
                <th className="py-3.5 px-4">Employee</th>
                <th className="py-3.5 px-3">Team</th>
                <th className="py-3.5 px-3">Branch</th>
                <th className="py-3.5 px-3 text-right">Target Amount</th>
                <th className="py-3.5 px-3 text-right">Achieved Amount</th>
                <th className="py-3.5 px-4 text-right w-48">Achieved %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredCards.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No records found.
                  </td>
                </tr>
              ) : (
                filteredCards.map((sc) => (
                  <tr
                    key={sc.employee.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition"
                  >
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {sc.employee.name}
                      </p>
                      <p className="text-[10px] font-mono text-slate-400">
                        {sc.employee.employeeCode} • {sc.employee.role}
                      </p>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-700 dark:text-slate-300">
                      {sc.teamName}
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-slate-500">
                      {sc.employee.branch}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 dark:text-white">
                      {formatCurrency(sc.targetAmount)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600">
                      {formatCurrency(sc.achievedAmount)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-2">
                        <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              sc.percentAchieved >= 90
                                ? 'bg-emerald-500'
                                : sc.percentAchieved >= 60
                                ? 'bg-indigo-500'
                                : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(100, sc.percentAchieved)}%` }}
                          />
                        </div>
                        <span className="font-mono font-black text-indigo-600 w-10 text-right">
                          {sc.percentAchieved}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
