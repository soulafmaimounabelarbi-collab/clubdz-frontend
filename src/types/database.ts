export type University = {
  id: string;
  name: string;
  city: string | null;
  wilaya: string | null;
  logo: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
};

export type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  phone: string | null;
  profile_picture: string | null;
  role: "student" | "club_admin" | "sponsor" | "super_admin";
  university_id: string | null;
  created_at: string;
  updated_at: string;
  username: string | null;
  bio: string | null;
  faculty: string | null;
  study_year: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
};

export type Club = {
  id: string;
  name: string;
  description: string | null;
  logo: string | null;
  category: string | null;
  cover_image: string | null;
  verification_status: string;
  foundation_date: string | null;
  university_id: string;
  creator_id: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  slug: string | null;
  short_description: string | null;
};

export type Event = {
  id: string;
  club_id: string;
  title: string;
  description: string | null;
  event_type: string | null;
  mode: string;
  location: string | null;
  event_date: string;
  start_time: string | null;
  end_time: string | null;
  max_capacity: number | null;
  image: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  registration_deadline: string | null;
};