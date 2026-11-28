import { createClient } from "@/lib/supabase/server";

export default async function AdminUniversitiesPage() {
  const supabase = await createClient();
  const { data: universities } = await supabase
    .from("universities")
    .select("id, name, city, wilaya, description")
    .order("name");

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Universities</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {(universities || []).map((uni) => (
          <div key={uni.id} className="card-ui p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-xl">
                🎓
              </div>
              <div>
                <p className="font-bold">{uni.name}</p>
                <p className="text-xs text-[var(--muted-foreground)]">
                  {uni.city}{uni.wilaya ? `, ${uni.wilaya}` : ""}
                </p>
              </div>
            </div>
            {uni.description && (
              <p className="mt-3 text-sm text-[var(--muted-foreground)] line-clamp-2">{uni.description}</p>
            )}
          </div>
        ))}
        {(universities || []).length === 0 && (
          <p className="text-[var(--muted-foreground)] text-sm col-span-2">No universities found.</p>
        )}
      </div>
    </div>
  );
}
