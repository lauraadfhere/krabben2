'use client';

import {useEffect} from 'react';
import {sendCatalogEvent} from '@/components/catalog-events';

export function GuideViewTracker({id}: {id: string}) {
  useEffect(() => {
    void sendCatalogEvent({type: 'guide_view', id});
  }, [id]);
  return null;
}
