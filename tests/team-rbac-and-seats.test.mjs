import test from 'node:test';
import assert from 'node:assert/strict';
import { hasPermission, normalizeRole, ROLE_METADATA } from '../src/lib/permissions.ts';

test('RBAC role normalization maps legacy and current roles correctly', () => {
  assert.equal(normalizeRole('owner'), 'owner');
  assert.equal(normalizeRole('admin'), 'admin');
  assert.equal(normalizeRole('platform_admin'), 'admin');
  assert.equal(normalizeRole('editor'), 'editor');
  assert.equal(normalizeRole('analyst'), 'editor');
  assert.equal(normalizeRole('viewer'), 'viewer');
  assert.equal(normalizeRole('reviewer'), 'viewer');
});

test('RBAC permissions hierarchy enforces role capabilities', () => {
  // 1. Admin capabilities
  assert.equal(hasPermission('admin', 'manage_team'), true);
  assert.equal(hasPermission('admin', 'manage_billing'), true);
  assert.equal(hasPermission('admin', 'edit_catalog'), true);
  assert.equal(hasPermission('admin', 'run_scrapes'), true);
  assert.equal(hasPermission('admin', 'view_intelligence'), true);

  // 2. Editor capabilities (Can add/edit catalog & scrape, cannot manage team or billing)
  assert.equal(hasPermission('editor', 'manage_team'), false);
  assert.equal(hasPermission('editor', 'manage_billing'), false);
  assert.equal(hasPermission('editor', 'manage_workspace'), false);
  assert.equal(hasPermission('editor', 'edit_catalog'), true);
  assert.equal(hasPermission('editor', 'run_scrapes'), true);
  assert.equal(hasPermission('editor', 'view_intelligence'), true);
  assert.equal(hasPermission('editor', 'export_data'), true);

  // 3. Reviewer (Viewer) capabilities (Read-only view of matrix & reports, no edits or scraping)
  assert.equal(hasPermission('viewer', 'manage_team'), false);
  assert.equal(hasPermission('viewer', 'manage_billing'), false);
  assert.equal(hasPermission('viewer', 'edit_catalog'), false);
  assert.equal(hasPermission('viewer', 'run_scrapes'), false);
  assert.equal(hasPermission('viewer', 'view_intelligence'), true);
  assert.equal(hasPermission('viewer', 'export_data'), true);
});

test('ROLE_METADATA exports UI labels and descriptions for all 4 roles', () => {
  assert.ok(ROLE_METADATA.owner);
  assert.ok(ROLE_METADATA.admin);
  assert.ok(ROLE_METADATA.editor);
  assert.ok(ROLE_METADATA.viewer);

  assert.equal(ROLE_METADATA.admin.label, 'Admin');
  assert.equal(ROLE_METADATA.editor.label, 'Editor');
  assert.equal(ROLE_METADATA.viewer.label, 'Reviewer');
});
