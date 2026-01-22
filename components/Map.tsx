'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface MapProps {
  locations: Array<{
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    spooky_score: number;
  }>;
  center?: [number, number];
  zoom?: number;
  onLocationClick?: (locationId: string) => void;
}

export default function Map({
  locations,
  center = [37.7749, -122.4194], // Default to SF
  zoom = 13,
  onLocationClick
}: MapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<L.Marker[]>([]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    // Initialize map
    const map = L.map(mapContainerRef.current).setView(center, zoom);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update map center when center prop changes
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(center, zoom);
    }
  }, [center, zoom]);

  useEffect(() => {
    if (!mapRef.current) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add new markers
    locations.forEach(location => {
      // Create custom icon based on spooky score
      const getMarkerColor = (score: number) => {
        if (score >= 80) return '#8B0000'; // Dark red - very haunted
        if (score >= 50) return '#FF4500'; // Orange red
        if (score >= 20) return '#FFA500'; // Orange
        return '#FFD700'; // Gold - mildly spooky
      };

      const customIcon = L.divIcon({
        html: `<div style="background-color: ${getMarkerColor(location.spooky_score)}; width: 25px; height: 25px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.5);"></div>`,
        className: 'custom-marker',
        iconSize: [25, 25],
        iconAnchor: [12, 12],
      });

      const marker = L.marker([location.latitude, location.longitude], {
        icon: customIcon,
      })
        .addTo(mapRef.current!)
        .bindPopup(`<b>${location.name}</b><br>Spooky Score: ${location.spooky_score}%`);

      if (onLocationClick) {
        marker.on('click', () => onLocationClick(location.id));
      }

      markersRef.current.push(marker);
    });

    // Fit bounds if we have locations
    if (locations.length > 0) {
      const bounds = L.latLngBounds(
        locations.map(loc => [loc.latitude, loc.longitude])
      );
      mapRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [locations, onLocationClick]);

  return (
    <div
      ref={mapContainerRef}
      className="w-full h-full rounded-lg shadow-lg"
      style={{ minHeight: '500px' }}
    />
  );
}
