'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import SearchBar from '@/components/SearchBar';
import LocationCard from '@/components/LocationCard';
import AddLocationModal from '@/components/AddLocationModal';
import ThemeToggle from '@/components/ThemeToggle';
import { supabase, LocationWithStats, Comment } from '@/lib/supabase';

// Dynamically import Map to avoid SSR issues with Leaflet
const Map = dynamic(() => import('@/components/Map'), { ssr: false });

export default function Home() {
  const [locations, setLocations] = useState<LocationWithStats[]>([]);
  const [comments, setComments] = useState<Record<string, Comment[]>>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([37.7749, -122.4194]);
  const [mapZoom, setMapZoom] = useState(13);

  // Generate a simple user ID for voting (in production, use proper auth)
  const getUserId = () => {
    let userId = localStorage.getItem('userId');
    if (!userId) {
      userId = `user_${Math.random().toString(36).substring(7)}`;
      localStorage.setItem('userId', userId);
    }
    return userId;
  };

  // Fetch all locations with stats
  const fetchLocations = async () => {
    setLoading(true);
    try {
      const { data: locationsData, error } = await supabase
        .from('locations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch vote counts and comment counts for each location
      const locationsWithStats = await Promise.all(
        (locationsData || []).map(async (location) => {
          const { data: votes } = await supabase
            .from('votes')
            .select('vote_type')
            .eq('location_id', location.id);

          const upvotes = votes?.filter(v => v.vote_type === 'upvote').length || 0;
          const downvotes = votes?.filter(v => v.vote_type === 'downvote').length || 0;
          const total = upvotes + downvotes;
          const spooky_score = total > 0 ? Math.round((upvotes / total) * 100) : 0;

          const { count: comment_count } = await supabase
            .from('comments')
            .select('*', { count: 'exact', head: true })
            .eq('location_id', location.id);

          return {
            ...location,
            upvotes,
            downvotes,
            spooky_score,
            comment_count: comment_count || 0,
          };
        })
      );

      setLocations(locationsWithStats);
    } catch (error) {
      console.error('Error fetching locations:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch comments for a specific location
  const fetchComments = async (locationId: string) => {
    try {
      const { data, error } = await supabase
        .from('comments')
        .select('*')
        .eq('location_id', locationId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setComments(prev => ({
        ...prev,
        [locationId]: data || [],
      }));
    } catch (error) {
      console.error('Error fetching comments:', error);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  // Fetch all comments for all locations on mount
  const [hasLoadedComments, setHasLoadedComments] = useState(false);

  useEffect(() => {
    const fetchAllComments = async () => {
      if (locations.length === 0 || hasLoadedComments) return;

      const commentPromises = locations.map(loc => fetchComments(loc.id));
      await Promise.all(commentPromises);
      setHasLoadedComments(true);
    };

    fetchAllComments();
  }, [locations.length, hasLoadedComments]); // Only run once when locations are first loaded

  // Handle voting
  const handleVote = async (locationId: string, voteType: 'upvote' | 'downvote') => {
    const userId = getUserId();

    try {
      // Check if user already voted
      const { data: existingVote } = await supabase
        .from('votes')
        .select('*')
        .eq('location_id', locationId)
        .eq('user_id', userId)
        .single();

      if (existingVote) {
        // Update existing vote
        await supabase
          .from('votes')
          .update({ vote_type: voteType })
          .eq('id', existingVote.id);
      } else {
        // Create new vote
        await supabase
          .from('votes')
          .insert({ location_id: locationId, user_id: userId, vote_type: voteType });
      }

      // Update only the affected location's stats locally
      const { data: votes } = await supabase
        .from('votes')
        .select('vote_type')
        .eq('location_id', locationId);

      const upvotes = votes?.filter(v => v.vote_type === 'upvote').length || 0;
      const downvotes = votes?.filter(v => v.vote_type === 'downvote').length || 0;
      const total = upvotes + downvotes;
      const spooky_score = total > 0 ? Math.round((upvotes / total) * 100) : 0;

      setLocations(prevLocations =>
        prevLocations.map(loc =>
          loc.id === locationId
            ? { ...loc, upvotes, downvotes, spooky_score }
            : loc
        )
      );
    } catch (error) {
      console.error('Error voting:', error);
    }
  };

  // Handle adding comment
  const handleComment = async (
    locationId: string,
    userName: string,
    commentText: string
  ) => {
    try {
      await supabase
        .from('comments')
        .insert({
          location_id: locationId,
          user_name: userName,
          comment_text: commentText,
        });

      // Refresh comments for this location
      fetchComments(locationId);

      // Update comment count locally without refetching everything
      setLocations(prevLocations =>
        prevLocations.map(loc =>
          loc.id === locationId
            ? { ...loc, comment_count: (loc.comment_count || 0) + 1 }
            : loc
        )
      );
    } catch (error) {
      console.error('Error adding comment:', error);
    }
  };

  // Handle adding new location
  const handleAddLocation = async (newLocation: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
  }) => {
    try {
      await supabase.from('locations').insert(newLocation);

      setIsModalOpen(false);
      fetchLocations();
    } catch (error) {
      console.error('Error adding location:', error);
      alert('Error adding location. Please try again.');
    }
  };

  // Handle search
  const handleSearch = async (query: string) => {
    if (!query.trim()) {
      fetchLocations();
      setMapCenter([37.7749, -122.4194]); // Reset to default
      setMapZoom(13);
      return;
    }

    try {
      // First, try to geocode the search query to move the map
      const geocodeResponse = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`
      );
      const geocodeData = await geocodeResponse.json();

      let searchLat = 37.7749;
      let searchLon = -122.4194;
      let calculatedZoom = 13;

      if (geocodeData && geocodeData.length > 0) {
        const { lat, lon, type, class: resultClass } = geocodeData[0];
        searchLat = parseFloat(lat);
        searchLon = parseFloat(lon);
        setMapCenter([searchLat, searchLon]);

        // Adjust zoom based on the type of location
        if (type === 'administrative' || resultClass === 'boundary') {
          // Counties, states, countries need to be zoomed out
          calculatedZoom = 9;
        } else if (type === 'city' || type === 'town' || type === 'village') {
          calculatedZoom = 11;
        } else if (type === 'suburb' || type === 'neighbourhood') {
          calculatedZoom = 13;
        } else if (type === 'house' || type === 'building') {
          calculatedZoom = 16;
        }
        setMapZoom(calculatedZoom);
      }

      // Get all locations and filter by proximity to search result
      const { data: allLocations, error } = await supabase
        .from('locations')
        .select('*');

      if (error) {
        console.error('Database search error:', error);
        setLocations([]);
        return;
      }

      // Filter locations within a reasonable distance of the search center
      // Calculate a bounding box based on the zoom level
      const latRange = calculatedZoom <= 9 ? 1.0 : calculatedZoom <= 11 ? 0.5 : calculatedZoom <= 13 ? 0.1 : 0.02;
      const lonRange = latRange * 1.5; // longitude degrees are wider at this latitude

      const data = (allLocations || []).filter((loc: any) => {
        const latDiff = Math.abs(loc.latitude - searchLat);
        const lonDiff = Math.abs(loc.longitude - searchLon);
        return latDiff <= latRange && lonDiff <= lonRange;
      });

      // If no data found in the area, show empty results
      if (!data || data.length === 0) {
        setLocations([]);
        return;
      }

      // Get stats for filtered locations
      const locationsWithStats = await Promise.all(
        data.map(async (location) => {
          const { data: votes } = await supabase
            .from('votes')
            .select('vote_type')
            .eq('location_id', location.id);

          const upvotes = votes?.filter(v => v.vote_type === 'upvote').length || 0;
          const downvotes = votes?.filter(v => v.vote_type === 'downvote').length || 0;
          const total = upvotes + downvotes;
          const spooky_score = total > 0 ? Math.round((upvotes / total) * 100) : 0;

          const { count: comment_count } = await supabase
            .from('comments')
            .select('*', { count: 'exact', head: true })
            .eq('location_id', location.id);

          return {
            ...location,
            upvotes,
            downvotes,
            spooky_score,
            comment_count: comment_count || 0,
          };
        })
      );

      setLocations(locationsWithStats);
    } catch (error) {
      console.error('Error searching locations:', error);
      // Don't crash - just show no results
      setLocations([]);
    }
  };

  // Handle location click on map - just set selected
  const handleLocationClick = (locationId: string) => {
    setSelectedLocation(locationId);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 to-gray-100 dark:from-gray-900 dark:to-gray-800">
      <ThemeToggle />

      {/* Header */}
      <header className="bg-gradient-to-r from-purple-900 to-gray-900 dark:from-gray-800 dark:to-black text-white py-8 shadow-lg">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl font-bold mb-2 flex items-center gap-3">
            <span className="text-5xl">👻</span>
            Spooky Places
          </h1>
          <p className="text-purple-200 dark:text-purple-300">
            Discover haunted locations near you. Vote, share stories, and explore the paranormal.
          </p>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Search Bar */}
        <SearchBar
          onSearch={handleSearch}
          onAddLocation={() => setIsModalOpen(true)}
        />

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            <p className="mt-4 text-gray-600">Loading spooky places...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Map */}
            <div className="lg:sticky lg:top-8 h-[400px] md:h-[500px] lg:h-[600px] relative z-0">
              <Map
                locations={locations}
                center={mapCenter}
                zoom={mapZoom}
                onLocationClick={handleLocationClick}
              />
            </div>

            {/* Location Cards */}
            <div className="space-y-6 relative z-10">
              {locations.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-lg shadow-md">
                  <p className="text-xl text-gray-600 mb-4">No haunted places found</p>
                  <p className="text-gray-500">Be the first to add a spooky location!</p>
                </div>
              ) : (
                locations.map((location) => (
                  <LocationCard
                    key={location.id}
                    location={location}
                    comments={comments[location.id] || []}
                    onVote={handleVote}
                    onComment={handleComment}
                  />
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* Add Location Modal */}
      <AddLocationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleAddLocation}
      />

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-6 mt-12">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400">
            Spooky Places - Your guide to haunted locations 👻
          </p>
        </div>
      </footer>
    </div>
  );
}
