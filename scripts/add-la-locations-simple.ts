import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables from .env.local
dotenv.config({ path: path.join(process.cwd(), '.env.local') });

// Initialize Supabase client
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Locations with pre-geocoded coordinates
const locations = [
  {
    name: 'Pico House',
    address: '424 N Main St, Los Angeles, CA 90012',
    latitude: 34.0566,
    longitude: -118.2388,
    description: 'Built in the late 1800s as Southern California\'s largest and most luxurious hotel, featuring 80 bedrooms, 21 parlors, and a French restaurant. Named after Pio de Jesus Pico, the last Mexican governor of Alta California. The new tenants of Pico House reported seeing him wandering around the old hotel he loved so much. Pico lost the property due to gambling debts and lived in poverty until his death.'
  },
  {
    name: 'La Placita Church Cemetery',
    address: '521 N. Main Street, Los Angeles, California',
    latitude: 34.0571,
    longitude: -118.2376,
    description: 'Los Angeles\'s first cemetery, filled with Catholic burials. When the city needed space, most remains were relocated to Chinatown, though some bodies were left behind in bags and later reburied on-site. The incomplete relocation left spirits unhappy, resulting in frequent paranormal encounters among cemetery visitors.'
  },
  {
    name: 'Biltmore Hotel',
    address: '506 S Grand Ave, Los Angeles, CA 90013',
    latitude: 34.0500,
    longitude: -118.2536,
    description: 'A glamorous venue in 1947 where Elizabeth Short (the "Black Dahlia") was last seen before her unsolved murder. Her mutilated body was discovered in Leimert Park. The crime\'s brutality and unsolved nature connect this location to LA\'s darkest mysteries.'
  },
  {
    name: 'Hollywood Forever Cemetery',
    address: '6000 Santa Monica Boulevard, Los Angeles 90038',
    latitude: 34.0902,
    longitude: -118.3196,
    description: 'Opened in 1899, housing celebrities including Rudolph Valentino, Douglas Fairbanks, and Judy Garland. A "Lady in Black" appears to lay flowers on Valentino\'s grave on his death anniversary. Fairbanks\'s ghost gazes at his lake reflection. Garland\'s spirit is seen singing around her grave.'
  },
  {
    name: 'Hollywood Wax Museum',
    address: '6767 Hollywood Blvd., Hollywood 90028',
    latitude: 34.1022,
    longitude: -118.3408,
    description: 'Floating orbs, mysterious colors and shapes are often observed by nighttime visitors, particularly in the "Chamber of Horrors" section.'
  },
  {
    name: 'Griffith Park',
    address: 'Griffith Park, Los Angeles, CA',
    latitude: 34.1341,
    longitude: -118.2943,
    description: 'Land stolen via fraudulent will from Don Antonio Feliz, who cursed the property. Subsequent owners faced fires, lightning, and disease. Regular discoveries of skulls and bodies; their former occupants can be heard looking for justice.'
  },
  {
    name: 'The Old Zoo',
    address: '4730 Crystal Springs Dr., Los Angeles 90027',
    latitude: 34.1335,
    longitude: -118.2838,
    description: 'Early zoo in Griffith Park housing retired Hollywood animal actors before moving to a larger facility. Visitors report hearing the sounds of animals in distress at night.'
  }
];

async function addLocations() {
  console.log('Starting to add LA haunted locations...\n');

  for (const location of locations) {
    console.log(`Processing: ${location.name}`);

    // Insert into database
    const { data, error } = await supabase
      .from('locations')
      .insert([
        {
          name: location.name,
          address: location.address,
          latitude: location.latitude,
          longitude: location.longitude
        }
      ])
      .select()
      .single();

    if (error) {
      console.error(`❌ Error inserting ${location.name}:`, error);
      continue;
    }

    console.log(`✓ Added to database with ID: ${data.id}`);

    // Add the description as a comment
    const { error: commentError } = await supabase
      .from('comments')
      .insert([
        {
          location_id: data.id,
          user_id: 'system',
          user_name: 'LA Family Travel',
          comment_text: location.description
        }
      ]);

    if (commentError) {
      console.error(`⚠️ Error adding comment for ${location.name}:`, commentError);
    } else {
      console.log(`✓ Added description as comment`);
    }

    console.log('');
  }

  console.log('✅ Finished adding all locations!');
}

addLocations().catch(console.error);
