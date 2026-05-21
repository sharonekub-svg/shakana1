import { json, errorJson } from '../_shared/json.ts';
import { corsHeadersFor } from '../_shared/cors.ts';
import { admin, httpError } from '../_shared/supabaseAdmin.ts';

Deno.serve(async (req) => {
  const corsHeaders = corsHeadersFor(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'GET') {
    return new Response(JSON.stringify({ error: 'method_not_allowed' }), {
      status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get('token');
    if (!token) throw httpError(400, 'missing_token');

    const { data: invite, error: invErr } = await admin
      .from('invites')
      .select('order_id, expires_at, revoked_at, uses_count, max_uses')
      .eq('token', token)
      .maybeSingle();
    if (invErr) throw invErr;
    if (!invite) throw httpError(404, 'invite_not_found');

    const isExpired = new Date(invite.expires_at) < new Date();
    const isRevoked = !!invite.revoked_at;
    const isExhausted = invite.uses_count >= invite.max_uses;

    const { data: order, error: orderErr } = await admin
      .from('orders')
      .select('id, product_title, product_image, product_price_agorot, store_label, estimated_shipping_agorot, free_shipping_threshold_agorot, closes_at, status, max_participants, creator_id')
      .eq('id', invite.order_id)
      .maybeSingle();
    if (orderErr) throw orderErr;
    if (!order) throw httpError(404, 'order_not_found');

    const isClosed =
      !['open', 'paying'].includes(order.status) || isExpired || isRevoked || isExhausted;

    const { data: participants } = await admin
      .from('participants')
      .select('user_id')
      .eq('order_id', order.id);

    const participantUserIds = (participants ?? []).map((p: { user_id: string }) => p.user_id);
    const allUserIds = Array.from(new Set([order.creator_id, ...participantUserIds]));

    const { data: profiles } = await admin
      .from('profiles')
      .select('id, first_name, last_name, city')
      .in('id', allUserIds);

    const profileMap = new Map((profiles ?? []).map((p: { id: string; first_name: string; last_name: string; city: string }) => [p.id, p]));

    const founderProfile = profileMap.get(order.creator_id);
    const founder = founderProfile
      ? { name: `${founderProfile.first_name ?? ''} ${founderProfile.last_name ?? ''}`.trim(), city: founderProfile.city ?? '' }
      : null;

    const participantDetails = participantUserIds.map((uid: string) => {
      const p = profileMap.get(uid);
      return p
        ? { name: `${p.first_name ?? ''} ${p.last_name ?? ''}`.trim(), city: p.city ?? '' }
        : { name: '', city: '' };
    });

    const body = JSON.stringify({
      order: {
        id: order.id,
        product_title: order.product_title,
        product_image: order.product_image,
        product_price_agorot: order.product_price_agorot,
        store_label: order.store_label,
        estimated_shipping_agorot: order.estimated_shipping_agorot,
        free_shipping_threshold_agorot: order.free_shipping_threshold_agorot,
        closes_at: order.closes_at,
        status: order.status,
        max_participants: order.max_participants,
      },
      founder,
      participants_count: participantUserIds.length,
      participant_details: participantDetails,
      is_closed: isClosed,
    });

    return new Response(body, {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    if (e && typeof e === 'object' && 'status' in e && 'code' in e) {
      const he = e as { status: number; code: string; message: string };
      return new Response(JSON.stringify({ error: he.code, message: he.message }), {
        status: he.status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    console.error('get-order-preview error', e);
    return new Response(JSON.stringify({ error: 'internal' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
