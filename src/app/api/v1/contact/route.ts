import { NextRequest, NextResponse } from 'next/server';
import { sendContactNotificationEmail } from '@/lib/mailer';
import { parseJsonBody, ValidationError, validationErrorResponse, contactBodySchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const { name, email, phone, subject, message } = await parseJsonBody(req, contactBodySchema);

    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
    const userAgent = req.headers.get('user-agent') || undefined;

    const result = await sendContactNotificationEmail({
      name,
      email,
      phone,
      subject: subject || 'General Inquiry',
      message,
      ip: ip ? ip.split(',')[0].trim() : undefined,
      userAgent,
    });

    return NextResponse.json({
      data: {
        success: true,
        message: 'Thank you for contacting MarketPulse AI. Your message has been routed to our team and we will respond within 24 hours.',
        recipient: result.recipient,
        emailSent: result.emailSent,
      },
      meta: { requestId: crypto.randomUUID() },
    });
  } catch (error: any) {
    if (error instanceof ValidationError) return validationErrorResponse(error);
    console.error('Contact form submission error:', error);
    return NextResponse.json(
      { error: { message: error.message || 'Failed to submit contact message' } },
      { status: 500 }
    );
  }
}
