import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types for our database
export interface Location {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface Vote {
  id: string;
  location_id: string;
  user_id: string;
  vote_type: 'upvote' | 'downvote';
  created_at: string;
}

export interface Comment {
  id: string;
  location_id: string;
  user_name?: string;
  comment_text: string;
  created_at: string;
}

export interface Image {
  id: string;
  location_id: string;
  image_url: string;
  created_at: string;
}

export interface LocationWithStats extends Location {
  upvotes: number;
  downvotes: number;
  spooky_score: number;
  comment_count: number;
}
