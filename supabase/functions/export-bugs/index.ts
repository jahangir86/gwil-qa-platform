import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

function toCsv(rows: Record<string, unknown>[]) {
  if (rows.length === 0) {
    return '';
  }

  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((header) => JSON.stringify(row[header] ?? ''))
        .join(',')
    ),
  ];

  return lines.join('\n');
}

Deno.serve(async (request) => {
  const url = new URL(request.url);
  const format = url.searchParams.get('format') ?? 'json';
  const status = url.searchParams.get('status');
  const severity = url.searchParams.get('severity');
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return Response.json({ error: 'Missing bearer token.' }, { status: 401 });
  }

  const { data: userData, error: userError } = await supabase.auth.getUser(token);
  if (userError || !userData.user) {
    return Response.json({ error: userError?.message ?? 'Invalid token.' }, { status: 401 });
  }

  const { data: tester, error: testerError } = await supabase
    .from('testers')
    .select('is_admin')
    .eq('id', userData.user.id)
    .single();

  if (testerError || !tester?.is_admin) {
    return Response.json({ error: 'Admin access required.' }, { status: 403 });
  }

  let query = supabase
    .from('bugs')
    .select('id, title, severity, platform, category, status, app_version, created_at, updated_at');

  if (status) query = query.eq('status', status);
  if (severity) query = query.eq('severity', severity);

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  if (format === 'csv') {
    return new Response(toCsv(data ?? []), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="gwil-qa-bugs.csv"',
      },
    });
  }

  return Response.json({ bugs: data ?? [] });
});
