'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@fisherytrade/ui';
import { AlertCircleIcon, CheckIcon, CloseIcon, EyeIcon } from '@fisherytrade/ui/icons';
import type {
  LandingPageAdminData,
  LandingPageDocument,
  LandingSectionKey,
  SiteProfileData,
  UpdateSiteProfileInput,
} from '@fisherytrade/api';
import { BannerCropModal } from '../banners/BannerCropModal';
import {
  createLandingPreviewTokenAction,
  discardLandingDraftAction,
  publishLandingPageAction,
  saveLandingDraftAction,
  translateTextsAction,
  updateSiteProfileAction,
} from './actions';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  SegmentedControl,
  ToggleSwitch,
  uploadWebpAsset,
  type CropRequest,
  type EditorLocale,
} from './components/FieldControls';
import { ActiveSectionEditor, type StudioTabKey } from './components/SectionEditors';

const SECTION_LABELS: Record<LandingSectionKey, string> = {
  hero: 'Hero Perusahaan',
  whoWeAre: 'Tentang Kami',
  ourDifference: 'Keunggulan Kami',
  featuredCatalog: 'Cuplikan Katalog',
  ourJourney: 'Alur Operasional',
  visionMission: 'Visi & Misi',
  digitalApproach: 'Pendekatan Digital',
  ourCommitment: 'Komitmen & Mutu',
  contactCta: 'Final CTA & Inquiry',
};

function MonitorIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="20" height="14" x="2" y="3" rx="2" />
      <line x1="8" x2="16" y1="21" y2="21" />
      <line x1="12" x2="12" y1="17" y2="21" />
    </svg>
  );
}

function SmartphoneIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="14" height="20" x="5" y="2" rx="2" ry="2" />
      <path d="M12 18h.01" />
    </svg>
  );
}

function ExternalLinkIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

function isSectionKey(tab: StudioTabKey): tab is LandingSectionKey {
  return tab !== 'seoAnnouncement' && tab !== 'siteProfile';
}

function toProfileInput(p: SiteProfileData): UpdateSiteProfileInput {
  return {
    brandName: p.brandName,
    legalName: p.legalName,
    email: p.email,
    phone: p.phone,
    whatsappNumber: p.whatsappNumber,
    address: p.address,
    linkedinUrl: p.linkedinUrl,
  };
}

