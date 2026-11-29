import test from 'node:test';
import assert from 'node:assert/strict';
import { sendContactNotificationEmail } from '../src/lib/mailer.ts';
import { prisma } from '../src/lib/prisma.ts';

test('Contact Us Mailer & Form Notification Suite', async (t) => {
  await t.test('1. sendContactNotificationEmail targets abhishekmauryareck@gmail.com and logs audit trail', async () => {
    const contactData = {
      name: 'Aditi Verma',
      email: 'aditi@d2cbrand.in',
      phone: '+91 9876543210',
      subject: 'Custom Volume / Enterprise Inquiry',
      message: 'Looking to monitor 5,000 Amazon India ASINs daily with pincode logistics simulation.',
      ip: '103.21.244.1',
      userAgent: 'Mozilla/5.0 Test Suite',
    };

    const result = await sendContactNotificationEmail(contactData);
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.recipient, 'abhishekmauryareck@gmail.com');

    // Verify audit log entry was created
    const audit = await prisma.auditLog.findFirst({
      where: {
        action: 'CONTACT_FORM_SUBMISSION',
        resourceId: 'aditi@d2cbrand.in',
      },
      orderBy: { createdAt: 'desc' },
    });

    assert.ok(audit, 'Audit log must record contact submission');
    assert.strictEqual(audit.actorType, 'contact_form_lead');
    assert.ok(audit.beforeJson.includes('abhishekmauryareck@gmail.com'));
    assert.ok(audit.afterJson.includes('Looking to monitor 5,000 Amazon India ASINs'));
  });
});
