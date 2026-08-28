export async function onRequestPost(context) {
  const { request, env } = context;

  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const data = await request.json();
    const formName = data['form-name'] || 'unknown';

    // Build email body
    const rows = Object.entries(data)
      .filter(([k]) => k !== 'form-name')
      .map(([k, v]) => `<tr><td style="padding:6px 12px;color:#6b7280;font-weight:600;">${k}</td><td style="padding:6px 12px;color:#111;">${v || '-'}</td></tr>`)
      .join('');

    const html = `
      <div style="font-family:sans-serif;max-width:560px;margin:0 auto;">
        <h2 style="margin-bottom:16px;">New ${formName} from atechoutlet.com</h2>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">${rows}</table>
      </div>`;

    // Send via Resend
    if (!env.RESEND_API_KEY) {
      console.error('contact: RESEND_API_KEY is not set, cannot send');
      return new Response(JSON.stringify({ error: 'Email is not configured' }), { status: 500, headers });
    }

    const send = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'aTech <noreply@atechoutlet.com>',
        to: ['atechsourcing@outlook.com'],
        subject: `New ${formName} — atechoutlet.com`,
        html,
      }),
    });

    if (!send.ok) {
      const detail = await send.text();
      console.error(`contact: Resend rejected the send (${send.status}): ${detail}`);
      return new Response(JSON.stringify({ error: 'Could not send message' }), { status: 502, headers });
    }

    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), { status: 500, headers });
  }
}

export async function onRequestOptions() {
  return new Response('', {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