export function LandingPageStudioClient({
  initialData,
  webBaseUrl,
}: {
  initialData: LandingPageAdminData;
  webBaseUrl: string;
}) {
  const [publishedDoc, setPublishedDoc] = useState<LandingPageDocument>(initialData.published);
  const [doc, setDoc] = useState<LandingPageDocument>(initialData.draft ?? initialData.published);
  const [hasDbDraft, setHasDbDraft] = useState<boolean>(initialData.hasDraft);
  const [isDirtyLocal, setIsDirtyLocal] = useState<boolean>(false);
  const [version, setVersion] = useState<number>(initialData.version);

  const [profile, setProfile] = useState<UpdateSiteProfileInput>(() =>
    toProfileInput(initialData.siteProfile)
  );
  const [savedProfileSnapshot, setSavedProfileSnapshot] = useState<SiteProfileData>(
    initialData.siteProfile
  );

  const [activeTab, setActiveTab] = useState<StudioTabKey>('hero');
  const [editorLocale, setEditorLocale] = useState<EditorLocale>('id');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [fullscreenPreviewOpen, setFullscreenPreviewOpen] = useState<boolean>(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState<boolean>(false);
  const [confirmTranslateOpen, setConfirmTranslateOpen] = useState<boolean>(false);
  const [previewStatus, setPreviewStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [previewReloadKey, setPreviewReloadKey] = useState<number>(0);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [mounted, setMounted] = useState(false);

  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isUploadingSlides, setIsUploadingSlides] = useState(false);

  const [cropRequest, setCropRequest] = useState<CropRequest | null>(null);

  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modalIframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ msg, type });
    toastTimerRef.current = setTimeout(() => setToast(null), 4000);
  }, []);

  const syncFromServer = useCallback((data: LandingPageAdminData) => {
    setPublishedDoc(data.published);
    setDoc(data.draft ?? data.published);
    setHasDbDraft(data.hasDraft);
    setIsDirtyLocal(false);
    setVersion(data.version);
    setProfile(toProfileInput(data.siteProfile));
    setSavedProfileSnapshot(data.siteProfile);
  }, []);

  const liveProfileForPreview: SiteProfileData = useMemo(
    () => ({
      id: 'default',
      ...profile,
      updatedAt: savedProfileSnapshot.updatedAt,
    }),
    [profile, savedProfileSnapshot.updatedAt]
  );

  const pushPreviewMessage = useCallback(
    (scrollToSection = false) => {
      const payload = {
        document: doc,
        siteProfile: liveProfileForPreview,
        activeSection: scrollToSection && isSectionKey(activeTab) ? activeTab : undefined,
      };
      const message = { type: 'LANDING_PAGE_PREVIEW', payload };
      modalIframeRef.current?.contentWindow?.postMessage(message, '*');
    },
    [doc, liveProfileForPreview, activeTab]
  );

  useEffect(() => {
    pushPreviewMessage(false);
  }, [doc, liveProfileForPreview, pushPreviewMessage]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'LANDING_PAGE_PREVIEW_READY') {
        setPreviewStatus('ready');
        pushPreviewMessage(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [pushPreviewMessage]);

  useEffect(() => {
    if (!fullscreenPreviewOpen) return;
    setPreviewStatus('loading');
    const timer = setTimeout(() => {
      setPreviewStatus((curr) => (curr === 'loading' ? 'error' : curr));
    }, 8000);
    return () => clearTimeout(timer);
  }, [editorLocale, previewReloadKey, fullscreenPreviewOpen]);

  useEffect(() => {
    if (!fullscreenPreviewOpen) return;
    const el = stageContainerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      setStageSize({ width: rect.width, height: rect.height });
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [fullscreenPreviewOpen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && fullscreenPreviewOpen) {
        setFullscreenPreviewOpen(false);
        return;
      }
      if (
        (e.key === 'p' || e.key === 'P') &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !confirmDiscardOpen &&
        !confirmTranslateOpen &&
        !cropRequest
      ) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (tag && ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
        if (target?.isContentEditable) return;
        e.preventDefault();
        setFullscreenPreviewOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreenPreviewOpen, confirmDiscardOpen, confirmTranslateOpen, cropRequest]);

  const handleSelectTab = (tab: StudioTabKey) => {
    setActiveTab(tab);
    if (isSectionKey(tab)) {
      const msg = { type: 'LANDING_PAGE_SCROLL_TO', payload: { activeSection: tab } };
      modalIframeRef.current?.contentWindow?.postMessage(msg, '*');
    }
  };

  const handleChangeDoc = useCallback((updater: (prev: LandingPageDocument) => LandingPageDocument) => {
    setDoc(updater);
    setIsDirtyLocal(true);
  }, []);

  const handleMoveSection = (idx: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= doc.sectionsOrder.length) return;
    handleChangeDoc((prev) => {
      const next = [...prev.sectionsOrder];
      const tmp = next[idx];
      next[idx] = next[target];
      next[target] = tmp;
      return { ...prev, sectionsOrder: next };
    });
  };

  const isSectionEnabled = (key: LandingSectionKey): boolean => doc[key].enabled;

  const toggleSectionEnabled = (key: LandingSectionKey) => {
    handleChangeDoc((prev) => ({
      ...prev,
      [key]: { ...prev[key], enabled: !prev[key].enabled },
    }));
  };

  const isSectionModified = (key: LandingSectionKey): boolean => {
    return JSON.stringify(doc[key]) !== JSON.stringify(publishedDoc[key]);
  };

  const hasPendingChanges =
    hasDbDraft || isDirtyLocal || JSON.stringify(doc) !== JSON.stringify(publishedDoc);

  const handleSaveDraft = async (silent = false) => {
    setIsSavingDraft(true);
    try {
      const res = await saveLandingDraftAction(doc);
      if (res.success) {
        syncFromServer(res.data);
        if (!silent) showToast('Draft tersimpan. Halaman live belum berubah sebelum diterbitkan.');
        return true;
      }
      showToast(res.error, 'error');
      return false;
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    try {
      const res = await publishLandingPageAction(doc, version);
      if (res.success) {
        syncFromServer(res.data);
        showToast(`Perubahan berhasil diterbitkan ke web (versi ${res.data.version}).`);
      } else {
        showToast(res.error, 'error');
      }
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDiscardDraft = async () => {
    setIsDiscarding(true);
    try {
      const res = await discardLandingDraftAction();
      if (res.success) {
        syncFromServer(res.data);
        setConfirmDiscardOpen(false);
        showToast('Draft dibatalkan, dikembalikan ke versi live.');
      } else {
        showToast(res.error, 'error');
      }
    } finally {
      setIsDiscarding(false);
    }
  };

  const handleSaveProfile = async () => {
    setIsSavingProfile(true);
    try {
      const res = await updateSiteProfileAction(profile);
      if (res.success) {
        setProfile(toProfileInput(res.siteProfile));
        setSavedProfileSnapshot(res.siteProfile);
        showToast('Kontak & legalitas situs berhasil disimpan.');
      } else {
        showToast(res.error, 'error');
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleOpenPreviewNewTab = async () => {
    const ok = await handleSaveDraft(true);
    if (!ok) return;
    const tokenRes = await createLandingPreviewTokenAction();
    if (!tokenRes.success) {
      showToast(tokenRes.error, 'error');
      return;
    }
    const url = `${webBaseUrl}/${editorLocale}/perusahaan?preview=draft&token=${encodeURIComponent(tokenRes.token)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleUploadMultipleSlides = async (fileList: FileList) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    if (files.length === 1) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (typeof ev.target?.result === 'string') {
          setCropRequest({
            imageUrl: ev.target.result,
            aspectRatio: 16 / 9,
            outputWidth: 1600,
            outputHeight: 900,
            ratioLabel: '16:9',
            title: 'Crop Slide Hero Baru',
            onDone: (uploadedUrl) => {
              handleChangeDoc((prev) => {
                const activeUsed = prev.hero.slides.filter((s) => s.isActive).length;
                const nextOrder = prev.hero.slides.length + 1;
                return {
                  ...prev,
                  hero: {
                    ...prev.hero,
                    slides: [
                      ...prev.hero.slides,
                      {
                        id: `slide-${Date.now().toString(36)}-${nextOrder}`,
                        imageUrl: uploadedUrl,
                        isActive: activeUsed < prev.hero.maxActiveSlides,
                        order: nextOrder,
                      },
                    ],
                  },
                };
              });
              showToast('Slide hero dikompres ke WebP dan ditambahkan ke draft.');
            },
          });
        }
      };
      reader.readAsDataURL(files[0]);
      return;
    }

    setIsUploadingSlides(true);
    try {
      const uploadedUrls: string[] = [];
      for (const f of files) {
        const url = await uploadWebpAsset(f, f.name);
        uploadedUrls.push(url);
      }
      handleChangeDoc((prev) => {
        let activeUsed = prev.hero.slides.filter((s) => s.isActive).length;
        let nextOrder = prev.hero.slides.length;
        const added = uploadedUrls.map((url) => {
          nextOrder += 1;
          const isActive = activeUsed < prev.hero.maxActiveSlides;
          if (isActive) activeUsed += 1;
          return {
            id: `slide-${Date.now().toString(36)}-${nextOrder}`,
            imageUrl: url,
            isActive,
            order: nextOrder,
          };
        });
        return { ...prev, hero: { ...prev.hero, slides: [...prev.hero.slides, ...added] } };
      });
      showToast(`${uploadedUrls.length} slide dikompres ke WebP & ditambahkan ke draft.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal mengunggah slide.', 'error');
    } finally {
      setIsUploadingSlides(false);
    }
  };

  const handleTranslateActiveSection = async () => {
    if (!isSectionKey(activeTab) && activeTab !== 'seoAnnouncement') return;

    setIsTranslating(true);
    try {
      const pairs: Array<{ key: string; text: string }> = [];
      if (activeTab === 'hero') {
        pairs.push(
          { key: 'eyebrow', text: doc.hero.eyebrow.id },
          { key: 'title', text: doc.hero.title.id },
          { key: 'subtitle', text: doc.hero.subtitle.id },
          { key: 'pBtn', text: doc.hero.primaryBtnLabel.id },
          { key: 'sBtn', text: doc.hero.secondaryBtnLabel.id }
        );
      } else if (activeTab === 'whoWeAre') {
        pairs.push(
          { key: 'eyebrow', text: doc.whoWeAre.eyebrow.id },
          { key: 'title', text: doc.whoWeAre.title.id },
          { key: 'imgAlt', text: doc.whoWeAre.imageAlt.id },
          { key: 'imgCap', text: doc.whoWeAre.imageCaption.id }
        );
        doc.whoWeAre.paragraphs.forEach((p, idx) => pairs.push({ key: `p_${idx}`, text: p.id }));
      } else if (activeTab === 'ourDifference') {
        pairs.push(
          { key: 'eyebrow', text: doc.ourDifference.eyebrow.id },
          { key: 'title', text: doc.ourDifference.title.id },
          { key: 'intro', text: doc.ourDifference.intro.id }
        );
        doc.ourDifference.items.forEach((it, idx) => {
          pairs.push({ key: `t_${idx}`, text: it.title.id }, { key: `d_${idx}`, text: it.desc.id });
        });
      } else if (activeTab === 'featuredCatalog') {
        pairs.push(
          { key: 'eyebrow', text: doc.featuredCatalog.eyebrow.id },
          { key: 'title', text: doc.featuredCatalog.title.id },
          { key: 'intro', text: doc.featuredCatalog.intro.id }
        );
      } else if (activeTab === 'ourJourney') {
        pairs.push(
          { key: 'eyebrow', text: doc.ourJourney.eyebrow.id },
          { key: 'title', text: doc.ourJourney.title.id },
          { key: 'intro', text: doc.ourJourney.intro.id }
        );
        doc.ourJourney.steps.forEach((s, idx) => {
          pairs.push({ key: `t_${idx}`, text: s.title.id }, { key: `d_${idx}`, text: s.desc.id });
        });
      } else if (activeTab === 'visionMission') {
        pairs.push(
          { key: 'vTitle', text: doc.visionMission.visionTitle.id },
          { key: 'vQuote', text: doc.visionMission.visionQuote.id }
        );
        doc.visionMission.missions.forEach((m, idx) => pairs.push({ key: `m_${idx}`, text: m.text.id }));
      } else if (activeTab === 'digitalApproach') {
        pairs.push(
          { key: 'eyebrow', text: doc.digitalApproach.eyebrow.id },
          { key: 'title', text: doc.digitalApproach.title.id }
        );
        doc.digitalApproach.bodies.forEach((b, idx) => pairs.push({ key: `b_${idx}`, text: b.id }));
        doc.digitalApproach.cards.forEach((c, idx) => {
          pairs.push({ key: `t_${idx}`, text: c.title.id }, { key: `d_${idx}`, text: c.desc.id });
        });
      } else if (activeTab === 'ourCommitment') {
        pairs.push(
          { key: 'eyebrow', text: doc.ourCommitment.eyebrow.id },
          { key: 'title', text: doc.ourCommitment.title.id },
          { key: 'qLink', text: doc.ourCommitment.qualityLinkLabel.id }
        );
        doc.ourCommitment.pillars.forEach((p, idx) => {
          pairs.push({ key: `t_${idx}`, text: p.title.id }, { key: `d_${idx}`, text: p.desc.id });
        });
      } else if (activeTab === 'contactCta') {
        pairs.push(
          { key: 'eyebrow', text: doc.contactCta.eyebrow.id },
          { key: 'title', text: doc.contactCta.title.id },
          { key: 'desc', text: doc.contactCta.desc.id },
          { key: 'inqTitle', text: doc.contactCta.inquiryTitle.id },
          { key: 'inqIntro', text: doc.contactCta.inquiryIntro.id }
        );
      } else if (activeTab === 'seoAnnouncement') {
        pairs.push(
          { key: 'ann', text: doc.announcement.text.id },
          { key: 'seoT', text: doc.seo.title.id },
          { key: 'seoD', text: doc.seo.description.id }
        );
      }

      const res = await translateTextsAction(pairs);
      if (!res.success) {
        showToast(res.error, 'error');
        return;
      }

      const tr = res.translated;
      handleChangeDoc((prev) => {
        const next = structuredClone(prev);
        if (activeTab === 'hero') {
          next.hero.eyebrow.en = tr.eyebrow || next.hero.eyebrow.en;
          next.hero.title.en = tr.title || next.hero.title.en;
          next.hero.subtitle.en = tr.subtitle || next.hero.subtitle.en;
          next.hero.primaryBtnLabel.en = tr.pBtn || next.hero.primaryBtnLabel.en;
          next.hero.secondaryBtnLabel.en = tr.sBtn || next.hero.secondaryBtnLabel.en;
        } else if (activeTab === 'whoWeAre') {
          next.whoWeAre.eyebrow.en = tr.eyebrow || next.whoWeAre.eyebrow.en;
          next.whoWeAre.title.en = tr.title || next.whoWeAre.title.en;
          next.whoWeAre.imageAlt.en = tr.imgAlt || next.whoWeAre.imageAlt.en;
          next.whoWeAre.imageCaption.en = tr.imgCap || next.whoWeAre.imageCaption.en;
          next.whoWeAre.paragraphs.forEach((p, idx) => {
            p.en = tr[`p_${idx}`] || p.en;
          });
        } else if (activeTab === 'ourDifference') {
          next.ourDifference.eyebrow.en = tr.eyebrow || next.ourDifference.eyebrow.en;
          next.ourDifference.title.en = tr.title || next.ourDifference.title.en;
          next.ourDifference.intro.en = tr.intro || next.ourDifference.intro.en;
          next.ourDifference.items.forEach((it, idx) => {
            it.title.en = tr[`t_${idx}`] || it.title.en;
            it.desc.en = tr[`d_${idx}`] || it.desc.en;
          });
        } else if (activeTab === 'featuredCatalog') {
          next.featuredCatalog.eyebrow.en = tr.eyebrow || next.featuredCatalog.eyebrow.en;
          next.featuredCatalog.title.en = tr.title || next.featuredCatalog.title.en;
          next.featuredCatalog.intro.en = tr.intro || next.featuredCatalog.intro.en;
        } else if (activeTab === 'ourJourney') {
          next.ourJourney.eyebrow.en = tr.eyebrow || next.ourJourney.eyebrow.en;
          next.ourJourney.title.en = tr.title || next.ourJourney.title.en;
          next.ourJourney.intro.en = tr.intro || next.ourJourney.intro.en;
          next.ourJourney.steps.forEach((s, idx) => {
            s.title.en = tr[`t_${idx}`] || s.title.en;
            s.desc.en = tr[`d_${idx}`] || s.desc.en;
          });
        } else if (activeTab === 'visionMission') {
          next.visionMission.visionTitle.en = tr.vTitle || next.visionMission.visionTitle.en;
          next.visionMission.visionQuote.en = tr.vQuote || next.visionMission.visionQuote.en;
          next.visionMission.missions.forEach((m, idx) => {
            m.text.en = tr[`m_${idx}`] || m.text.en;
          });
        } else if (activeTab === 'digitalApproach') {
          next.digitalApproach.eyebrow.en = tr.eyebrow || next.digitalApproach.eyebrow.en;
          next.digitalApproach.title.en = tr.title || next.digitalApproach.title.en;
          next.digitalApproach.bodies.forEach((b, idx) => {
            b.en = tr[`b_${idx}`] || b.en;
          });
          next.digitalApproach.cards.forEach((c, idx) => {
            c.title.en = tr[`t_${idx}`] || c.title.en;
            c.desc.en = tr[`d_${idx}`] || c.desc.en;
          });
        } else if (activeTab === 'ourCommitment') {
          next.ourCommitment.eyebrow.en = tr.eyebrow || next.ourCommitment.eyebrow.en;
          next.ourCommitment.title.en = tr.title || next.ourCommitment.title.en;
          next.ourCommitment.qualityLinkLabel.en = tr.qLink || next.ourCommitment.qualityLinkLabel.en;
          next.ourCommitment.pillars.forEach((p, idx) => {
            p.title.en = tr[`t_${idx}`] || p.title.en;
            p.desc.en = tr[`d_${idx}`] || p.desc.en;
          });
        } else if (activeTab === 'contactCta') {
          next.contactCta.eyebrow.en = tr.eyebrow || next.contactCta.eyebrow.en;
          next.contactCta.title.en = tr.title || next.contactCta.title.en;
          next.contactCta.desc.en = tr.desc || next.contactCta.desc.en;
          next.contactCta.inquiryTitle.en = tr.inqTitle || next.contactCta.inquiryTitle.en;
          next.contactCta.inquiryIntro.en = tr.inqIntro || next.contactCta.inquiryIntro.en;
        } else if (activeTab === 'seoAnnouncement') {
          next.announcement.text.en = tr.ann || next.announcement.text.en;
          next.seo.title.en = tr.seoT || next.seo.title.en;
          next.seo.description.en = tr.seoD || next.seo.description.en;
        }
        return next;
      });
      setEditorLocale('en');
      showToast('Bagian aktif diterjemahkan ke EN (periksa hasil di tab EN).');
    } finally {
      setIsTranslating(false);
    }
  };

  const hasExistingEnInActiveTab = (): boolean => {
    const hasText = (val?: { en?: string }) => Boolean(val?.en && val.en.trim().length > 0);
    if (activeTab === 'hero') {
      return (
        hasText(doc.hero.title) ||
        hasText(doc.hero.subtitle) ||
        hasText(doc.hero.primaryBtnLabel) ||
        hasText(doc.hero.secondaryBtnLabel)
      );
    }
    if (activeTab === 'whoWeAre') {
      return hasText(doc.whoWeAre.title) || doc.whoWeAre.paragraphs.some(hasText);
    }
    if (activeTab === 'ourDifference') {
      return hasText(doc.ourDifference.title) || hasText(doc.ourDifference.intro);
    }
    if (activeTab === 'featuredCatalog') {
      return hasText(doc.featuredCatalog.title) || hasText(doc.featuredCatalog.intro);
    }
    if (activeTab === 'ourJourney') {
      return hasText(doc.ourJourney.title) || hasText(doc.ourJourney.intro);
    }
    if (activeTab === 'visionMission') {
      return hasText(doc.visionMission.visionTitle) || hasText(doc.visionMission.visionQuote);
    }
    if (activeTab === 'digitalApproach') {
      return hasText(doc.digitalApproach.title) || doc.digitalApproach.bodies.some(hasText);
    }
    if (activeTab === 'ourCommitment') {
      return hasText(doc.ourCommitment.title) || hasText(doc.ourCommitment.qualityLinkLabel);
    }
    if (activeTab === 'contactCta') {
      return hasText(doc.contactCta.title) || hasText(doc.contactCta.desc);
    }
    if (activeTab === 'seoAnnouncement') {
      return hasText(doc.announcement.text) || hasText(doc.seo.title) || hasText(doc.seo.description);
    }
    return false;
  };

  const handleRequestTranslate = () => {
    if (hasExistingEnInActiveTab()) {
      setConfirmTranslateOpen(true);
      return;
    }
    void handleTranslateActiveSection();
  };

  const basePreviewWidth = previewViewport === 'desktop' ? 1440 : 390;
  const basePreviewHeight = previewViewport === 'desktop' ? 810 : 844;
  const previewScale =
    stageSize.width > 0 && stageSize.height > 0
      ? Math.max(
          0.25,
          Math.min((stageSize.width - 32) / basePreviewWidth, (stageSize.height - 32) / basePreviewHeight, 1)
        )
      : 1;
  const scaledFrameWidth = Math.round(basePreviewWidth * previewScale);
  const scaledFrameHeight = Math.round(basePreviewHeight * previewScale);

  return (
    <div className="-m-4 sm:-m-6 md:-m-8 flex flex-col min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] lg:overflow-hidden bg-slate-50">
      {/* Toast */}
      {toast && (
        <div className="fixed top-5 right-5 z-[9999] max-w-[calc(100vw-2.5rem)]">
          <div
            role="status"
            className={`flex items-center gap-2.5 px-4 py-3 rounded-[8px] shadow-lg border text-sm font-medium ${
              toast.type === 'success'
                ? 'bg-slate-900 text-white border-[var(--ocean-500)]/50'
                : 'bg-red-950 text-red-100 border-red-800'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckIcon size={18} className="text-emerald-400 shrink-0" />
            ) : (
              <AlertCircleIcon size={18} className="text-red-400 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        </div>
      )}

      {/* Multi-ratio Crop Modal */}
      <BannerCropModal
        isOpen={Boolean(cropRequest)}
        imageUrl={cropRequest?.imageUrl ?? ''}
        aspectRatio={cropRequest?.aspectRatio}
        outputWidth={cropRequest?.outputWidth}
        outputHeight={cropRequest?.outputHeight}
        ratioLabel={cropRequest?.ratioLabel}
        title={cropRequest?.title}
        onClose={() => setCropRequest(null)}
        onApplyCrop={async ({ blob }) => {
          if (!cropRequest) return;
          try {
            const uploadedUrl = await uploadWebpAsset(blob, 'landing-crop');
            cropRequest.onDone(uploadedUrl);
            showToast('Gambar berhasil dipotong, dikompres ke WebP, dan masuk draft.');
          } catch (err: unknown) {
            showToast(err instanceof Error ? err.message : 'Gagal mengunggah hasil crop.', 'error');
          } finally {
            setCropRequest(null);
          }
        }}
      />

      {/* Discard Confirmation Dialog */}
      <Dialog open={confirmDiscardOpen} onOpenChange={setConfirmDiscardOpen}>
        <DialogContent className="max-w-md p-6 rounded-[12px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Reset Draft ke Versi Live?</DialogTitle>
            <DialogDescription className="text-xs text-slate-600 mt-1">
              Seluruh perubahan yang belum diterbitkan akan dibatalkan dan kembali mengikuti tampilan web yang sedang aktif.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button type="button" variant="outline" size="sm" className="rounded-[8px]" onClick={() => setConfirmDiscardOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isDiscarding}
              onClick={handleDiscardDraft}
              className="rounded-[8px] bg-rose-600 hover:bg-rose-700 text-white"
            >
              {isDiscarding ? 'Mereset...' : 'Ya, Reset Draft'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Overwrite EN Translation Confirmation Dialog */}
      <Dialog open={confirmTranslateOpen} onOpenChange={setConfirmTranslateOpen}>
        <DialogContent className="max-w-md p-6 rounded-[12px]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-slate-900">Timpa Teks EN pada Bagian Ini?</DialogTitle>
            <DialogDescription className="text-xs text-slate-600 mt-1">
              Teks berbahasa Inggris (EN) pada bagian yang sedang dipilih sudah terisi. Terjemahan otomatis akan mengganti isi kolom EN saat ini dengan hasil terjemahan terbaru dari kolom ID.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4 gap-2">
            <Button type="button" variant="outline" size="sm" className="rounded-[8px]" onClick={() => setConfirmTranslateOpen(false)}>
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isTranslating}
              onClick={() => {
                setConfirmTranslateOpen(false);
                void handleTranslateActiveSection();
              }}
              className="rounded-[8px] bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white"
            >
              {isTranslating ? 'Menerjemahkan...' : 'Ya, Terjemahkan & Timpa'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Stage Preview 16:9 (Desktop 1440x810 Scaled) & Mobile (390x844) */}
      {fullscreenPreviewOpen &&
        mounted &&
        createPortal(
          <div className="fixed inset-0 z-[9998] flex flex-col bg-slate-950" role="dialog" aria-modal="true" aria-label="Stage Preview Landing Page">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 shrink-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-sm font-bold text-slate-900">Preview Web</span>
                <Badge className={hasPendingChanges ? 'rounded-[4px] bg-amber-50 text-amber-800 border-amber-200 text-xs' : 'rounded-[4px] bg-emerald-50 text-emerald-800 border-emerald-200 text-xs'}>
                  {hasPendingChanges ? 'Draft Belum Terbit' : 'Sesuai Versi Live'}
                </Badge>
                <span className="hidden md:inline-flex items-center rounded-[4px] border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 tabular-nums">
                  {basePreviewWidth}×{basePreviewHeight} {previewViewport === 'desktop' ? '(16:9)' : ''} · {Math.round(previewScale * 100)}%
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Lompat ke bagian halaman"
                  value={isSectionKey(activeTab) ? activeTab : 'hero'}
                  onChange={(e) => handleSelectTab(e.target.value as LandingSectionKey)}
                  className="h-9 rounded-[8px] border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
                >
                  {doc.sectionsOrder.map((key, idx) => (
                    <option key={key} value={key}>
                      {idx + 1}. {SECTION_LABELS[key]}
                    </option>
                  ))}
                </select>

                <SegmentedControl
                  size="sm"
                  ariaLabel="Viewport preview penuh"
                  value={previewViewport}
                  onChange={setPreviewViewport}
                  options={[
                    { value: 'desktop', label: <><MonitorIcon /> Desktop 16:9</> },
                    { value: 'mobile', label: <><SmartphoneIcon /> 390px</> },
                  ]}
                />

                <SegmentedControl
                  size="sm"
                  ariaLabel="Bahasa preview penuh"
                  value={editorLocale}
                  onChange={setEditorLocale}
                  options={[
                    { value: 'id', label: 'ID' },
                    { value: 'en', label: 'EN' },
                  ]}
                />

                <Button type="button" variant="outline" size="sm" onClick={handleOpenPreviewNewTab} className="h-9 rounded-[8px] gap-1.5 text-xs">
                  <ExternalLinkIcon /> Tab Baru
                </Button>

                <Button
                  type="button"
                  size="sm"
                  disabled={isPublishing}
                  onClick={handlePublish}
                  className="h-9 rounded-[8px] bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-semibold"
                >
                  {isPublishing ? 'Menerbitkan...' : 'Terbitkan'}
                </Button>

                <button
                  type="button"
                  onClick={() => setFullscreenPreviewOpen(false)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
                  aria-label="Tutup preview (Esc)"
                  title="Tutup preview (Esc)"
                >
                  <CloseIcon size={15} />
                  <span className="hidden sm:inline">Tutup</span>
                </button>
              </div>
            </div>

            <div
              ref={stageContainerRef}
              className="relative flex-1 overflow-hidden bg-slate-900 flex items-center justify-center p-4"
            >
              <div
                style={{ width: scaledFrameWidth, height: scaledFrameHeight }}
                className="relative rounded-[12px] border border-slate-700 bg-white overflow-hidden shadow-2xl shrink-0"
              >
                <div
                  style={{
                    width: basePreviewWidth,
                    height: basePreviewHeight,
                    transform: `scale(${previewScale})`,
                    transformOrigin: 'top left',
                  }}
                  className="bg-white"
                >
                  <iframe
                    ref={modalIframeRef}
                    key={`modal-${editorLocale}-${previewReloadKey}`}
                    src={`${webBaseUrl}/${editorLocale}/perusahaan?preview=1`}
                    title="Preview Landing Page 16:9"
                    onLoad={() => {
                      setPreviewStatus('ready');
                      pushPreviewMessage(true);
                    }}
                    onError={() => setPreviewStatus('error')}
                    className="h-full w-full border-0 bg-white"
                  />
                </div>

                {previewStatus !== 'ready' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white/95 p-6 text-center">
                    {previewStatus === 'loading' ? (
                      <p className="text-sm font-medium text-slate-700">Memuat pratinjau halaman...</p>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-slate-900">Pratinjau tidak merespons</p>
                        <p className="text-xs text-slate-600 max-w-xs">
                          Pastikan aplikasi web publik berjalan di {webBaseUrl}, atau buka pratinjau di tab baru.
                        </p>
                        <div className="flex items-center gap-2">
                          <Button type="button" variant="outline" size="sm" className="rounded-[8px]" onClick={() => setPreviewReloadKey((k) => k + 1)}>
                            Muat Ulang
                          </Button>
                          <Button type="button" size="sm" className="rounded-[8px] bg-[var(--ocean-600)] text-white" onClick={handleOpenPreviewNewTab}>
                            Buka Tab Baru
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Top Solid Studio Action Bar */}
      <div className="shrink-0 border-b border-slate-200 bg-white px-4 sm:px-6 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Landing Page Studio
            </h1>
            <Badge variant="outline" className="rounded-[4px] text-xs font-semibold tabular-nums bg-slate-50 text-slate-700 border-slate-300">
              v{version}
            </Badge>
            {hasPendingChanges ? (
              <Badge className="rounded-[4px] bg-amber-50 text-amber-800 border-amber-200 text-xs font-semibold">
                Draft Belum Terbit
              </Badge>
            ) : (
              <Badge className="rounded-[4px] bg-emerald-50 text-emerald-800 border-emerald-200 text-xs font-semibold">
                Sesuai Live
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-600 mt-0.5">
            Atur urutan, visibilitas, teks ID/EN, foto, dan kontak situs halaman perusahaan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <SegmentedControl
            ariaLabel="Bahasa editor"
            value={editorLocale}
            onChange={setEditorLocale}
            options={[
              { value: 'id', label: 'ID' },
              { value: 'en', label: 'EN' },
            ]}
          />

          {activeTab !== 'siteProfile' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isTranslating}
              onClick={handleRequestTranslate}
              className="h-9 px-3 rounded-[8px] text-xs font-semibold bg-white"
            >
              {isTranslating ? 'Menerjemahkan...' : 'Terjemahkan ID → EN'}
            </Button>
          )}

          {hasPendingChanges && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmDiscardOpen(true)}
              className="h-9 px-3 rounded-[8px] text-xs font-semibold border-rose-200 text-rose-700 hover:bg-rose-50 bg-white"
            >
              Reset Draft
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFullscreenPreviewOpen(true)}
            title="Buka Preview Web 16:9 (Tekan P)"
            className="h-9 px-3 rounded-[8px] text-xs font-semibold bg-white gap-1.5"
          >
            <EyeIcon size={14} />
            <span>Preview 16:9</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSavingDraft}
            onClick={() => handleSaveDraft(false)}
            className="h-9 px-3.5 rounded-[8px] text-xs font-semibold bg-white"
          >
            {isSavingDraft ? 'Menyimpan...' : 'Simpan Draft'}
          </Button>

          <Button
            type="button"
            size="sm"
            disabled={isPublishing}
            onClick={handlePublish}
            className="h-9 px-4 bg-[var(--ocean-600)] hover:bg-[var(--ocean-700)] text-white text-xs font-semibold rounded-[8px]"
          >
            {isPublishing ? 'Menerbitkan...' : 'Terbitkan ke Web'}
          </Button>
        </div>
      </div>

      {/* Main 2-Panel Spacious Studio Workspace */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-5 p-4 sm:p-6 overflow-visible lg:overflow-hidden">
        {/* Panel 1: Left Section Outline & Ordering */}
        <aside className="w-full lg:w-[280px] shrink-0 rounded-[12px] border border-slate-200 bg-white p-3.5 space-y-3 shadow-xs lg:h-full lg:overflow-y-auto">
          <div>
            <h2 className="px-1 text-xs font-bold text-slate-900">
              Bagian Halaman
            </h2>
            <p className="px-1 text-xs text-slate-600 mt-0.5">
              Pilih untuk edit, geser urutan, atau sembunyikan.
            </p>
          </div>

          <div className="space-y-2">
            {doc.sectionsOrder.map((key, idx) => {
              const active = activeTab === key;
              const enabled = isSectionEnabled(key);
              const dirty = isSectionModified(key);
              return (
                <div
                  key={key}
                  className={`rounded-[8px] border px-2.5 py-2 transition-colors ${
                    active
                      ? 'border-[var(--ocean-600)] bg-[var(--ocean-50)]/70'
                      : enabled
                      ? 'border-slate-200 bg-white hover:bg-slate-50'
                      : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSelectTab(key)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left py-1 rounded-[4px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
                    >
                      <span className="text-xs font-semibold tabular-nums text-slate-600 w-4 shrink-0">
                        {idx + 1}.
                      </span>
                      <span
                        className={`text-xs font-semibold truncate ${
                          enabled ? 'text-slate-900' : 'text-slate-500'
                        }`}
                      >
                        {SECTION_LABELS[key]}
                      </span>
                      {dirty && <span className="h-2 w-2 rounded-full bg-amber-600 shrink-0" title="Ada perubahan" />}
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveSection(idx, 'up')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-slate-600 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
                        aria-label={`Naikkan ${SECTION_LABELS[key]}`}
                      >
                        <ArrowUpIcon size={14} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === doc.sectionsOrder.length - 1}
                        onClick={() => handleMoveSection(idx, 'down')}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-slate-600 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)]"
                        aria-label={`Turunkan ${SECTION_LABELS[key]}`}
                      >
                        <ArrowDownIcon size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1 pl-6 flex items-center justify-between">
                    <ToggleSwitch
                      id={`outline-toggle-${key}`}
                      compact
                      checked={enabled}
                      onChange={() => toggleSectionEnabled(key)}
                      activeLabel="Tampil"
                      inactiveLabel="Sembunyi"
                      ariaLabel={`${enabled ? 'Sembunyikan' : 'Tampilkan'} ${SECTION_LABELS[key]}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-2">
            <h2 className="px-1 text-xs font-bold text-slate-900">
              Pengaturan Situs
            </h2>
            <button
              type="button"
              onClick={() => handleSelectTab('seoAnnouncement')}
              className={`w-full rounded-[8px] border px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)] ${
                activeTab === 'seoAnnouncement'
                  ? 'border-[var(--ocean-600)] bg-[var(--ocean-50)]/70 text-[var(--ocean-800)]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Announcement Bar &amp; SEO
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('siteProfile')}
              className={`w-full rounded-[8px] border px-3 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ocean-600)] ${
                activeTab === 'siteProfile'
                  ? 'border-[var(--ocean-600)] bg-[var(--ocean-50)]/70 text-[var(--ocean-800)]'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Kontak &amp; Legalitas Situs
            </button>
          </div>
        </aside>

        {/* Panel 2: Full-Width Spacious Editor */}
        <div className="flex-1 min-w-0 w-full lg:h-full lg:overflow-y-auto pb-6">
          <div className="w-full">
            <ActiveSectionEditor
              activeTab={activeTab}
              doc={doc}
              locale={editorLocale}
              onChangeDoc={handleChangeDoc}
              onRequestCrop={setCropRequest}
              onUploadMultipleSlides={handleUploadMultipleSlides}
              isUploadingSlides={isUploadingSlides}
              profile={profile}
              onChangeProfile={setProfile}
              onSaveProfile={handleSaveProfile}
              isSavingProfile={isSavingProfile}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
