import { createClient } from "@/lib/supabase/server";

export default async function TestSupabasePage() {
  const supabase = await createClient();

  const { data: universities, error: universitiesError } = await supabase
    .from("universities")
    .select("id, name, city")
    .limit(10);

  const { data: clubs, error: clubsError } = await supabase
    .from("clubs")
    .select("id, name, slug, short_description")
    .limit(10);

  return (
    <div style={{ padding: "24px" }}>
      <h1>Supabase Test</h1>

      <h2 style={{ marginTop: "24px" }}>Universities</h2>
      {universitiesError ? (
        <pre>{JSON.stringify(universitiesError, null, 2)}</pre>
      ) : (
        <pre>{JSON.stringify(universities, null, 2)}</pre>
      )}

      <h2 style={{ marginTop: "24px" }}>Clubs</h2>
      {clubsError ? (
        <pre>{JSON.stringify(clubsError, null, 2)}</pre>
      ) : (
        <pre>{JSON.stringify(clubs, null, 2)}</pre>
      )}
    </div>
  );
}