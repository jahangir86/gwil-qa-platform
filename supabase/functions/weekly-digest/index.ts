import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

Deno.serve(async () => {
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [{ data: testers, error: testersError }, { data: bugs, error: bugsError }] = await Promise.all([
    supabase
      .from('testers')
      .select('id, email, display_name, notification_prefs')
      .gte('last_active_at', oneWeekAgo)
      .eq('is_banned', false),
    supabase
      .from('bugs')
      .select('id, reporter_id, severity, created_at')
      .gte('created_at', oneWeekAgo),
  ]);

  if (testersError || bugsError) {
    return Response.json({ error: testersError?.message ?? bugsError?.message }, { status: 500 });
  }

  const digestRows = (testers ?? []).map((tester) => {
    const testerBugs = (bugs ?? []).filter((bug) => bug.reporter_id === tester.id);
    return {
      tester_id: tester.id,
      type: 'weekly_digest',
      title: 'Your GWIL QA weekly digest',
      body: `${tester.display_name}, you reported ${testerBugs.length} bug(s) this week.`,
    };
  });

  if (digestRows.length > 0) {
    const { error } = await supabase.from('notifications').insert(digestRows);
    if (error) {
      return Response.json({ error: error.message }, { status: 500 });
    }
  }

  return Response.json({
    sent: digestRows.length,
    note: 'Connect Resend or Postmark here if you want this function to deliver email too.',
  });
});
