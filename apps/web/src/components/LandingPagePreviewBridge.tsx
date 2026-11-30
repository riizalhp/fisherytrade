'use client';

import React, { useEffect, useState } from 'react';
import type { LandingPageDocument, LandingSectionKey, SiteProfileData } from '@fisherytrade/api';
import { LANDING_SECTION_ANCHORS, LandingPageView, type LandingPageViewProps } from './LandingPageView';

interface PreviewMessage {
  type?: string;
  payload?: {
    document?: LandingPageDocument;
    siteProfile?: SiteProfileData;
    activeSection?: LandingSectionKey;
  };
}

export function LandingPagePreviewBridge(props: LandingPageViewProps) {
  const [doc, setDoc] = useState<LandingPageDocument>(props.doc);
  const [profile, setProfile] = useState<SiteProfileData>(props.profile);

  useEffect(() => {
    setDoc(props.doc);
  }, [props.doc]);

  useEffect(() => {
    setProfile(props.profile);
  }, [props.profile]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent<PreviewMessage>) => {
      if (window.parent && event.source !== window.parent) return;

      if (event.data?.type === 'LANDING_PAGE_PREVIEW' && event.data?.payload) {
        const { document: nextDoc, siteProfile: nextProfile, activeSection } = event.data.payload;
        if (nextDoc) setDoc(nextDoc);
        if (nextProfile) setProfile(nextProfile);
        if (activeSection && LANDING_SECTION_ANCHORS[activeSection]) {
          const el = document.getElementById(LANDING_SECTION_ANCHORS[activeSection]);
          el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }

      if (event.data?.type === 'LANDING_PAGE_SCROLL_TO' && event.data?.payload?.activeSection) {
        const anchor = LANDING_SECTION_ANCHORS[event.data.payload.activeSection];
        if (anchor) {
          document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    };

    window.addEventListener('message', handleMessage);
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type: 'LANDING_PAGE_PREVIEW_READY' }, '*');
    }

    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return <LandingPageView {...props} doc={doc} profile={profile} isPreview={true} />;
}
