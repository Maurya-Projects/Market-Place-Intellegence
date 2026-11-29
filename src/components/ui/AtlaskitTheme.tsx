'use client';

import { useEffect } from 'react';
import { setGlobalTheme } from '@atlaskit/tokens/set-global-theme';

/** Boots Atlaskit design tokens once on the client. */
export function AtlaskitTheme() {
  useEffect(() => {
    void setGlobalTheme({ colorMode: 'light', typography: 'typography', spacing: 'spacing' });
  }, []);
  return null;
}
