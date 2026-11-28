import SiteHeader from "@/components/site-header";
import { createClient } from "@/lib/supabase/server";
import ResourcesClient from "./resources-client";

const DEMO_RESOURCES = [
  {
    id: "d1", title: "Intro to Machine Learning", description: "Comprehensive ML course slides from our Jan workshop.", type: "pdf", url: null, club_name: "AI & Robotics Club",
  },
  {
    id: "d2", title: "ROS2 Setup Guide", description: "Step-by-step ROS2 installation and configuration for Ubuntu.", type: "pdf", url: null, club_name: "AI & Robotics Club",
  },
  {
    id: "d3", title: "Node.js REST API Complete Guide", description: "Build production REST APIs with Express, Supabase & JWT.", type: "pdf", url: null, club_name: "DevClub DZ",
  },
  {
    id: "d4", title: "React Workshop Slides", description: "Introduction to React hooks and component patterns.", type: "pptx", url: null, club_name: "DevClub DZ",
  },
  {
    id: "d5", title: "Deep Learning Video Series", description: "12-episode video course on neural networks and PyTorch.", type: "video", url: null, club_name: "AI & Robotics Club",
  },
  {
    id: "d6", title: "Algerian Startup Resources", description: "Collection of useful links for startups in Algeria.", type: "link", url: "#", club_name: "InnoAlgeria Hub",
  },
];

export default async function ResourcesPage() {
  const supabase = await createClient();

  const { data: raw, error } = await supabase
    .from("resources")
    .select(`id, title, description, type, url, club:clubs(name)`)
    .order("created_at", { ascending: false });

  let resources: { id: string; title: string; description: string | null; type: string; url: string | null; club_name: string }[] = [];

  if (!error && raw && raw.length > 0) {
    resources = (raw as any[]).map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      type: r.type ?? "document",
      url: r.url,
      club_name: Array.isArray(r.club) ? r.club[0]?.name ?? "Unknown Club" : (r.club as any)?.name ?? "Unknown Club",
    }));
  } else {
    // Use demo data when table is empty or doesn't exist yet
    resources = DEMO_RESOURCES;
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main className="container-app py-10">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight">Resources Library</h1>
          <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
            Files, guides and learning materials from all clubs
          </p>
        </div>

        <ResourcesClient resources={resources} />
      </main>
    </div>
  );
}
