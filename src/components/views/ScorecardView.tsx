'use client';

import React, { useMemo, useState } from 'react';
import { useCRM } from '@/context/crm-context';
import { formatCurrency } from '@/lib/utils';
import { Employee } from '@/types/crm';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  PhoneCall,
  Search,
  ShieldCheck,
  Target,
  TrendingUp,
  Trophy,
  Users,
  X,
  Building2,
  Crown,
  UserCheck
} from 'lucide-react';

interface ScorecardRow {
  employee: Employee;
  teamName: string;
  targetRevenue: number;
  achievedRevenue: number;
  pendingRevenue: number;
  revenuePct: number;
  leadsCount: number;
  bookingsCount: number;
  conversionPct: number;
  attendancePresent: number;
  attendanceTotal: number;
  attendancePct: number;
  followupsCompleted: number;
  followupsTotal: number;
  followupPct: number;
  revenueScore: number;   // max 50
  conversionScore: number; // max 20
  attendanceScore: number; // max 15
  followupScore: number;   // max 15
  totalScore: number;      // max 100
  grade: 'A+' | 'A' | 'B' | 'C' | 'D';
}

function getGrade(score: number): ScorecardRow['grade'] {
  if (score >= 90) return 'A+';
  if (score >= 75) return 'A';
  if (score >= 60) return 'B';
  if (score >= 40) return 'C';
  return 'D';
}

function gradeBadgeClass(grade: ScorecardRow['grade']) {
  switch (grade) {
    case 'A+':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
    case 'A':
      return 'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800';
    case 'B':
      return 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800';
    case 'C':
      return 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
    default:
      return 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
  }
}

