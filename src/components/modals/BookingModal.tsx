'use client';

import React, { useMemo, useState } from 'react';
import { useCRM } from '@/context/crm-context';
import { ServiceCategory } from '@/types/crm';
import { formatCurrency } from '@/lib/utils';
import {
  SATYA_SERVICE_CATALOG,
  CATALOG_SECTORS,
  CatalogSector,
  CatalogService
} from '@/lib/service-catalog';
import {
  INDIAN_STATES,
  BUSINESS_STRUCTURES,
  LEAD_SOURCES,
  DEFAULT_GOVT_DOCUMENTS,
  DEFAULT_IT_DOCUMENTS
} from '@/lib/constants';
import {
  X,
  Search,
  Landmark,
  Coins,
  Code2,
  ShieldCheck,
  Award,
  FileText,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  User,
  Building,
  Receipt,
  FileCheck2,
  Plus,
  Check,
  AlertCircle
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

export default function BookingModal() {
  const {
    isBookingModalOpen,
    setIsBookingModalOpen,
    addCustomerBooking,
    currentUser,
    employees
  } = useCRM();

  // 4-step wizard
  const [step, setStep] = useState<number>(1);

  // Step 1: Real Satya Catalog selection
  const [activeSector, setActiveSector] = useState<'ALL' | CatalogSector>('ALL');
  const [showArchived, setShowArchived] = useState(false);
  const [serviceSearch, setServiceSearch] = useState('');
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [customPrices, setCustomPrices] = useState<Record<string, number>>({});
  const [applyGst, setApplyGst] = useState(true);
  const [stepError, setStepError] = useState<string | null>(null);

  // Step 2: Customer info
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    companyName: '',
    mobile: '',
    whatsapp: '',
    email: '',
    city: '',
    state: 'Uttar Pradesh',
    pinCode: '',
    businessType: 'Manufacturing',
    businessCategory: '',
    customerType: 'New' as 'New' | 'Existing' | 'Enterprise' | 'Startup',
    customerSource: 'Website' as (typeof LEAD_SOURCES)[number],
    assignedSalespersonId: currentUser.id,
    assignedSalespersonName: currentUser.name
  });

  // Step 3: Business info & sector notes
  const [businessInfo, setBusinessInfo] = useState({
    businessName: '',
    businessStructure: 'Private Limited' as (typeof BUSINESS_STRUCTURES)[number],
    vintageYears: 2,
    annualTurnover: '',
    currentStatus: 'Growth' as 'Profitable' | 'Break-even' | 'Early Stage' | 'Seed' | 'Growth' | 'Struggling',
    employeeCount: 10,
    industry: '',
    businessLocation: '',
    existingBusiness: true
  });

  const [fundingNotes, setFundingNotes] = useState({
    schemeType: 'Central' as 'Central' | 'State',
    requiredFundingAmount: 0,
    expectedGrantAmount: 0,
    purpose: ''
  });

  const [loanNotes, setLoanNotes] = useState({
    requiredLoanAmount: 0,
    cibilScore: '',
    collateralAvailable: '',
    preferredBank: '',
    purpose: ''
  });

  const [digitalNotes, setDigitalNotes] = useState({
    projectType: 'New Project' as 'New Project' | 'Redesign' | 'Maintenance' | 'Migration' | 'API Integration',
    currentWebsite: '',
    expectedDeliveryDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    requirement: ''
  });

  // Step 4: Documents & Payment
  const [selectedDocs, setSelectedDocs] = useState<string[]>(DEFAULT_GOVT_DOCUMENTS.slice(0, 5));
  const [advanceAmount, setAdvanceAmount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'NEFT' | 'RTGS' | 'Cheque' | 'Cash'>('UPI');
  const [transactionRef, setTransactionRef] = useState('');

  // Derived data (hooks always run before early return)
  const selectedServices = useMemo<CatalogService[]>(() => {
    const idSet = new Set(selectedServiceIds);
    return SATYA_SERVICE_CATALOG.filter((s) => idSet.has(s.id));
  }, [selectedServiceIds]);

  const selectedSectors = useMemo<CatalogSector[]>(() => {
    return Array.from(new Set(selectedServices.map((s) => s.sector)));
  }, [selectedServices]);

  const archivedCount = useMemo(
    () => SATYA_SERVICE_CATALOG.filter((s) => s.archived).length,
    []
  );

  const sectorCounts = useMemo(() => {
    const base = showArchived
      ? SATYA_SERVICE_CATALOG
      : SATYA_SERVICE_CATALOG.filter((s) => !s.archived);
    const counts: Record<string, number> = { ALL: base.length };
    CATALOG_SECTORS.forEach((sec) => {
      counts[sec.id] = base.filter((s) => s.sector === sec.id).length;
    });
    return counts;
  }, [showArchived]);

  const filteredCatalog = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return SATYA_SERVICE_CATALOG.filter((s) => {
      if (!showArchived && s.archived) return false;
      if (activeSector !== 'ALL' && s.sector !== activeSector) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [activeSector, serviceSearch, showArchived]);

  const pricing = useMemo(() => {
    let subtotal = 0;
    let gst = 0;
    for (const srv of selectedServices) {
      const price = customPrices[srv.id] !== undefined ? Number(customPrices[srv.id]) || 0 : srv.minPrice;
      subtotal += price;
      if (applyGst && srv.gstRate > 0) {
        gst += Math.round((price * srv.gstRate) / 100);
      }
    }
    return { subtotal, gst, total: subtotal + gst };
  }, [selectedServices, customPrices, applyGst]);

  const availableDocs = useMemo(() => {
    const hasDigital = selectedSectors.includes('Digital');
    const hasOther = selectedSectors.some((s) => s !== 'Digital');
    const docs: string[] = [];
    if (hasOther || !hasDigital) docs.push(...DEFAULT_GOVT_DOCUMENTS);
    if (hasDigital) docs.push(...DEFAULT_IT_DOCUMENTS);
    return Array.from(new Set(docs));
  }, [selectedSectors]);

  if (!isBookingModalOpen) return null;

  const toggleService = (srv: CatalogService) => {
    setStepError(null);
    setSelectedServiceIds((prev) => {
      if (prev.includes(srv.id)) {
        return prev.filter((id) => id !== srv.id);
      }
      setCustomPrices((cp) => ({
        ...cp,
        [srv.id]: cp[srv.id] !== undefined ? cp[srv.id] : srv.minPrice
      }));
      return [...prev, srv.id];
    });
  };

  const toggleDoc = (doc: string) => {
    setSelectedDocs((prev) =>
      prev.includes(doc) ? prev.filter((d) => d !== doc) : [...prev, doc]
    );
  };

  const hasFunding = selectedSectors.includes('Funding');
  const hasLoan = selectedSectors.includes('Loan');
  const hasDigital = selectedSectors.includes('Digital');

  const handleNext = () => {
    setStepError(null);
    if (step === 1 && selectedServices.length === 0) {
      setStepError('Please select at least 1 service from the catalog to continue.');
      return;
    }
    if (step === 2) {
      if (!customerInfo.name.trim() || !customerInfo.mobile.trim()) {
        setStepError('Customer Name and Mobile Number are required.');
        return;
      }
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const resetAndClose = () => {
    setIsBookingModalOpen(false);
    setStep(1);
    setStepError(null);
    setServiceSearch('');
    setSelectedServiceIds([]);
    setCustomPrices({});
    setAdvanceAmount(0);
    setTransactionRef('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedServices.length === 0) {
      setStep(1);
      setStepError('Please select at least 1 service.');
      return;
    }

    const crmCategories = Array.from(
      new Set(selectedServices.map((s) => s.crmCategory))
    ) as ServiceCategory[];

    const primaryFunding = selectedServices.find((s) => s.sector === 'Funding');
    const primaryLoan = selectedServices.find((s) => s.sector === 'Loan');
    const primaryDigital = selectedServices.find((s) => s.sector === 'Digital');

    addCustomerBooking({
      customer: {
        name: customerInfo.name.trim(),
        companyName: (customerInfo.companyName || customerInfo.name).trim(),
        mobile: customerInfo.mobile.trim(),
        whatsapp: (customerInfo.whatsapp || customerInfo.mobile).trim(),
        email: customerInfo.email.trim(),
        city: customerInfo.city.trim(),
        state: customerInfo.state,
        pinCode: customerInfo.pinCode.trim(),
        businessType: customerInfo.businessType,
        businessCategory: selectedSectors.join(', '),
        customerType: customerInfo.customerType,
        customerSource: customerInfo.customerSource as any,
        assignedSalespersonId: customerInfo.assignedSalespersonId,
        assignedSalespersonName: customerInfo.assignedSalespersonName,
        businessDetails: {
          businessName: (businessInfo.businessName || customerInfo.companyName || customerInfo.name).trim(),
          businessStructure: businessInfo.businessStructure as any,
          vintageYears: Number(businessInfo.vintageYears) || 0,
          annualTurnover: businessInfo.annualTurnover || 'Not Specified',
          currentStatus: businessInfo.currentStatus,
          employeeCount: Number(businessInfo.employeeCount) || 1,
          industry: businessInfo.industry || selectedSectors.join(' / '),
          businessLocation: businessInfo.businessLocation || customerInfo.city,
          existingBusiness: businessInfo.existingBusiness
        }
      },
      services: selectedServices.map((s) => s.name),
      categories: crmCategories,
      grantDetails: hasFunding
        ? {
            schemeInterestedIn: primaryFunding?.name || '',
            schemeType: fundingNotes.schemeType,
            state: customerInfo.state,
            fundingPurpose: fundingNotes.purpose,
            requiredFundingAmount: Number(fundingNotes.requiredFundingAmount) || 0,
            expectedGrantAmount: Number(fundingNotes.expectedGrantAmount) || 0,
            businessActivity: businessInfo.industry,
            businessStage: businessInfo.existingBusiness ? 'Existing Business' : 'New Business',
            eligibilityStatus: 'Needs Review',
            documentsAvailable: selectedDocs,
            customerRequirement: fundingNotes.purpose
          }
        : undefined,
      loanDetails: hasLoan
        ? {
            loanType: primaryLoan?.name || '',
            requiredLoanAmount: Number(loanNotes.requiredLoanAmount) || 0,
            purposeOfLoan: loanNotes.purpose,
            businessTurnover: businessInfo.annualTurnover,
            monthlyRevenue: '',
            existingLoans: '',
            existingEMI: '',
            cibilScore: loanNotes.cibilScore,
            collateralAvailable: loanNotes.collateralAvailable,
            businessVintage: `${businessInfo.vintageYears} Years`,
            bankingRelationship: loanNotes.preferredBank,
            preferredBank: loanNotes.preferredBank,
            loanUrgency: 'Within 15 Days',
            requiredTenure: ''
          }
        : undefined,
      itDetails: hasDigital
        ? {
            serviceRequired: primaryDigital?.name || '',
            projectType: digitalNotes.projectType,
            businessRequirement: digitalNotes.requirement,
            currentWebsite: digitalNotes.currentWebsite,
            requiredFeatures: selectedServices
              .filter((s) => s.sector === 'Digital')
              .map((s) => s.name),
            estimatedBudget: selectedServices
              .filter((s) => s.sector === 'Digital')
              .reduce((sum, s) => sum + (customPrices[s.id] ?? s.minPrice), 0),
            expectedDeliveryDate: digitalNotes.expectedDeliveryDate,
            technologyPreference: '',
            domainAvailable: false,
            hostingAvailable: false,
            designRequired: true,
            maintenanceRequired: false
          }
        : undefined,
      documents: selectedDocs,
      expectedAmount: pricing.total,
      advanceAmount: Number(advanceAmount) || 0,
      paymentMethod,
      transactionRef: transactionRef || `TXN-${Math.floor(100000 + Math.random() * 900000)}`
    });

    resetAndClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/65 p-2 sm:p-4 backdrop-blur-xs">
      <div className="relative flex max-h-[94vh] w-full max-w-5xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                Satya Official Booking Form
              </span>
              <span className="text-[11px] text-slate-400">
                {SATYA_SERVICE_CATALOG.length} Total Services • 6 Sectors
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-0.5">
              Create New Customer Booking
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 4-Step Progress */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs font-semibold dark:border-slate-800 dark:bg-slate-950/40">
          {[
            { n: 1, label: 'Select Services' },
            { n: 2, label: 'Customer Info' },
            { n: 3, label: 'Business & Sector' },
            { n: 4, label: 'Pricing & Payment' }
          ].map((s) => (
            <button
              key={s.n}
              type="button"
              onClick={() => {
                if (s.n < step || selectedServices.length > 0) setStep(s.n);
              }}
              className={`flex items-center gap-2 transition cursor-pointer ${
                step === s.n
                  ? 'text-indigo-600 dark:text-indigo-400'
                  : step > s.n
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-slate-400'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${
                  step === s.n
                    ? 'bg-indigo-600 text-white'
                    : step > s.n
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                }`}
              >
                {step > s.n ? '✓' : s.n}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {stepError && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{stepError}</span>
              </div>
            )}

            {/* ============ STEP 1: SERVICE CATALOG PICKER ============ */}
            {step === 1 && (
              <div className="space-y-4">
                {/* Sector Filter Tabs */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveSector('ALL')}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                      activeSector === 'ALL'
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-indigo-600 dark:border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                    }`}
                  >
                    All ({sectorCounts.ALL})
                  </button>
                  {CATALOG_SECTORS.map((sec) => {
                    const Icon = SECTOR_ICON[sec.id];
                    const active = activeSector === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setActiveSector(sec.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold border transition cursor-pointer ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{sec.id}</span>
                        <span className={`text-[10px] ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                          {sectorCounts[sec.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search Box + Archived Toggle */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={serviceSearch}
                      onChange={(e) => setServiceSearch(e.target.value)}
                      placeholder="Search service (e.g. Mudra, PMEGP, ISO 9001, Ecommerce, DPR, Valuation, Trademark...)"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={showArchived}
                      onChange={(e) => setShowArchived(e.target.checked)}
                      className="h-3.5 w-3.5 rounded text-indigo-600"
                    />
                    <span>Include Archived ({archivedCount})</span>
                  </label>
                </div>

                {/* Service Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
                  {filteredCatalog.length === 0 ? (
                    <div className="col-span-full py-10 text-center text-xs text-slate-400">
                      No matching services found for &ldquo;{serviceSearch}&rdquo;.
                    </div>
                  ) : (
                    filteredCatalog.map((srv) => {
                      const isPicked = selectedServiceIds.includes(srv.id);
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => toggleService(srv)}
                          className={`flex flex-col text-left rounded-xl border p-3 transition cursor-pointer ${
                            isPicked
                              ? 'border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-500/40 dark:border-indigo-500 dark:bg-indigo-950/40'
                              : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 w-full">
                            <div className="flex items-center gap-1">
                              <span
                                className={`inline-block rounded-md border px-1.5 py-0.5 text-[9px] font-bold uppercase ${SECTOR_BADGE[srv.sector]}`}
                              >
                                {srv.sector}
                              </span>
                              {srv.archived && (
                                <span className="inline-block rounded-md bg-amber-100 px-1.5 py-0.5 text-[8px] font-bold uppercase text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                                  Archived
                                </span>
                              )}
                            </div>
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                isPicked
                                  ? 'border-indigo-600 bg-indigo-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {isPicked ? <Check className="h-3 w-3" /> : <Plus className="h-2.5 w-2.5 text-slate-400" />}
                            </span>
                          </div>

                          <p className="mt-1.5 text-xs font-bold text-slate-900 dark:text-white leading-snug">
                            {srv.name}
                          </p>
                          <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2">
                            {srv.description}
                          </p>

                          <div className="mt-auto pt-2 flex items-center justify-between w-full border-t border-slate-100 dark:border-slate-800/70">
                            <span className="font-mono text-xs font-black text-indigo-600 dark:text-indigo-400">
                              {srv.minPrice > 0 ? formatCurrency(srv.minPrice) : 'Custom'}
                            </span>
                            <span className="text-[9px] font-semibold text-slate-400">
                              {srv.gstRate > 0 ? `+ ${srv.gstRate}% GST` : 'No GST'}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Live Cart Summary */}
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                      Selected Services ({selectedServices.length})
                    </span>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
                      <span className="text-slate-600 dark:text-slate-300">
                        Subtotal: <strong>{formatCurrency(pricing.subtotal)}</strong>
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        GST: <strong>{formatCurrency(pricing.gst)}</strong>
                      </span>
                      <span className="text-indigo-700 dark:text-indigo-300 font-black">
                        Est. Total: {formatCurrency(pricing.total)}
                      </span>
                    </div>
                  </div>
                  {selectedServices.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedServices.map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-1 rounded-lg bg-white border border-indigo-200 px-2 py-0.5 text-[11px] font-medium text-indigo-800 dark:bg-slate-900 dark:border-indigo-800 dark:text-indigo-300"
                        >
                          {s.name}
                          <button
                            type="button"
                            onClick={() => toggleService(s)}
                            className="text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============ STEP 2: CUSTOMER INFO ============ */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-indigo-600" />
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Customer &amp; Contact Information
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rajesh Gupta"
                      value={customerInfo.name}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, name: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Business / Company Name</label>
                    <input
                      type="text"
                      placeholder="e.g. ABC Enterprises Pvt Ltd"
                      value={customerInfo.companyName}
                      onChange={(e) => {
                        setCustomerInfo({ ...customerInfo, companyName: e.target.value });
                        setBusinessInfo({ ...businessInfo, businessName: e.target.value });
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98XXXXXXXX"
                      value={customerInfo.mobile}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, mobile: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">WhatsApp Number</label>
                    <input
                      type="tel"
                      placeholder="Same as mobile if blank"
                      value={customerInfo.whatsapp}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, whatsapp: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Email Address</label>
                    <input
                      type="email"
                      placeholder="client@company.com"
                      value={customerInfo.email}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, email: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">City</label>
                    <input
                      type="text"
                      placeholder="e.g. Noida"
                      value={customerInfo.city}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, city: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs focus:border-indigo-500 focus:bg-white focus:outline-hidden dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">State</label>
                    <select
                      value={customerInfo.state}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, state: e.target.value })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Lead Source</label>
                    <select
                      value={customerInfo.customerSource}
                      onChange={(e) => setCustomerInfo({ ...customerInfo, customerSource: e.target.value as any })}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      {LEAD_SOURCES.map((src) => (
                        <option key={src} value={src}>{src}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Assigned Sales Executive
                    </label>
                    <select
                      value={customerInfo.assignedSalespersonId}
                      onChange={(e) => {
                        const emp = employees.find((x) => x.id === e.target.value);
                        setCustomerInfo({
                          ...customerInfo,
                          assignedSalespersonId: emp?.id || currentUser.id,
                          assignedSalespersonName: emp?.name || currentUser.name
                        });
                      }}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      {employees
                        .filter((e) => e.department === 'Sales' || e.role === 'SUPER_ADMIN' || e.role === 'ADMIN')
                        .map((emp) => (
                          <option key={emp.id} value={emp.id}>
                            {emp.name} — {emp.role} ({emp.employeeCode} • {emp.branch})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* ============ STEP 3: BUSINESS & SECTOR REQUIREMENTS ============ */}
            {step === 3 && (
              <div className="space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Building className="h-4 w-4 text-indigo-600" />
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Business Profile
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Entity Structure</label>
                      <select
                        value={businessInfo.businessStructure}
                        onChange={(e) => setBusinessInfo({ ...businessInfo, businessStructure: e.target.value as any })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        {BUSINESS_STRUCTURES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Annual Turnover</label>
                      <input
                        type="text"
                        placeholder="e.g. ₹1.5 Cr"
                        value={businessInfo.annualTurnover}
                        onChange={(e) => setBusinessInfo({ ...businessInfo, annualTurnover: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Vintage (Years)</label>
                      <input
                        type="number"
                        min="0"
                        value={businessInfo.vintageYears}
                        onChange={(e) => setBusinessInfo({ ...businessInfo, vintageYears: Number(e.target.value) })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Industry / Activity</label>
                      <input
                        type="text"
                        placeholder="e.g. Food Processing, AgriTech, Textile, SaaS, Healthcare"
                        value={businessInfo.industry}
                        onChange={(e) => setBusinessInfo({ ...businessInfo, industry: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Business Stage</label>
                      <select
                        value={businessInfo.existingBusiness ? 'existing' : 'new'}
                        onChange={(e) => setBusinessInfo({ ...businessInfo, existingBusiness: e.target.value === 'existing' })}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="existing">Existing Business</option>
                        <option value="new">New Startup / Entity</option>
                      </select>
                    </div>
                  </div>
                </div>

                {hasFunding && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20 space-y-3">
                    <h5 className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Award className="h-4 w-4" /> Funding &amp; Grants Details
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={fundingNotes.schemeType}
                        onChange={(e) => setFundingNotes({ ...fundingNotes, schemeType: e.target.value as any })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="Central">Central Scheme / Grant</option>
                        <option value="State">State Scheme / Grant</option>
                      </select>
                      <input
                        type="number"
                        placeholder="Required Funding (₹)"
                        value={fundingNotes.requiredFundingAmount || ''}
                        onChange={(e) => setFundingNotes({ ...fundingNotes, requiredFundingAmount: Number(e.target.value) })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="number"
                        placeholder="Expected Grant (₹)"
                        value={fundingNotes.expectedGrantAmount || ''}
                        onChange={(e) => setFundingNotes({ ...fundingNotes, expectedGrantAmount: Number(e.target.value) })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        placeholder="Purpose / eligibility notes"
                        value={fundingNotes.purpose}
                        onChange={(e) => setFundingNotes({ ...fundingNotes, purpose: e.target.value })}
                        className="sm:col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  </div>
                )}

                {hasLoan && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 dark:border-amber-900/50 dark:bg-amber-950/20 space-y-3">
                    <h5 className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <Coins className="h-4 w-4" /> Loan &amp; Subsidy Details
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="number"
                        placeholder="Loan Amount Needed (₹)"
                        value={loanNotes.requiredLoanAmount || ''}
                        onChange={(e) => setLoanNotes({ ...loanNotes, requiredLoanAmount: Number(e.target.value) })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        placeholder="CIBIL Score (e.g. 750+)"
                        value={loanNotes.cibilScore}
                        onChange={(e) => setLoanNotes({ ...loanNotes, cibilScore: e.target.value })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        placeholder="Preferred Bank / Collateral"
                        value={loanNotes.preferredBank}
                        onChange={(e) => setLoanNotes({ ...loanNotes, preferredBank: e.target.value })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  </div>
                )}

                {hasDigital && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 dark:border-sky-900/50 dark:bg-sky-950/20 space-y-3">
                    <h5 className="text-xs font-bold text-sky-800 dark:text-sky-300 flex items-center gap-1.5">
                      <Code2 className="h-4 w-4" /> Digital &amp; IT Project Details
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={digitalNotes.projectType}
                        onChange={(e) => setDigitalNotes({ ...digitalNotes, projectType: e.target.value as any })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="New Project">New Project</option>
                        <option value="Redesign">Redesign</option>
                        <option value="Maintenance">Maintenance</option>
                        <option value="Migration">Migration</option>
                        <option value="API Integration">API Integration</option>
                      </select>
                      <input
                        type="text"
                        placeholder="Current Website / Handle"
                        value={digitalNotes.currentWebsite}
                        onChange={(e) => setDigitalNotes({ ...digitalNotes, currentWebsite: e.target.value })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="date"
                        value={digitalNotes.expectedDeliveryDate}
                        onChange={(e) => setDigitalNotes({ ...digitalNotes, expectedDeliveryDate: e.target.value })}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        type="text"
                        placeholder="Deliverables / notes"
                        value={digitalNotes.requirement}
                        onChange={(e) => setDigitalNotes({ ...digitalNotes, requirement: e.target.value })}
                        className="sm:col-span-3 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ============ STEP 4: LINE-ITEM PRICING, GST, DOCS & PAYMENT ============ */}
            {step === 4 && (
              <div className="space-y-5">
                {/* Service Line-Item Pricing */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-700">
                    <div className="flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-emerald-600" />
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                        Service Pricing &amp; GST Breakdown
                      </h4>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyGst}
                        onChange={(e) => setApplyGst(e.target.checked)}
                        className="h-4 w-4 rounded text-indigo-600"
                      />
                      <span>Apply 18% GST on taxable services</span>
                    </label>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {selectedServices.map((srv) => {
                      const val = customPrices[srv.id] !== undefined ? customPrices[srv.id] : srv.minPrice;
                      const belowMin = srv.minPrice > 0 && val < srv.minPrice;
                      return (
                        <div
                          key={srv.id}
                          className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{srv.name}</p>
                            <p className="text-[10px] text-slate-400">
                              {srv.sector} • Min: {formatCurrency(srv.minPrice)} • {srv.taxLabel}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {belowMin && (
                              <span className="text-[9px] font-bold text-amber-600">Below min</span>
                            )}
                            <input
                              type="number"
                              min="0"
                              value={val}
                              onChange={(e) =>
                                setCustomPrices((cp) => ({
                                  ...cp,
                                  [srv.id]: Number(e.target.value)
                                }))
                              }
                              className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-right font-mono text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-white p-3 border border-slate-200 dark:border-slate-700 dark:bg-slate-900 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Subtotal</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatCurrency(pricing.subtotal)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">GST (18%)</span>
                      <span className="font-mono font-bold text-amber-600">
                        {formatCurrency(pricing.gst)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400 block text-[10px] uppercase font-bold">Grand Total</span>
                      <span className="font-mono text-sm font-black text-indigo-600">
                        {formatCurrency(pricing.total)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Payment Entry */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Advance Paid Now (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={advanceAmount}
                      onChange={(e) => setAdvanceAmount(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-bold text-emerald-600 dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Payment Method
                    </label>
                    <select
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    >
                      <option value="UPI">UPI</option>
                      <option value="NEFT">NEFT</option>
                      <option value="RTGS">RTGS</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      UTR / Reference No.
                    </label>
                    <input
                      type="text"
                      placeholder="Optional Ref / UTR"
                      value={transactionRef}
                      onChange={(e) => setTransactionRef(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/40">
                  <span>
                    Balance Pending:{' '}
                    <strong className="font-mono text-rose-600">
                      {formatCurrency(Math.max(0, pricing.total - advanceAmount))}
                    </strong>
                  </span>
                  <span>
                    Status:{' '}
                    <strong className="text-emerald-600">
                      {advanceAmount >= pricing.total && pricing.total > 0
                        ? 'Paid in Full'
                        : advanceAmount > 0
                        ? 'Partially Paid'
                        : 'Pending'}
                    </strong>
                  </span>
                </div>

                {/* Documents Checklist */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <FileCheck2 className="h-4 w-4 text-indigo-500" />
                    <span>Documents Checklist ({selectedDocs.length} selected)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                    {availableDocs.map((doc) => {
                      const checked = selectedDocs.includes(doc);
                      return (
                        <label
                          key={doc}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] cursor-pointer transition ${
                            checked
                              ? 'border-indigo-300 bg-indigo-50/60 text-indigo-900 dark:border-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-200'
                              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDoc(doc)}
                            className="h-3.5 w-3.5 rounded text-indigo-600"
                          />
                          <span className="truncate">{doc}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3.5 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setStepError(null);
                  setStep((s) => s - 1);
                }}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-400">
                {selectedServices.length} service(s) • {formatCurrency(pricing.total)}
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 cursor-pointer"
              >
                Cancel
              </button>
              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-xs cursor-pointer transition"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="submit"
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 shadow-xs cursor-pointer transition"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Confirm &amp; Create Booking</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
