import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

const XP_RULES: Record<string, number> = {
  register: 50,
  test_result: 10,
  bug_reported: 25,
  critical_bug_reported: 50,
  bug_confirmed: 30,
  full_suite_complete: 100,
  first_bug_of_day: 15,
  streak_7: 200,
  helpful_comment: 10,
  localization_issue: 20,
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getLevelId(xp: number) {
  if (xp >= 15000) return 'qa_legend';
  if (xp >= 5000) return 'bug_slayer';
  if (xp >= 1500) return 'test_ninja';
  if (xp >= 500) return 'qa_explorer';
  if (xp >= 100) return 'bug_spotter';
  return 'newbie';
}

Deno.serve(async (request) => {
  const { testerId, eventType, referenceType, referenceId } = await request.json();
  const xpAmount = XP_RULES[eventType] ?? 0;

  if (!testerId || xpAmount === 0) {
    return Response.json({ error: 'Missing tester or unsupported event type.' }, { status: 400 });
  }

  if (typeof testerId !== 'string' || !UUID_PATTERN.test(testerId)) {
    return Response.json({ error: 'testerId must be a valid UUID.' }, { status: 400 });
  }

  const { data: tester, error: testerError } = await supabase
    .from('testers')
    .select('xp, badges, streak_days')
    .eq('id', testerId)
    .maybeSingle();

  if (testerError || !tester) {
    return Response.json({ error: testerError?.message ?? 'Tester not found.' }, { status: 404 });
  }

  const nextXp = tester.xp + xpAmount;
  const nextLevel = getLevelId(nextXp);
  const nextBadges = new Set<string>(tester.badges ?? []);

  if (eventType === 'bug_reported') nextBadges.add('first_blood');
  if (eventType === 'critical_bug_reported') nextBadges.add('blocker_buster');
  if (eventType === 'helpful_comment') nextBadges.add('team_player');
  if (eventType === 'localization_issue') nextBadges.add('polyglot');
  if ((tester.streak_days ?? 0) >= 7) nextBadges.add('streak_master');

  const [{ error: updateError }, { error: xpEventError }] = await Promise.all([
    supabase
      .from('testers')
      .update({
        xp: nextXp,
        level: nextLevel,
        badges: [...nextBadges],
      })
      .eq('id', testerId),
    supabase.from('xp_events').insert({
      tester_id: testerId,
      event_type: eventType,
      xp_amount: xpAmount,
      reference_type: referenceType ?? null,
      reference_id: referenceId ?? null,
    }),
  ]);

  if (updateError || xpEventError) {
    return Response.json({ error: updateError?.message ?? xpEventError?.message }, { status: 500 });
  }

  return Response.json({
    testerId,
    xpAmount,
    nextXp,
    nextLevel,
    badges: [...nextBadges],
  });
});
