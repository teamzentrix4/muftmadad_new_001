'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  INITIAL_FAMILY_PORTAL_DATA,
  generateFamilyId,
  generateMemberId,
} from '@/data/familyPortalData';

const STORAGE_KEY = 'muftmadad_family_portal_v1';

const FamilyContext = createContext(null);

export function FamilyProvider({ children, onNavigate }) {
  const [data, setData] = useState(INITIAL_FAMILY_PORTAL_DATA);
  const [hydrated, setHydrated] = useState(false);
  const [selectedFamilyId, setSelectedFamilyId] = useState('fam-1');
  const [selectedMemberId, setSelectedMemberId] = useState('mem-1');
  const [toast, setToast] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.families) && parsed.families.length > 0) {
          setData(parsed);
          setSelectedFamilyId(parsed.families[0].id);
          const firstMem = (parsed.members || []).find((m) => m.familyId === parsed.families[0].id);
          if (firstMem) setSelectedMemberId(firstMem.id);
        }
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore quota errors
    }
  }, [data, hydrated]);

  const notify = useCallback((msg, type = 'success') => {
    setToast({ msg, type, id: Date.now() });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  const logActivity = useCallback((familyId, actor, action, category = 'General') => {
    const now = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    setData((prev) => ({
      ...prev,
      activities: [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          familyId,
          actor,
          action,
          category,
          timestamp: now,
        },
        ...prev.activities,
      ],
    }));
  }, []);

  const refreshPortal = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRefreshing(false);
      notify('Family Portal data refreshed.');
    }, 350);
  }, [notify]);

  const resetDemoData = useCallback(() => {
    setData(INITIAL_FAMILY_PORTAL_DATA);
    setSelectedFamilyId('fam-1');
    setSelectedMemberId('mem-1');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
    notify('Demo data restored to defaults.');
  }, [notify]);

  const openMemberProfile = useCallback(
    (memberId) => {
      const m = data.members.find((x) => x.id === memberId);
      if (m) {
        setSelectedFamilyId(m.familyId);
        setSelectedMemberId(m.id);
      }
      if (onNavigate) onNavigate('family-member-profile');
    },
    [data.members, onNavigate]
  );

  const openFamilyDetails = useCallback(
    (familyId) => {
      setSelectedFamilyId(familyId);
      const firstMem = data.members.find((m) => m.familyId === familyId);
      if (firstMem) setSelectedMemberId(firstMem.id);
      if (onNavigate) onNavigate('family-details');
    },
    [data.members, onNavigate]
  );

  /* ─── CRUD Operations ─────────────────────────────────────────────────────── */
  const registerCompleteFamily = useCallback(
    (payload) => {
      const famId = `fam-${Date.now()}`;
      const familyUniqueId = generateFamilyId(data.families.length);
      const city =
        payload.head.currentAddress?.split(',').slice(-2).join(',').trim() ||
        'India';
      const today = new Date().toISOString().slice(0, 10);

      const headId = `mem-${Date.now()}-01`;
      const headUniqueId = generateMemberId(familyUniqueId, 1);

      const headMember = {
        id: headId,
        familyId: famId,
        uniqueId: headUniqueId,
        isHead: true,
        relationship: 'Self (Family Head)',
        fullName: payload.head.fullName,
        dob: payload.head.dob,
        gender: payload.head.gender,
        mobile: payload.head.mobile,
        email: payload.head.email || '',
        currentAddress: payload.head.currentAddress,
        permanentAddress: payload.head.permanentAddress || payload.head.currentAddress,
        occupation: payload.head.occupation || '',
        emergencyContact: payload.head.emergencyContact || '',
        photo: payload.head.photo || '',
        idStatus: 'Active',
        createdAt: today,
      };

      const extraMembers = (payload.members || []).map((m, idx) => ({
        id: m.tempId || `mem-${Date.now()}-${idx + 2}`,
        familyId: famId,
        uniqueId: generateMemberId(familyUniqueId, idx + 2),
        isHead: false,
        relationship: m.relationship || 'Other',
        fullName: m.fullName,
        dob: m.dob,
        gender: m.gender,
        mobile: m.mobile || '',
        email: m.email || '',
        currentAddress: m.address || payload.head.currentAddress,
        permanentAddress: m.address || payload.head.permanentAddress || payload.head.currentAddress,
        occupation: m.occupation || '',
        emergencyContact: payload.head.mobile,
        photo: m.photo || '',
        idStatus: 'Active',
        createdAt: today,
      }));

      const allNewMembers = [headMember, ...extraMembers];
      const tempToRealId = { head: headId };
      extraMembers.forEach((em, idx) => {
        const origTempId = payload.members[idx]?.tempId;
        if (origTempId) tempToRealId[origTempId] = em.id;
      });

      const newMedicals = Object.entries(payload.medicalByKey || {})
        .filter(([, med]) => med && (med.bloodGroup || med.existingDiseases || med.allergies || med.doctorName))
        .map(([key, med], idx) => ({
          id: `med-${Date.now()}-${idx}`,
          familyId: famId,
          memberId: tempToRealId[key] || headId,
          bloodGroup: med.bloodGroup || 'O+',
          existingDiseases: String(med.existingDiseases || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          allergies: String(med.allergies || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          currentMedicines: String(med.currentMedicines || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          previousSurgeries: String(med.previousSurgeries || '')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          doctorName: med.doctorName || '',
          doctorPhone: med.doctorPhone || '',
          doctorSpecialty: med.doctorSpecialty || 'General Medicine',
          hospitalName: med.hospitalName || '',
          hospitalAddress: '',
          healthInsurancePolicy: med.healthInsurancePolicy || '',
          healthInsuranceCover: med.healthInsuranceCover || '',
          medicalHistorySummary: med.notes || 'Recorded during family onboarding.',
          reports: [],
          updatedAt: today,
        }));

      const newProperties = (payload.properties || []).map((p, idx) => ({
        id: `prop-${Date.now()}-${idx}`,
        familyId: famId,
        title: p.title,
        category: p.category || 'Residential Property',
        ownershipType: p.owners?.length > 1 ? 'Joint' : 'Individual',
        address: p.address || '',
        area: p.area || '',
        estimatedValue: Number(p.estimatedValue || 0),
        registrationNumber: p.registrationNumber || 'Pending Reg',
        documentStatus: 'Pending Update',
        owners: (p.owners || []).map((o) => {
          const realId = tempToRealId[o.memberKey] || headId;
          const memObj = allNewMembers.find((m) => m.id === realId) || headMember;
          return {
            memberId: realId,
            memberName: memObj.fullName,
            percentage: Number(o.percentage || 100),
          };
        }),
        notes: p.notes || '',
      }));

      const newGold = (payload.goldAssets || []).map((g, idx) => {
        const realId = tempToRealId[g.ownerKey] || headId;
        const memObj = allNewMembers.find((m) => m.id === realId) || headMember;
        return {
          id: `gold-${Date.now()}-${idx}`,
          familyId: famId,
          ownerId: realId,
          ownerName: memObj.fullName,
          category: g.category || 'Jewellery',
          itemName: g.itemName,
          weightGrams: Number(g.weightGrams || 0),
          purity: g.purity || '22K (916 Hallmark)',
          quantity: Number(g.quantity || 1),
          estimatedValue: Number(g.estimatedValue || 0),
          purchaseDate: g.purchaseDate || today,
          jewellerName: g.jewellerName || '',
          invoiceNo: g.invoiceNo || '',
          storageType: g.storageType || 'Home Safe',
          storageDetails: g.storageDetails || '',
        };
      });

      const newFinancials = (payload.financials || []).map((f, idx) => {
        const realId = tempToRealId[f.memberKey] || headId;
        const memObj = allNewMembers.find((m) => m.id === realId) || headMember;
        return {
          id: `fin-${Date.now()}-${idx}`,
          familyId: famId,
          memberId: realId,
          memberName: memObj.fullName,
          category: f.category || 'Bank Accounts',
          institution: f.institution,
          accountNumber: f.accountNumber || 'XXXX-0000',
          balanceOrValue: Number(f.balanceOrValue || 0),
          maturityDate: f.maturityDate || '',
          interestOrReturn: f.interestOrReturn || '',
          nomineeName: f.nomineeName || headMember.fullName,
          nomineeRelation: f.nomineeRelation || 'Family Member',
          status: 'Active',
        };
      });

      const newInsurances = (payload.insurances || []).map((ins, idx) => {
        const realId = tempToRealId[ins.memberKey] || headId;
        const memObj = allNewMembers.find((m) => m.id === realId) || headMember;
        return {
          id: `ins-${Date.now()}-${idx}`,
          familyId: famId,
          memberId: realId,
          memberName: memObj.fullName,
          category: ins.category || 'LIC Details',
          provider: ins.provider || 'LIC of India',
          planName: ins.planName,
          policyNumber: ins.policyNumber || `POL-${Date.now().toString().slice(-6)}`,
          sumAssured: Number(ins.sumAssured || 0),
          premiumAmount: Number(ins.premiumAmount || 0),
          premiumFrequency: ins.premiumFrequency || 'Annual',
          nextDueDate: ins.nextDueDate || today,
          nomineeName: ins.nomineeName || '',
          nomineeRelation: ins.nomineeRelation || '',
          docStatus: 'Pending Upload',
        };
      });

      const newDocs = (payload.documents || []).map((d, idx) => {
        const realId = tempToRealId[d.memberKey] || headId;
        const memObj = allNewMembers.find((m) => m.id === realId) || headMember;
        return {
          id: `doc-${Date.now()}-${idx}`,
          familyId: famId,
          memberId: realId,
          memberName: memObj.fullName,
          category: d.category || 'Identity Documents',
          title: d.title,
          fileName: d.fileName || 'uploaded_document.pdf',
          fileSize: d.fileSize || '1.0 MB',
          uploadedAt: today,
          status: 'Pending Review',
        };
      });

      const newNominees = (payload.nominees || []).map((n, idx) => {
        const realId = tempToRealId[n.memberKey] || headId;
        const memObj = allNewMembers.find((m) => m.id === realId) || headMember;
        return {
          id: `leg-${Date.now()}-${idx}`,
          familyId: famId,
          memberId: realId,
          memberName: memObj.fullName,
          type: 'Nominee Details',
          nomineeName: n.nomineeName,
          relationship: n.relationship || 'Wife',
          sharePercentage: Number(n.sharePercentage || 100),
          linkedAsset: n.linkedAsset || 'All Family Assets',
          guardianName: n.guardianName || 'N/A',
          willStatus: 'Not Registered',
          willLocation: '',
          notes: n.notes || '',
        };
      });

      const newFamily = {
        id: famId,
        uniqueId: familyUniqueId,
        familyName:
          payload.familyName ||
          `${payload.head.fullName.trim().split(' ').slice(-1)[0] || 'New'} Family`,
        headMemberId: headId,
        city,
        registeredAt: today,
        idStatus: 'Active',
        kycVerified: true,
      };

      const now = new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      setData((prev) => ({
        ...prev,
        families: [newFamily, ...prev.families],
        members: [...allNewMembers, ...prev.members],
        medicalRecords: [...newMedicals, ...prev.medicalRecords],
        properties: [...newProperties, ...prev.properties],
        goldAssets: [...newGold, ...prev.goldAssets],
        financials: [...newFinancials, ...prev.financials],
        insurances: [...newInsurances, ...prev.insurances],
        documents: [...newDocs, ...prev.documents],
        legalNominees: [...newNominees, ...prev.legalNominees],
        activities: [
          {
            id: `act-${Date.now()}`,
            familyId: famId,
            actor: headMember.fullName,
            action: `Registered ${newFamily.familyName} (${familyUniqueId}) with ${allNewMembers.length} member(s)`,
            category: 'Registration',
            timestamp: now,
          },
          ...prev.activities,
        ],
      }));

      setSelectedFamilyId(famId);
      setSelectedMemberId(headId);
      notify(`${newFamily.familyName} registered with ID ${familyUniqueId}!`);

      return { family: newFamily, members: allNewMembers };
    },
    [data.families.length, notify]
  );

  const addMember = useCallback(
    (memberInput) => {
      const fam = data.families.find((f) => f.id === memberInput.familyId);
      if (!fam) return null;
      const existingCount = data.members.filter((m) => m.familyId === fam.id).length;
      const newMember = {
        ...memberInput,
        id: `mem-${Date.now()}`,
        uniqueId: generateMemberId(fam.uniqueId, existingCount + 1),
        isHead: false,
        idStatus: 'Active',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setData((prev) => ({
        ...prev,
        members: [newMember, ...prev.members],
      }));
      logActivity(fam.id, fam.familyName, `Added member ${newMember.fullName} (${newMember.relationship})`, 'Member');
      notify(`Added ${newMember.fullName} (${newMember.uniqueId})`);
      return newMember;
    },
    [data.families, data.members, logActivity, notify]
  );

  const updateMember = useCallback(
    (memberId, updates) => {
      setData((prev) => ({
        ...prev,
        members: prev.members.map((m) => (m.id === memberId ? { ...m, ...updates } : m)),
      }));
      notify('Member profile updated.');
    },
    [notify]
  );

  const deleteMember = useCallback(
    (memberId) => {
      const target = data.members.find((m) => m.id === memberId);
      setData((prev) => ({
        ...prev,
        members: prev.members.filter((m) => m.id !== memberId),
        medicalRecords: prev.medicalRecords.filter((m) => m.memberId !== memberId),
      }));
      if (target) logActivity(target.familyId, 'Admin', `Removed member ${target.fullName}`, 'Member');
      notify('Family member deleted.');
    },
    [data.members, logActivity, notify]
  );

  const deleteFamily = useCallback(
    (familyId) => {
      const target = data.families.find((f) => f.id === familyId);
      setData((prev) => ({
        ...prev,
        families: prev.families.filter((f) => f.id !== familyId),
        members: prev.members.filter((m) => m.familyId !== familyId),
        medicalRecords: prev.medicalRecords.filter((m) => m.familyId !== familyId),
        properties: prev.properties.filter((p) => p.familyId !== familyId),
        goldAssets: prev.goldAssets.filter((g) => g.familyId !== familyId),
        financials: prev.financials.filter((f) => f.familyId !== familyId),
        insurances: prev.insurances.filter((i) => i.familyId !== familyId),
        documents: prev.documents.filter((d) => d.familyId !== familyId),
        legalNominees: prev.legalNominees.filter((l) => l.familyId !== familyId),
        emergencyContacts: prev.emergencyContacts.filter((e) => e.familyId !== familyId),
      }));
      if (target) notify(`Deleted ${target.familyName}.`);
    },
    [data.families, notify]
  );

  const updateFamily = useCallback(
    (familyId, updates) => {
      setData((prev) => ({
        ...prev,
        families: prev.families.map((f) => (f.id === familyId ? { ...f, ...updates } : f)),
      }));
      notify('Family record updated.');
    },
    [notify]
  );

  const upsertMedicalRecord = useCallback(
    (record) => {
      setData((prev) => {
        const exists = prev.medicalRecords.some((m) => m.memberId === record.memberId);
        const updated = exists
          ? prev.medicalRecords.map((m) =>
              m.memberId === record.memberId
                ? { ...m, ...record, updatedAt: new Date().toISOString().slice(0, 10) }
                : m
            )
          : [
              {
                ...record,
                id: `med-${Date.now()}`,
                updatedAt: new Date().toISOString().slice(0, 10),
              },
              ...prev.medicalRecords,
            ];
        return { ...prev, medicalRecords: updated };
      });
      logActivity(record.familyId, 'Medical Desk', `Updated medical record for member`, 'Medical');
      notify('Medical record saved.');
    },
    [logActivity, notify]
  );

  // Generic collection CRUD helper
  const saveCollectionItem = useCallback(
    (collectionKey, item, labelName) => {
      const isEdit = Boolean(item.id);
      const finalItem = isEdit
        ? item
        : { ...item, id: `${collectionKey.slice(0, 4)}-${Date.now()}` };
      setData((prev) => ({
        ...prev,
        [collectionKey]: isEdit
          ? prev[collectionKey].map((x) => (x.id === item.id ? finalItem : x))
          : [finalItem, ...prev[collectionKey]],
      }));
      if (finalItem.familyId) {
        logActivity(
          finalItem.familyId,
          'Family Admin',
          `${isEdit ? 'Updated' : 'Added'} ${labelName}: ${finalItem.title || finalItem.itemName || finalItem.planName || finalItem.institution || finalItem.nomineeName || finalItem.contactName || 'Record'}`,
          labelName
        );
      }
      notify(`${labelName} ${isEdit ? 'updated' : 'added'} successfully.`);
      return finalItem;
    },
    [logActivity, notify]
  );

  const deleteCollectionItem = useCallback(
    (collectionKey, id, labelName) => {
      setData((prev) => ({
        ...prev,
        [collectionKey]: prev[collectionKey].filter((x) => x.id !== id),
      }));
      notify(`${labelName} deleted.`);
    },
    [notify]
  );

  const updateEmergencyRequest = useCallback(
    (reqId, patch, logMsg) => {
      const target = data.emergencyRequests.find((r) => r.id === reqId);
      setData((prev) => ({
        ...prev,
        emergencyRequests: prev.emergencyRequests.map((r) =>
          r.id === reqId ? { ...r, ...patch } : r
        ),
        accessHistory: [
          {
            id: `acc-${Date.now()}`,
            viewer: 'Admin Verification Desk',
            targetMember: `${target?.memberName || 'Member'} (${target?.memberUniqueId || ''})`,
            recordType: target?.emergencyType || 'Emergency Request',
            authMethod: 'Multi-step Verification Review',
            timestamp: new Date().toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }),
            outcome: patch.approvalStatus || patch.verificationStatus || 'Updated',
          },
          ...prev.accessHistory,
        ],
      }));
      if (target) {
        logActivity(target.familyId, 'Admin', logMsg || `Updated emergency request for ${target.memberName}`, 'Emergency');
      }
      notify(logMsg || 'Emergency request updated.');
    },
    [data.emergencyRequests, logActivity, notify]
  );

  const recordLookupAttempt = useCallback((memberUniqueId, outcome) => {
    setData((prev) => ({
      ...prev,
      accessHistory: [
        {
          id: `acc-${Date.now()}`,
          viewer: 'ID Verification Desk',
          targetMember: memberUniqueId,
          recordType: 'Unique ID Verification Lookup',
          authMethod: 'Unique ID Check (Protected)',
          timestamp: new Date().toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }),
          outcome,
        },
        ...prev.accessHistory,
      ],
    }));
  }, []);

  const updateSettings = useCallback(
    (patch) => {
      setData((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      notify('Settings saved.');
    },
    [notify]
  );

  const value = {
    data,
    hydrated,
    selectedFamilyId,
    setSelectedFamilyId,
    selectedMemberId,
    setSelectedMemberId,
    toast,
    clearToast,
    notify,
    refreshing,
    refreshPortal,
    resetDemoData,
    openMemberProfile,
    openFamilyDetails,
    registerCompleteFamily,
    addMember,
    updateMember,
    deleteMember,
    updateFamily,
    deleteFamily,
    upsertMedicalRecord,
    saveCollectionItem,
    deleteCollectionItem,
    updateEmergencyRequest,
    recordLookupAttempt,
    updateSettings,
    onNavigate,
  };

  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

export function useFamily() {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error('useFamily must be used within FamilyProvider');
  return ctx;
}
