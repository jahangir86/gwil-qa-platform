import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

Deno.serve(async (request) => {
  const payload = await request.json();
  const { testerId, type, title, body, referenceType, referenceId } = payload;

  if (!testerId || !title || !body) {
    return Response.json({ error: 'Missing testerId, title, or body.' }, { status: 400 });
  }

  if (typeof testerId !== 'string' || !UUID_PATTERN.test(testerId)) {
    return Response.json({ error: 'testerId must be a valid UUID.' }, { status: 400 });
  }

  const { data: tester, error: testerError } = await supabase
    .from('testers')
    .select('email, notification_prefs')
    .eq('id', testerId)
    .maybeSingle();

  if (testerError || !tester) {
    return Response.json({ error: testerError?.message ?? 'Tester not found.' }, { status: 404 });
  }

  const { error: notificationError } = await supabase.from('notifications').insert({
    tester_id: testerId,
    type,
    title,
    body,
    reference_type: referenceType ?? null,
    reference_id: referenceId ?? null,
  });

  if (notificationError) {
    return Response.json({ error: notificationError.message }, { status: 500 });
  }

  const channels = {
    email: tester.notification_prefs?.email ?? 'weekly',
    push: tester.notification_prefs?.push ?? 'realtime',
  };

  return Response.json({
    delivered: true,
    testerId,
    channels,
    note: 'Hook your email provider or push provider here. The notification row is already written.',
  });
});
