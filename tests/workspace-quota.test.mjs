import test from 'node:test';
import assert from 'node:assert/strict';
import { workspaceCreateLimit, workspaceRoleLabel } from '../src/lib/workspace-quota.ts';

test('free plan cannot create a second owned workspace', () => {
  assert.deepEqual(workspaceCreateLimit({ ownedCount: 0, isMonthlyPlan: false }), {
    limit: 1,
    canCreate: true,
    isFree: true,
  });
  assert.deepEqual(workspaceCreateLimit({ ownedCount: 1, isMonthlyPlan: false }), {
    limit: 1,
    canCreate: false,
    isFree: true,
  });
});

test('upgraded monthly plan can create another workspace within plan cap', () => {
  const growth = workspaceCreateLimit({
    ownedCount: 1,
    isMonthlyPlan: true,
    planName: 'Growth',
  });
  assert.equal(growth.isFree, false);
  assert.equal(growth.canCreate, true);
  assert.ok(growth.limit >= 2);
});

test('starter monthly still caps at one workspace', () => {
  const starter = workspaceCreateLimit({
    ownedCount: 1,
    isMonthlyPlan: true,
    planName: 'Starter',
  });
  assert.equal(starter.limit, 1);
  assert.equal(starter.canCreate, false);
});

test('platform admin is not capped', () => {
  const admin = workspaceCreateLimit({
    ownedCount: 9,
    isMonthlyPlan: false,
    isPlatformAdmin: true,
  });
  assert.equal(admin.canCreate, true);
});

test('workspaceRoleLabel maps membership roles for the switcher', () => {
  assert.equal(workspaceRoleLabel('owner'), 'Owner');
  assert.equal(workspaceRoleLabel('admin'), 'Admin');
  assert.equal(workspaceRoleLabel('editor'), 'Editor');
  assert.equal(workspaceRoleLabel('viewer'), 'Reviewer');
});
