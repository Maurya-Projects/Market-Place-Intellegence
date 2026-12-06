'use client';

import { useEffect } from 'react';
import { setGlobalTheme } from '@atlaskit/tokens/set-global-theme';
import { useTheme } from '@/components/theme/ThemeProvider';

/** Boots Atlaskit design tokens from the app theme context. */
export function AtlaskitTheme() {
  const { theme } = useTheme();

  useEffect(() => {
    void setGlobalTheme({
      colorMode: theme,
      typography: 'typography',
      spacing: 'spacing',
    });
  }, [theme]);

  return null;
}
