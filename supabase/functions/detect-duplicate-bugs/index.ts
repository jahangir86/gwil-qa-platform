import { createClient } from 'npm:@supabase/supabase-js@2';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
);

Deno.serve(async (request) => {
  const { title } = await request.json();

  if (!title?.trim()) {
    return Response.json({ matches: [] });
  }

  const { data, error } = await supabase.rpc('match_bug_titles', {
    input_title: title,
  });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  return Response.json({ matches: data ?? [] });
});
