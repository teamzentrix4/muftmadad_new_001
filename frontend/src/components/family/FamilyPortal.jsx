'use client';

import React from 'react';
import { ChevronRight, UsersRound } from 'lucide-react';
import { FamilyProvider, useFamily } from './FamilyContext';
import { findFamilyPageMeta } from './familyNavigation';
import { FamilyToast } from './FamilyUI';
import {
  FamilyOverviewPage,
  FamilyStatisticsPage,
  FamilyActivitiesPage,
  AllFamiliesPage,
  FamilyDetailsPage,
  FamilyHeadPage,
  AllMembersPage,
  AddMemberPage,
  MemberRelationshipsPage,
} from './FamilyOverviewViews';
import AddFamilyWizard from './AddFamilyWizard';
import MemberProfilePage from './MemberProfilePage';
import MedicalRecordsView from './MedicalRecordsView';
import {
  PropertyManagementView,
  GoldAssetsView,
  FinancialManagementView,
  InsuranceManagementView,
  DocumentsManagementView,
  LegalNomineeView,
} from './AssetsAndFinanceViews';
import {
  EmergencyManagementView,
  UniqueIdManagementView,
  FamilySettingsView,
} from './EmergencyAndIdViews';

function FamilyPortalContent({ activeSubpage }) {
  const { toast, clearToast, onNavigate } = useFamily();
  const meta = findFamilyPageMeta(activeSubpage);

  const renderView = () => {
    switch (activeSubpage) {
      case 'family-overview':
        return <FamilyOverviewPage />;
      case 'family-statistics':
        return <FamilyStatisticsPage />;
      case 'family-activities':
        return <FamilyActivitiesPage />;
      case 'family-all':
        return <AllFamiliesPage />;
      case 'family-add':
        return <AddFamilyWizard />;
      case 'family-details':
        return <FamilyDetailsPage />;
      case 'family-head':
        return <FamilyHeadPage />;
      case 'family-members-all':
        return <AllMembersPage />;
      case 'family-members-add':
        return <AddMemberPage />;
      case 'family-members-relationships':
        return <MemberRelationshipsPage />;
      case 'family-member-profile':
        return <MemberProfilePage />;
      default:
        if (activeSubpage.startsWith('family-med-')) {
          return <MedicalRecordsView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        if (activeSubpage.startsWith('family-prop-')) {
          return <PropertyManagementView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        if (activeSubpage.startsWith('family-gold-')) {
          return <GoldAssetsView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        if (activeSubpage.startsWith('family-fin-')) {
          return <FinancialManagementView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        if (activeSubpage.startsWith('family-ins-')) {
          return <InsuranceManagementView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        if (activeSubpage.startsWith('family-docs-')) {
          return <DocumentsManagementView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        if (activeSubpage.startsWith('family-legal-')) {
          return <LegalNomineeView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        if (activeSubpage.startsWith('family-emg-')) {
          return <EmergencyManagementView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        if (activeSubpage.startsWith('family-id-')) {
          return <UniqueIdManagementView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        if (activeSubpage.startsWith('family-set-')) {
          return <FamilySettingsView key={activeSubpage} activeSubpage={activeSubpage} />;
        }
        return <FamilyOverviewPage />;
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-5 text-slate-800">
      {/* Compact Breadcrumb */}
      {activeSubpage !== 'family-overview' && (
        <nav aria-label="Family Portal Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500">
          <button
            type="button"
            onClick={() => onNavigate('family-overview')}
            className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline cursor-pointer"
          >
            <UsersRound className="w-3.5 h-3.5" /> Family Portal
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span>{meta.section}</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-bold text-slate-800">{meta.label}</span>
        </nav>
      )}

      {renderView()}

      <FamilyToast toast={toast} onClose={clearToast} />
    </div>
  );
}

export default function FamilyPortal({ activeSubpage = 'family-overview', onNavigate }) {
  return (
    <FamilyProvider onNavigate={onNavigate}>
      <FamilyPortalContent activeSubpage={activeSubpage} />
    </FamilyProvider>
  );
}
