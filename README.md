# 👻 Spooky Places

A crowd-sourced platform for discovering and sharing haunted locations. Users can search for haunted places, vote on how spooky they are, share ghost stories, and add new locations to the map.

## Features

- 🗺️ **Interactive Map** - Visualize haunted locations on an OpenStreetMap-powered map
- 🔍 **Location Search** - Search by address, neighborhood, or city
- 👻 **Spooky Score** - Community-driven voting system (upvote = haunted, downvote = not haunted)
- 💬 **Comments & Stories** - Share and read spooky experiences
- ➕ **Add Locations** - Contribute new haunted places to the database
- 📊 **Real-time Updates** - Powered by Supabase for instant data synchronization

## Tech Stack

- **Frontend**: Next.js 15 with TypeScript
- **Styling**: Tailwind CSS
- **Maps**: Leaflet + OpenStreetMap
- **Database**: Supabase (PostgreSQL)
- **Geocoding**: Nominatim (OpenStreetMap)

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- A Supabase account (free tier works great)

### 1. Clone the Repository

```bash
cd spooky-places
npm install
```

### 2. Set Up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Once your project is ready, go to Project Settings > API
3. Copy your project URL and anon/public key

### 3. Create the Database Schema

1. In your Supabase dashboard, go to the SQL Editor
2. Copy the contents of `supabase-schema.sql` from this project
3. Paste and run it in the SQL Editor

This will create:
- `locations` table - Stores haunted places
- `votes` table - Tracks upvotes/downvotes
- `comments` table - Stores user comments and stories
- `images` table - For future image uploads
- Helper functions for calculating spooky scores

### 4. Configure Environment Variables

1. Copy the `.env.local` file (already created)
2. Update it with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### Adding a New Location

1. Click the "Add Location" button
2. Enter the location name and address
3. Add an optional description
4. The app will automatically geocode the address

### Voting

- Click 👻 to vote "It's haunted!" (upvote)
- Click 👎 to vote "Not haunted" (downvote)
- Each user can vote once per location (vote is stored in browser localStorage)

### Commenting

1. Click on a location card to expand it
2. Click the "▶ Comments" dropdown
3. Enter your name (optional) and story
4. Click "Post Comment"

### Searching

Use the search bar to find locations by:
- Location name
- Address
- Neighborhood
- City

## Database Schema

### Locations Table
```sql
- id: UUID (primary key)
- name: VARCHAR(255)
- address: TEXT
- latitude: DECIMAL(10, 8)
- longitude: DECIMAL(11, 8)
- description: TEXT
- created_at: TIMESTAMP
- updated_at: TIMESTAMP
```

### Votes Table
```sql
- id: UUID (primary key)
- location_id: UUID (foreign key)
- user_id: TEXT
- vote_type: VARCHAR(10) ('upvote' or 'downvote')
- created_at: TIMESTAMP
- UNIQUE constraint on (location_id, user_id)
```

### Comments Table
```sql
- id: UUID (primary key)
- location_id: UUID (foreign key)
- user_name: VARCHAR(100)
- comment_text: TEXT
- created_at: TIMESTAMP
```

## Spooky Score Calculation

The Spooky Score is calculated as:
```
(upvotes / (upvotes + downvotes)) * 100
```

- 80-100%: Very haunted (dark red marker)
- 50-79%: Quite spooky (orange-red marker)
- 20-49%: Mildly haunted (orange marker)
- 0-19%: Barely spooky (gold marker)

## Future Enhancements

- [ ] Image upload functionality (schema already in place)
- [ ] User authentication (email/social login)
- [ ] User profiles and reputation system
- [ ] Advanced filtering (by spooky score, date added, etc.)
- [ ] Share locations on social media
- [ ] Export locations as JSON/CSV
- [ ] Mobile app version
- [ ] Street View integration
- [ ] Dark mode

## Contributing

Contributions are welcome! Some areas that need work:

1. Image upload to Supabase Storage
2. User authentication system
3. Better mobile responsiveness
4. Advanced search filters
5. Social sharing features

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Import your repository
4. Add your environment variables in the Vercel dashboard
5. Deploy!

### Configure Supabase for Production

Make sure to:
1. Enable Row Level Security (RLS) policies
2. Set up proper authentication if needed
3. Configure CORS settings
4. Monitor usage and set up proper indexes

## License

MIT License - feel free to use this project for your own haunted location tracker!

## Credits

- Maps powered by [OpenStreetMap](https://www.openstreetmap.org/)
- Geocoding by [Nominatim](https://nominatim.org/)
- Database by [Supabase](https://supabase.com/)
- Built with [Next.js](https://nextjs.org/)

---

Happy ghost hunting! 👻🎃
