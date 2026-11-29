/** @type {import('next').NextConfig} */
const nextConfig = {
  // Atlaskit ships ESM + compiled CSS that Next must transpile.
  transpilePackages: [
    '@atlaskit/analytics-next',
    '@atlaskit/blanket',
    '@atlaskit/button',
    '@atlaskit/css',
    '@atlaskit/ds-lib',
    '@atlaskit/dynamic-table',
    '@atlaskit/focus-ring',
    '@atlaskit/icon',
    '@atlaskit/layering',
    '@atlaskit/lozenge',
    '@atlaskit/modal-dialog',
    '@atlaskit/motion',
    '@atlaskit/pagination',
    '@atlaskit/platform-feature-flags',
    '@atlaskit/portal',
    '@atlaskit/primitives',
    '@atlaskit/select',
    '@atlaskit/react-select',
    '@atlaskit/dropdown-menu',
    '@atlaskit/menu',
    '@atlaskit/spinner',
    '@atlaskit/theme',
    '@atlaskit/tokens',
    '@atlaskit/tooltip',
    '@atlaskit/visually-hidden',
    '@compiled/react',
  ],
};

export default nextConfig;
