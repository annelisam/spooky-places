'use client';

import { useState } from 'react';
import { LocationWithStats, Comment } from '@/lib/supabase';

interface LocationCardProps {
  location: LocationWithStats;
  comments: Comment[];
  onVote: (locationId: string, voteType: 'upvote' | 'downvote') => void;
  onComment: (locationId: string, userName: string, commentText: string) => void;
}

export default function LocationCard({
  location,
  comments,
  onVote,
  onComment,
}: LocationCardProps) {
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [userName, setUserName] = useState('');

  const handleSubmitComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (newComment.trim()) {
      onComment(location.id, userName || 'Anonymous', newComment);
      setNewComment('');
      setUserName('');
    }
  };

  const spookyScore = location.upvotes > 0 || location.downvotes > 0
    ? Math.round((location.upvotes / (location.upvotes + location.downvotes)) * 100)
    : 0;

  // Generate keyword summary from comments
  const generateSummary = () => {
    if (comments.length === 0) return '';

    // Combine all comments
    const allText = comments.map(c => c.comment_text.toLowerCase()).join(' ');

    // Keywords organized by category
    const keywordCategories = {
      entities: ['ghost', 'spirit', 'apparition', 'shadow', 'figure', 'lady', 'woman', 'man', 'child', 'children'],
      phenomena: ['footsteps', 'voices', 'whisper', 'scream', 'cold', 'orb', 'mist', 'fog', 'EVP'],
      descriptors: ['white', 'pale', 'Victorian', 'historic', 'old', 'dirty', 'dark'],
      locations: ['lake', 'building', 'park', 'house', 'room'],
      actions: ['walking', 'standing', 'floating', 'disappeared'],
      times: ['night', 'midnight', '3am'],
      events: ['died', 'death', 'murder', 'tragic', 'accident'],
      feelings: ['eerie', 'creepy', 'scary', 'terrifying', 'frightening', 'mysterious', 'unexplained', 'strange', 'weird']
    };

    // Find keywords by category
    const found: { [key: string]: string[] } = {};
    Object.entries(keywordCategories).forEach(([category, keywords]) => {
      keywords.forEach(keyword => {
        const regex = new RegExp(`\\b${keyword}s?\\b`, 'gi');
        if (regex.test(allText)) {
          if (!found[category]) found[category] = [];
          if (!found[category].includes(keyword)) {
            found[category].push(keyword);
          }
        }
      });
    });

    // Build a natural summary
    let summary = '';

    // Add entity (who/what)
    if (found.entities && found.entities.length > 0) {
      const entity = found.entities[0];
      const descriptor = found.descriptors && found.descriptors.length > 0 ? found.descriptors[0] + ' ' : '';
      summary = descriptor + entity;
    }

    // Add phenomenon or action
    if (found.phenomena && found.phenomena.length > 0) {
      if (summary) summary += ', ' + found.phenomena.slice(0, 2).join(' & ');
      else summary = found.phenomena.slice(0, 2).join(' & ');
    } else if (found.actions && found.actions.length > 0) {
      if (summary) summary += ' ' + found.actions[0];
    }

    // Add location context
    if (found.locations && found.locations.length > 0) {
      if (summary) summary += ' near ' + found.locations[0];
    }

    return summary || 'Unexplained activity reported';
  };

  const summary = generateSummary();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 hover:shadow-xl transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-1">{location.name}</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">{location.address}</p>
        </div>

        {/* Voting buttons */}
        <div className="flex gap-2 ml-4">
          <button
            onClick={() => onVote(location.id, 'upvote')}
            className="text-2xl hover:scale-110 transition-transform"
            title="It's haunted!"
          >
            👻
          </button>
          <button
            onClick={() => onVote(location.id, 'downvote')}
            className="text-2xl hover:scale-110 transition-transform"
            title="Not haunted"
          >
            👎
          </button>
        </div>
      </div>

      {/* Spooky Score */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Spooky Score:</span>
          <span className="text-lg font-bold text-purple-600 dark:text-purple-400">{spookyScore}%</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div
            className="bg-gradient-to-r from-purple-500 to-red-600 h-2 rounded-full transition-all"
            style={{ width: `${spookyScore}%` }}
          />
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {location.upvotes} haunted · {location.downvotes} not haunted
        </p>
      </div>

      {/* Keyword Summary */}
      {summary && (
        <div className="mb-4 px-4 py-3 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/30 dark:to-pink-900/30 border-l-4 border-purple-500 dark:border-purple-400 rounded-r-lg">
          <p className="text-sm text-gray-800 dark:text-gray-200 font-medium">
            <span className="text-purple-700 dark:text-purple-400">👁️</span> Witnesses report: <span className="italic">{summary}</span>
          </p>
        </div>
      )}

      {/* Comments toggle */}
      <button
        onClick={() => setShowComments(!showComments)}
        className="text-sm text-purple-600 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300 font-medium mb-2"
      >
        {showComments ? '▼' : '▶'} Comments ({location.comment_count || comments.length})
      </button>

      {/* Comments section */}
      {showComments && (
        <div className="mt-4 space-y-4">
          {/* Comment form */}
          <form onSubmit={handleSubmitComment} className="space-y-2">
            <input
              type="text"
              placeholder="Your name (optional)"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            />
            <textarea
              placeholder="Share your spooky story..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              rows={3}
            />
            <button
              type="submit"
              className="px-4 py-2 bg-purple-600 dark:bg-purple-700 text-white rounded-md hover:bg-purple-700 dark:hover:bg-purple-600 transition-colors text-sm font-medium"
            >
              Post Comment
            </button>
          </form>

          {/* Comments list */}
          <div className="space-y-3">
            {comments.map((comment) => (
              <div key={comment.id} className="bg-gray-50 dark:bg-gray-700 rounded-md p-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm text-gray-900 dark:text-gray-100">
                    {comment.user_name || 'Anonymous'}
                  </span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {new Date(comment.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{comment.comment_text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
