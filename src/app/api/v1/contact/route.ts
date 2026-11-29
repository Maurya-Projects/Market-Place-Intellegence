import { NextRequest, NextResponse } from 'next/server';
import { sendContactNotificationEmail } from '@/lib/mailer';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, email, phone, subject, message } = body;

    // Validation
    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { error: { message: 'Name is required' } },
        { status: 400 }
      );
    }

    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return NextResponse.json(
        { error: { message: 'A valid email address is required' } },
        { status: 400 }
      );
    }

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json(
        { error: { message: 'Message content is required' } },
        { status: 400 }
      );
    }

    const ip = req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || undefined;
    const userAgent = req.headers.get('user-agent') || undefined;

    const result = await sendContactNotificationEmail({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? String(phone).trim() : undefined,
      subject: subject ? String(subject).trim() : 'General Inquiry',
      message: message.trim(),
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
    console.error('Contact form submission error:', error);
    return NextResponse.json(
      { error: { message: error.message || 'Failed to submit contact message' } },
      { status: 500 }
    );
  }
}