export default function ScorecardView() {
  const {
    currentUser,
    employees,
    teams,
    customers,
    bookings,
    followups,
    attendance
  } = useCRM();

  const role = currentUser.role;
  const userBranch = currentUser.branch || '';

  // Determine strict role-based visibility scope
  const isOrgWide =
    role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'RM' || role === 'HR';
  const isBranchManager = role === 'BRANCH_MANAGER';
  const isTL = role === 'TL';
  const isIndividual = !isOrgWide && !isBranchManager && !isTL;

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState<'ALL' | 'ND802' | 'ND804'>('ALL');
  const [teamFilter, setTeamFilter] = useState<string>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'score' | 'revenue' | 'target-pct' | 'name'>('score');
  const [selectedCard, setSelectedCard] = useState<ScorecardRow | null>(null);

  // Locate TL's own team if currentUser is TL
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

  // Scoped employees list according to permissions:
  // - SUPER_ADMIN / ADMIN / RM / HR -> Everyone across ND802 & ND804
  // - BRANCH_MANAGER -> Strictly own branch (Parth = ND804, Pushkar = ND802)
  // - TL -> Strictly their own team (+ themselves)
  // - BDM / BDE / TECH -> Strictly themselves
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
      const memberNames = new Set((myTLTeam?.members || []).map((m) => m.name.toLowerCase()));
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

    // Individual self-only view (BDE, BDM, TECH)
    const self = employees.find(
      (e) =>
        e.id === currentUser.id ||
        e.email.toLowerCase() === currentUser.email.toLowerCase()
    );
    if (self) return [self];

    // Fallback profile if user exists in users table but not employees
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

  // Compute live scorecards strictly from real CRM collections
  const scorecards = useMemo<ScorecardRow[]>(() => {
    return scopedEmployees.map((emp) => {
      const empNameLower = emp.name.toLowerCase();

      // Match team membership / TL role
      const ownTLTeam = teams.find(
        (t) =>
          t.teamLeadId === emp.id ||
          t.teamLeadName.toLowerCase() === empNameLower
      );
      const memberTeam = teams.find((t) =>
        (t.members || []).some(
          (m) => m.id === emp.id || m.name.toLowerCase() === empNameLower
        )
      );
      const memberEntry = memberTeam?.members?.find(
        (m) => m.id === emp.id || m.name.toLowerCase() === empNameLower
      );

      // Exact matching (prevents collisions for duplicate names like Rajat Singh)
      const empLeads = customers.filter(
        (c) =>
          c.assignedSalespersonId === emp.id ||
          (c.assignedSalespersonName &&
            c.assignedSalespersonName.toLowerCase() === empNameLower &&
            !c.assignedSalespersonId)
      );
      const empBookings = bookings.filter(
        (b) =>
          b.assignedSalespersonId === emp.id ||
          b.createdById === emp.id ||
          (!b.assignedSalespersonId &&
            b.assignedSalesperson?.toLowerCase() === empNameLower)
      );

      // Target & achieved revenue
      let targetRevenue = memberEntry?.targetRevenue || 0;
      let memberAchieved = memberEntry?.achievedRevenue || 0;

      // For a TL, roll up their entire team's target & achieved revenue
      if (emp.role === 'TL' && ownTLTeam) {
        const memSum = (ownTLTeam.members || []).reduce(
          (s, m) => s + (Number(m.achievedRevenue) || 0),
          0
        );
        targetRevenue = ownTLTeam.targetRevenue || targetRevenue;
        memberAchieved = memSum > 0 ? memSum : ownTLTeam.achievedRevenue || 0;
      }

      // For a Branch Manager, roll up their branch's teams
      if (emp.role === 'BRANCH_MANAGER' && (emp.branch === 'ND802' || emp.branch === 'ND804')) {
        const branchTeams = teams.filter((t) => t.branchName === emp.branch);
        targetRevenue = branchTeams.reduce((s, t) => s + (Number(t.targetRevenue) || 0), 0);
        memberAchieved = branchTeams.reduce((s, t) => {
          const mSum = (t.members || []).reduce((ms, m) => ms + (Number(m.achievedRevenue) || 0), 0);
          return s + (mSum > 0 ? mSum : t.achievedRevenue || 0);
        }, 0);
      }

      const liveBookingPaid = empBookings.reduce((s, b) => s + (Number(b.paidAmount) || 0), 0);
      const pendingRevenue = empBookings.reduce((s, b) => s + (Number(b.pendingAmount) || 0), 0);
      const achievedRevenue = Math.max(memberAchieved, liveBookingPaid);
      const revenuePct =
        targetRevenue > 0 ? Math.min(100, Math.round((achievedRevenue / targetRevenue) * 100)) : 0;

      // Conversion
      const leadsCount = empLeads.length;
      const bookingsCount = empBookings.length;
      const conversionPct =
        leadsCount > 0 ? Math.min(100, Math.round((bookingsCount / leadsCount) * 100)) : 0;

      // Attendance
      const empAttendance = attendance.filter(
        (a) =>
          a.employeeId === emp.id ||
          (!a.employeeId && a.employeeName.toLowerCase() === empNameLower)
      );
      const attendanceTotal = empAttendance.length;
      const attendancePresent = empAttendance.filter(
        (a) => a.status === 'Present' || a.status === 'WFH' || a.status === 'Late'
      ).length;
      const attendancePct =
        attendanceTotal > 0 ? Math.round((attendancePresent / attendanceTotal) * 100) : 0;

      // Follow-ups
      const empFollowups = followups.filter(
        (f) => f.assignedEmployee?.toLowerCase() === empNameLower
      );
      const followupsTotal = empFollowups.length;
      const followupsCompleted = empFollowups.filter((f) => f.status === 'Completed').length;
      const followupPct =
        followupsTotal > 0 ? Math.round((followupsCompleted / followupsTotal) * 100) : 0;

      // Weighted Score (100 pts)
      const revenueScore = Math.round((revenuePct / 100) * 50);
      const conversionScore = Math.round((conversionPct / 100) * 20);
      const attendanceScore = Math.round((attendancePct / 100) * 15);
      const followupScore = Math.round((followupPct / 100) * 15);
      const totalScore = Math.min(
        100,
        revenueScore + conversionScore + attendanceScore + followupScore
      );

      return {
        employee: emp,
        teamName: ownTLTeam?.name || memberTeam?.name || emp.teamName || '-',
        targetRevenue,
        achievedRevenue,
        pendingRevenue,
        revenuePct,
        leadsCount,
        bookingsCount,
        conversionPct,
        attendancePresent,
        attendanceTotal,
        attendancePct,
        followupsCompleted,
        followupsTotal,
        followupPct,
        revenueScore,
        conversionScore,
        attendanceScore,
        followupScore,
        totalScore,
        grade: getGrade(totalScore)
      };
    });
  }, [scopedEmployees, teams, customers, bookings, attendance, followups]);

  // Distinct team names available inside the user's scope
  const availableTeams = useMemo(() => {
    const names = new Set<string>();
    scorecards.forEach((sc) => {
      if (sc.teamName && sc.teamName !== '-') names.add(sc.teamName);
    });
    return Array.from(names).sort();
  }, [scorecards]);

  // Apply UI filters & sort
  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = scorecards.filter((sc) => {
      if (isOrgWide && branchFilter !== 'ALL' && sc.employee.branch !== branchFilter) {
        return false;
      }
      if (teamFilter !== 'ALL' && sc.teamName !== teamFilter) return false;
      if (roleFilter !== 'ALL' && sc.employee.role !== roleFilter) return false;
      if (!q) return true;
      return (
        sc.employee.name.toLowerCase().includes(q) ||
        sc.employee.employeeCode.toLowerCase().includes(q) ||
        sc.employee.email.toLowerCase().includes(q) ||
        sc.teamName.toLowerCase().includes(q) ||
        sc.employee.role.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'revenue') return b.achievedRevenue - a.achievedRevenue;
      if (sortBy === 'target-pct') return b.revenuePct - a.revenuePct;
      if (sortBy === 'name') return a.employee.name.localeCompare(b.employee.name);
      return b.totalScore - a.totalScore || b.achievedRevenue - a.achievedRevenue;
    });
    return list;
  }, [scorecards, search, isOrgWide, branchFilter, teamFilter, roleFilter, sortBy]);

  // Aggregate summary stats for scoped view (excludes roll-up double-counting by summing BDM/BDE rows when multiple)
  const summaryStats = useMemo(() => {
    const repRows = filteredCards.filter(
      (r) => r.employee.role === 'BDM' || r.employee.role === 'BDE'
    );
    const base = repRows.length > 0 ? repRows : filteredCards;
    const totalTarget = base.reduce((s, r) => s + r.targetRevenue, 0);
    const totalAchieved = base.reduce((s, r) => s + r.achievedRevenue, 0);
    const avgScore =
      filteredCards.length > 0
        ? Math.round(
            filteredCards.reduce((s, r) => s + r.totalScore, 0) / filteredCards.length
          )
        : 0;
    const topPerformer = [...filteredCards].sort(
      (a, b) => b.totalScore - a.totalScore || b.achievedRevenue - a.achievedRevenue
    )[0];

    return { totalTarget, totalAchieved, avgScore, topPerformer };
  }, [filteredCards]);

  // Export visible scorecards as CSV
  const handleExportCSV = () => {
    const headers = [
      'Employee Code',
      'Name',
      'Role',
      'Branch',
      'Team',
      'Target Revenue',
      'Achieved Revenue',
      'Achievement %',
      'Leads',
      'Bookings',
      'Conversion %',
      'Attendance %',
      'Follow-ups Done/Total',
      'Total Score (/100)',
      'Grade'
    ];
    const csvRows = [
      headers.join(','),
      ...filteredCards.map((r) =>
        [
          r.employee.employeeCode,
          `"${r.employee.name}"`,
          r.employee.role,
          `"${r.employee.branch || ''}"`,
          `"${r.teamName}"`,
          r.targetRevenue,
          r.achievedRevenue,
          `${r.revenuePct}%`,
          r.leadsCount,
          r.bookingsCount,
          `${r.conversionPct}%`,
          `${r.attendancePct}%`,
          `${r.followupsCompleted}/${r.followupsTotal}`,
          r.totalScore,
          r.grade
        ].join(',')
      )
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `satya-scorecards-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Scope header text
  const scopeTitle = isOrgWide
    ? 'Organization Scorecards (ND802 & ND804)'
    : isBranchManager
    ? `Branch ${userBranch || ''} Scorecards`
    : isTL
    ? `Team Scorecards — ${currentUser.name}`
    : 'My Personal Scorecard';

  const scopeSubtitle = isOrgWide
    ? 'Live performance scorecard of every employee across Branch ND802 (Pushkar Sir), Branch ND804 (Parth Sir), and Corporate.'
    : isBranchManager
    ? `Viewing strictly Branch ${userBranch} staff (TLs, BDMs & BDEs) under your management.`
    : isTL
    ? 'Viewing strictly your assigned team members and your own leadership scorecard.'
    : 'Your live personal performance scorecard based on targets, conversions, attendance & follow-ups.';

  const renderScoreBreakdown = (card: ScorecardRow) => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Revenue</span>
            <Target className="h-3.5 w-3.5 text-indigo-500" />
          </div>
          <p className="mt-1 text-lg font-black text-slate-900 dark:text-white">
            {card.revenueScore} <span className="text-xs font-medium text-slate-400">/ 50</span>
          </p>
          <p className="text-[10px] text-slate-500">{card.revenuePct}% of target</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Conversion</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
          </div>
          <p className="mt-1 text-lg font-black text-slate-900 dark:text-white">
            {card.conversionScore} <span className="text-xs font-medium text-slate-400">/ 20</span>
          </p>
          <p className="text-[10px] text-slate-500">
            {card.bookingsCount}/{card.leadsCount} leads ({card.conversionPct}%)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Attendance</span>
            <Clock className="h-3.5 w-3.5 text-sky-500" />
          </div>
          <p className="mt-1 text-lg font-black text-slate-900 dark:text-white">
            {card.attendanceScore} <span className="text-xs font-medium text-slate-400">/ 15</span>
          </p>
          <p className="text-[10px] text-slate-500">
            {card.attendanceTotal > 0
              ? `${card.attendancePresent}/${card.attendanceTotal} days (${card.attendancePct}%)`
              : 'No attendance logs yet'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Follow-ups</span>
            <PhoneCall className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <p className="mt-1 text-lg font-black text-slate-900 dark:text-white">
            {card.followupScore} <span className="text-xs font-medium text-slate-400">/ 15</span>
          </p>
          <p className="text-[10px] text-slate-500">
            {card.followupsTotal > 0
              ? `${card.followupsCompleted}/${card.followupsTotal} done (${card.followupPct}%)`
              : 'No follow-ups logged'}
          </p>
        </div>
      </div>

      {/* Revenue Target Progress Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-700 dark:text-slate-200">
            Revenue Achievement
          </span>
          <span className="font-mono font-bold text-slate-900 dark:text-white">
            {formatCurrency(card.achievedRevenue)} / {formatCurrency(card.targetRevenue)}
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              card.revenuePct >= 90
                ? 'bg-emerald-500'
                : card.revenuePct >= 60
                ? 'bg-indigo-500'
                : 'bg-amber-500'
            }`}
            style={{ width: `${Math.min(100, card.revenuePct)}%` }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
          <span>{card.revenuePct}% achieved</span>
          <span>
            Remaining: {formatCurrency(Math.max(0, card.targetRevenue - card.achievedRevenue))}
            {card.pendingRevenue > 0 ? ` • Pending Payment: ${formatCurrency(card.pendingRevenue)}` : ''}
          </span>
        </div>
      </div>
    </div>
  );

  // Direct Personal Scorecard view for BDM / BDE / TECH
  if (isIndividual && scorecards[0]) {
    const mine = scorecards[0];
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 p-6 text-white shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <img
                src={mine.employee.avatar}
                alt={mine.employee.name}
                className="h-16 w-16 rounded-2xl object-cover ring-2 ring-white/30"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    {mine.employee.role}
                  </span>
                  <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                    {mine.employee.employeeCode} • {mine.employee.branch}
                  </span>
                </div>
                <h1 className="mt-1 text-2xl font-black tracking-tight">{mine.employee.name}</h1>
                <p className="text-xs text-indigo-200">
                  {mine.teamName} • Reports to {mine.employee.reportingManager}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-5 py-3 backdrop-blur-xs">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-200">
                  Overall Score
                </span>
                <p className="text-3xl font-black leading-tight">
                  {mine.totalScore}
                  <span className="text-sm font-semibold text-indigo-200">/100</span>
                </p>
              </div>
              <span
                className={`rounded-xl border px-3 py-1.5 text-lg font-black ${gradeBadgeClass(
                  mine.grade
                )}`}
              >
                {mine.grade}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-indigo-500" />
            <span>Score Breakdown (100 Points Total)</span>
          </h2>
          {renderScoreBreakdown(mine)}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-indigo-500 shrink-0" />
          <span>
            Privacy Active: You can view strictly your own personal scorecard. Score = Revenue (50) + Conversion (20) + Attendance (15) + Follow-ups (15).
          </span>
        </div>
      </div>
    );
  }

  // Manager / Leadership / TL / Branch Manager View
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-900 via-slate-900 to-slate-900 p-6 text-white shadow-md">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/30 border border-indigo-400/30 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-100">
              <Award className="h-3 w-3" />
              Performance Scorecards
            </span>
            <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
              {filteredCards.length} Staff in Scope
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-black tracking-tight">{scopeTitle}</h1>
          <p className="mt-1 text-xs text-indigo-200 max-w-2xl">{scopeSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center gap-2 self-start sm:self-center rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-900 hover:bg-indigo-50 shadow-sm transition cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase">Staff in View</span>
            <Users className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {filteredCards.length}
          </p>
          <span className="text-[11px] text-slate-500">
            {isOrgWide
              ? 'All branches'
              : isBranchManager
              ? `Strictly ${userBranch}`
              : 'Your team only'}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase">Average Score</span>
            <Award className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
            {summaryStats.avgScore}
            <span className="text-sm font-semibold text-slate-400">/100</span>
          </p>
          <span className="text-[11px] text-indigo-600 font-medium">
            Grade: {getGrade(summaryStats.avgScore)}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase">Achieved / Target</span>
            <Target className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-xl font-black text-emerald-600 truncate">
            {formatCurrency(summaryStats.totalAchieved)}
          </p>
          <span className="text-[11px] text-slate-500">
            of {formatCurrency(summaryStats.totalTarget)}
          </span>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase">Top Performer</span>
            <Trophy className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-base font-black text-slate-900 dark:text-white truncate">
            {summaryStats.topPerformer?.employee.name || '-'}
          </p>
          <span className="text-[11px] text-amber-600 font-semibold">
            {summaryStats.topPerformer
              ? `${summaryStats.topPerformer.totalScore}/100 (${summaryStats.topPerformer.grade})`
              : 'No records'}
          </span>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, SSS code, email, role, or team..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

          {availableTeams.length > 1 && (
            <select
              value={teamFilter}
              onChange={(e) => setTeamFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="ALL">All Teams</option>
              {availableTeams.map((tn) => (
                <option key={tn} value={tn}>
                  {tn}
                </option>
              ))}
            </select>
          )}

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Roles</option>
            <option value="BRANCH_MANAGER">Branch Manager</option>
            <option value="TL">TL</option>
            <option value="BDM">BDM</option>
            <option value="BDE">BDE</option>
            <option value="HR">HR</option>
            <option value="ADMIN">ADMIN</option>
            <option value="TECH">TECH</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <option value="score">Sort: Highest Score</option>
            <option value="revenue">Sort: Highest Revenue</option>
            <option value="target-pct">Sort: Target %</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Scorecard Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/40">
                <th className="py-3.5 px-4">Employee</th>
                <th className="py-3.5 px-3">Role / Branch</th>
                <th className="py-3.5 px-3">Team</th>
                <th className="py-3.5 px-3 text-right">Achieved / Target</th>
                <th className="py-3.5 px-3 text-center">Leads / Bookings</th>
                <th className="py-3.5 px-3 text-center">Attendance</th>
                <th className="py-3.5 px-3 text-center">Follow-ups</th>
                <th className="py-3.5 px-4 text-right">Score &amp; Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filteredCards.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No scorecards match your current filters.
                  </td>
                </tr>
              ) : (
                filteredCards.map((sc) => (
                  <tr
                    key={sc.employee.id}
                    onClick={() => setSelectedCard(sc)}
                    className="cursor-pointer hover:bg-indigo-50/40 dark:hover:bg-slate-800/50 transition"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={sc.employee.avatar}
                          alt={sc.employee.name}
                          className="h-8 w-8 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-900 dark:text-white truncate">
                            {sc.employee.name}
                          </p>
                          <p className="text-[10px] font-mono text-slate-400">
                            {sc.employee.employeeCode}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <span className="inline-block rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {sc.employee.role}
                      </span>
                      <p className="mt-0.5 text-[10px] font-mono text-slate-500">
                        {sc.employee.branch}
                      </p>
                    </td>

                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300 max-w-[180px] truncate">
                      {sc.teamName}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <p className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrency(sc.achievedRevenue)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        / {formatCurrency(sc.targetRevenue)} ({sc.revenuePct}%)
                      </p>
                    </td>

                    <td className="py-3 px-3 text-center">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {sc.leadsCount} / {sc.bookingsCount}
                      </span>
                      <p className="text-[10px] text-indigo-600 font-semibold">
                        {sc.conversionPct}% conv
                      </p>
                    </td>

                    <td className="py-3 px-3 text-center">
                      {sc.attendanceTotal > 0 ? (
                        <span className="font-semibold text-sky-600">
                          {sc.attendancePct}%
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">No logs</span>
                      )}
                    </td>

                    <td className="py-3 px-3 text-center">
                      {sc.followupsTotal > 0 ? (
                        <span className="font-semibold text-amber-600">
                          {sc.followupsCompleted}/{sc.followupsTotal}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">0/0</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <span className="font-mono text-sm font-black text-slate-900 dark:text-white">
                          {sc.totalScore}
                        </span>
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-[10px] font-black ${gradeBadgeClass(
                            sc.grade
                          )}`}
                        >
                          {sc.grade}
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

      {/* Formula Legend */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-[11px] text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
        <strong>Score Formula (100 pts):</strong> Revenue vs Target (<strong>50</strong>) + Lead→Booking Conversion (<strong>20</strong>) + Attendance Rate (<strong>15</strong>) + Follow-up Completion (<strong>15</strong>). Click any employee row to view their full scorecard breakdown.
      </div>

      {/* Detailed Scorecard Modal */}
      {selectedCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setSelectedCard(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <img
                  src={selectedCard.employee.avatar}
                  alt={selectedCard.employee.name}
                  className="h-12 w-12 rounded-2xl object-cover"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-black text-slate-900 dark:text-white">
                      {selectedCard.employee.name}
                    </h3>
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {selectedCard.employee.role}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedCard.employee.employeeCode} • {selectedCard.employee.branch} • {selectedCard.teamName}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Reports to: {selectedCard.employee.reportingManager}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Total Score
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-2xl font-black text-slate-900 dark:text-white">
                      {selectedCard.totalScore}/100
                    </span>
                    <span
                      className={`rounded-lg border px-2 py-0.5 text-xs font-black ${gradeBadgeClass(
                        selectedCard.grade
                      )}`}
                    >
                      {selectedCard.grade}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCard(null)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="mt-5">{renderScoreBreakdown(selectedCard)}</div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
