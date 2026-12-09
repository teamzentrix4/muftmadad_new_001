'use client';

export const FAMILY_NAV_SECTIONS = [
  {
    id: 'A',
    label: 'A. Dashboard',
    items: [
      { key: 'family-overview', label: 'Family Overview' },
      { key: 'family-statistics', label: 'Family Statistics' },
      { key: 'family-activities', label: 'Recent Activities' },
    ],
  },
  {
    id: 'B',
    label: 'B. Family Management',
    items: [
      { key: 'family-all', label: 'All Families' },
      { key: 'family-add', label: 'Add New Family' },
      { key: 'family-details', label: 'Family Details' },
      { key: 'family-head', label: 'Family Head Information' },
    ],
  },
  {
    id: 'C',
    label: 'C. Family Members',
    items: [
      { key: 'family-members-all', label: 'All Members' },
      { key: 'family-members-add', label: 'Add New Member' },
      { key: 'family-members-relationships', label: 'Member Relationships' },
      { key: 'family-member-profile', label: 'Individual Member Profiles' },
    ],
  },
  {
    id: 'D',
    label: 'D. Medical Records',
    items: [
      { key: 'family-med-history', label: 'Medical History' },
      { key: 'family-med-diseases', label: 'Existing Diseases' },
      { key: 'family-med-blood', label: 'Blood Group' },
      { key: 'family-med-allergies', label: 'Allergies' },
      { key: 'family-med-medicines', label: 'Current Medicines' },
      { key: 'family-med-surgeries', label: 'Previous Surgeries' },
      { key: 'family-med-doctors', label: 'Doctor Details' },
      { key: 'family-med-hospitals', label: 'Hospital Details' },
      { key: 'family-med-reports', label: 'Medical Reports' },
      { key: 'family-med-insurance', label: 'Health Insurance' },
    ],
  },
  {
    id: 'E',
    label: 'E. Property Management',
    items: [
      { key: 'family-prop-all', label: 'All Properties' },
      { key: 'family-prop-add', label: 'Add Property' },
      { key: 'family-prop-residential', label: 'Residential Property' },
      { key: 'family-prop-commercial', label: 'Commercial Property' },
      { key: 'family-prop-agricultural', label: 'Agricultural Land' },
      { key: 'family-prop-joint', label: 'Joint Properties' },
      { key: 'family-prop-ownership', label: 'Property Ownership Details' },
      { key: 'family-prop-documents', label: 'Property Documents' },
    ],
  },
  {
    id: 'F',
    label: 'F. Gold & Valuable Assets',
    items: [
      { key: 'family-gold-all', label: 'All Gold Assets' },
      { key: 'family-gold-add', label: 'Add Gold Details' },
      { key: 'family-gold-jewellery', label: 'Jewellery' },
      { key: 'family-gold-coins', label: 'Gold Coins & Bars' },
      { key: 'family-gold-silver', label: 'Silver & Diamonds' },
      { key: 'family-gold-purity', label: 'Weight & Purity Details' },
      { key: 'family-gold-purchase', label: 'Purchase Information' },
      { key: 'family-gold-storage', label: 'Storage Information' },
    ],
  },
  {
    id: 'G',
    label: 'G. Bank & Financial Details',
    items: [
      { key: 'family-fin-banks', label: 'Bank Accounts' },
      { key: 'family-fin-fd', label: 'Fixed Deposits' },
      { key: 'family-fin-rd', label: 'Recurring Deposits' },
      { key: 'family-fin-mf', label: 'Mutual Funds' },
      { key: 'family-fin-shares', label: 'Shares & Investments' },
      { key: 'family-fin-loans', label: 'Loans & Liabilities' },
      { key: 'family-fin-nominees', label: 'Nominee Details' },
    ],
  },
  {
    id: 'H',
    label: 'H. LIC & Insurance',
    items: [
      { key: 'family-ins-all', label: 'All Policies' },
      { key: 'family-ins-add', label: 'Add New Policy' },
      { key: 'family-ins-lic', label: 'LIC Details' },
      { key: 'family-ins-life', label: 'Life Insurance' },
      { key: 'family-ins-health', label: 'Health Insurance' },
      { key: 'family-ins-docs', label: 'Policy Documents' },
      { key: 'family-ins-premium', label: 'Premium Due Dates' },
      { key: 'family-ins-nominee', label: 'Nominee Information' },
    ],
  },
  {
    id: 'I',
    label: 'I. Important Documents',
    items: [
      { key: 'family-docs-all', label: 'All Documents' },
      { key: 'family-docs-identity', label: 'Identity Documents' },
      { key: 'family-docs-property', label: 'Property Documents' },
      { key: 'family-docs-medical', label: 'Medical Documents' },
      { key: 'family-docs-bank', label: 'Bank Documents' },
      { key: 'family-docs-legal', label: 'Legal Documents' },
      { key: 'family-docs-other', label: 'Other Documents' },
    ],
  },
  {
    id: 'J',
    label: 'J. Legal & Nominee Management',
    items: [
      { key: 'family-legal-nominees', label: 'Nominee Details' },
      { key: 'family-legal-heirs', label: 'Legal Heirs' },
      { key: 'family-legal-will', label: 'Will Information' },
      { key: 'family-legal-guardian', label: 'Guardian Details' },
      { key: 'family-legal-docs', label: 'Legal Documents' },
    ],
  },
  {
    id: 'K',
    label: 'K. Emergency Management',
    items: [
      { key: 'family-emg-contacts', label: 'Emergency Contacts' },
      { key: 'family-emg-primary', label: 'Primary Contact' },
      { key: 'family-emg-secondary', label: 'Secondary Contact' },
      { key: 'family-emg-trusted', label: 'Trusted Family Members' },
      { key: 'family-emg-requests', label: 'Emergency Access Requests' },
      { key: 'family-emg-permissions', label: 'Access Permissions' },
      { key: 'family-emg-status', label: 'Emergency Verification Status' },
    ],
  },
  {
    id: 'L',
    label: 'L. MuftMadad Unique ID',
    items: [
      { key: 'family-id-family', label: 'Family Unique ID' },
      { key: 'family-id-members', label: 'Individual Member IDs' },
      { key: 'family-id-qr', label: 'QR Code' },
      { key: 'family-id-verify', label: 'Member Verification' },
      { key: 'family-id-status', label: 'ID Status' },
    ],
  },
  {
    id: 'M',
    label: 'M. Settings & Activity',
    items: [
      { key: 'family-set-profile', label: 'Profile Settings' },
      { key: 'family-set-consent', label: 'Consent Management' },
      { key: 'family-set-activity', label: 'Activity History' },
      { key: 'family-set-access', label: 'Data Access History' },
      { key: 'family-set-account', label: 'Account Settings' },
    ],
  },
];

export function getFamilyNavFlat() {
  const flat = [];
  FAMILY_NAV_SECTIONS.forEach((sec) => {
    flat.push({ divider: true, label: sec.label, sectionId: sec.id });
    sec.items.forEach((item) => {
      flat.push({ ...item, sectionId: sec.id });
    });
  });
  return flat;
}

export function findFamilyPageMeta(key) {
  for (const sec of FAMILY_NAV_SECTIONS) {
    const found = sec.items.find((i) => i.key === key);
    if (found) return { section: sec.label, sectionId: sec.id, ...found };
  }
  return { section: 'A. Dashboard', sectionId: 'A', key: 'family-overview', label: 'Family Overview' };
}
