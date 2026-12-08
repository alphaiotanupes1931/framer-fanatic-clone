import * as React from 'react'
import { render } from '@react-email/render'
import { template } from '@/lib/email-templates/admin-broadcast'
import { withBrandedUnsubscribeHtml, withBrandedUnsubscribeText } from '@/lib/branded-unsubscribe'
import { sendViaResend } from '@/lib/resend.server'

function generateToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** Admin announcements use the dedicated marketing sender, not the app-email queue. */
export async function sendAdminBroadcast(args: {
  recipientEmail: string
  subject: string
  message: string
  idempotencyKey: string
}): Promise<{ sent: boolean; reason?: string }> {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server')
  const recipient = args.recipientEmail.trim().toLowerCase()

  const { data: suppressed, error: suppressionError } = await supabaseAdmin
    .from('suppressed_emails')
    .select('id')
    .eq('email', recipient)
    .maybeSingle()
  if (suppressionError) return { sent: false, reason: 'Could not check email preferences' }
  if (suppressed) return { sent: false, reason: 'Recipient has unsubscribed or blocked emails' }

  let unsubscribeToken: string
  const { data: existing } = await supabaseAdmin
    .from('email_unsubscribe_tokens')
    .select('token, used_at')
    .eq('email', recipient)
    .maybeSingle()
  if (existing && !existing.used_at) {
    unsubscribeToken = existing.token
  } else if (!existing) {
    const fresh = generateToken()
    await supabaseAdmin
      .from('email_unsubscribe_tokens')
      .upsert({ token: fresh, email: recipient }, { onConflict: 'email', ignoreDuplicates: true })
    const { data: stored } = await supabaseAdmin
      .from('email_unsubscribe_tokens')
      .select('token')
      .eq('email', recipient)
      .maybeSingle()
    if (!stored) return { sent: false, reason: 'Could not prepare the unsubscribe link' }
    unsubscribeToken = stored.token
  } else {
    return { sent: false, reason: 'Recipient has unsubscribed or blocked emails' }
  }

  const messageId = crypto.randomUUID()
  const data = { subject: args.subject, message: args.message }
  const element = React.createElement(template.component, data)
  const html = withBrandedUnsubscribeHtml(await render(element), unsubscribeToken)
  const text = withBrandedUnsubscribeText(await render(element, { plainText: true }), unsubscribeToken)

  await supabaseAdmin.from('email_send_log').insert({
    message_id: messageId,
    template_name: 'admin-broadcast',
    recipient_email: recipient,
    status: 'pending',
  })

  try {
    await sendViaResend({
      to: recipient,
      subject: args.subject,
      html,
      text,
      idempotencyKey: args.idempotencyKey,
    })
  } catch (error) {
    console.error('Admin broadcast delivery failed', error instanceof Error ? error.message : 'Unknown provider error')
    await supabaseAdmin.from('email_send_log').insert({
      message_id: messageId,
      template_name: 'admin-broadcast',
      recipient_email: recipient,
      status: 'failed',
      error_message: 'The email provider did not accept the message',
    })
    return { sent: false, reason: 'The email provider did not accept the message' }
  }

  await supabaseAdmin.from('email_send_log').insert({
    message_id: messageId,
    template_name: 'admin-broadcast',
    recipient_email: recipient,
    status: 'sent',
  })
  return { sent: true }
}
