import { useRef, useEffect, useState } from 'react';
import { Geocoder } from '@mapbox/search-js-react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin, Target } from 'lucide-react';

const MapboxAccessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

export default function AddressPicker({ onAddressSelect, initialValue = '' }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [inputValue, setInputValue] = useState(initialValue);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [isMapLoading, setIsMapLoading] = useState(false);
  const [clickedCoordinates, setClickedCoordinates] = useState(null);

  // Initialize the Mapbox map
  useEffect(() => {
    if (!MapboxAccessToken) {
      return;
    }

    mapboxgl.accessToken = MapboxAccessToken;

    const isDarkMode = document.documentElement.classList.contains('dark') || document.body.classList.contains('dark');

    mapRef.current = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: isDarkMode ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/streets-v11',
      center: [67.0011, 24.8607], // Default center for Pakistan
      zoom: 10,
    });

    // Add map controls
    mapRef.current.addControl(new mapboxgl.NavigationControl(), 'bottom-right');

    // Add click listener to map
    mapRef.current.on('click', async (e) => {
      await handleMapClick([e.lngLat.lng, e.lngLat.lat]);
    });

    // Show cursor as pointer when hovering map
    mapRef.current.on('mouseenter', () => {
      mapRef.current.getCanvas().style.cursor = 'pointer';
    });

    mapRef.current.on('mouseleave', () => {
      mapRef.current.getCanvas().style.cursor = '';
    });

    return () => {
      if (mapRef.current) mapRef.current.remove();
    };
  }, []);

  // Extract city from Mapbox geocoding result (prioritize city over province)
  const extractCity = (result) => {
    if (!result) return null;

    // Mapbox geocoding response structure:
    // - result.context: array of context objects
    // - Each context has id, text, and place_type
    // - Priority order: place (city) > district > locality > postcode
    // - Avoid: region (province), country

    if (result.context && Array.isArray(result.context)) {
      // First priority: Look for 'place' type (city)
      const placeContext = result.context.find(ctx => {
        const placeTypes = Array.isArray(ctx.place_type) ? ctx.place_type : [ctx.place_type];
        return placeTypes.includes('place');
      });

      if (placeContext && placeContext.text) {
        return placeContext.text;
      }

      // Second priority: Look for 'district' type
      const districtContext = result.context.find(ctx => {
        const placeTypes = Array.isArray(ctx.place_type) ? ctx.place_type : [ctx.place_type];
        return placeTypes.includes('district');
      });

      if (districtContext && districtContext.text) {
        return districtContext.text;
      }

      // Third priority: Look for 'locality' type
      const localityContext = result.context.find(ctx => {
        const placeTypes = Array.isArray(ctx.place_type) ? ctx.place_type : [ctx.place_type];
        return placeTypes.includes('locality');
      });

      if (localityContext && localityContext.text) {
        return localityContext.text;
      }

      // Fourth priority: Look for 'postcode' area name (sometimes contains city info)
      const postcodeContext = result.context.find(ctx => {
        const placeTypes = Array.isArray(ctx.place_type) ? ctx.place_type : [ctx.place_type];
        return placeTypes.includes('postcode');
      });

      if (postcodeContext && postcodeContext.text) {
        // Extract city name from postcode area if possible
        const postcodeText = postcodeContext.text;
        // Sometimes postcode areas have city names
        if (postcodeText && !postcodeText.match(/^\d+$/)) {
          return postcodeText;
        }
      }
    }

    // Fallback: try to extract from place_name or full_address
    // Format: "Address, City, Province, Country"
    const fullAddress = result.place_name || result.properties?.full_address || '';
    if (fullAddress) {
      const addressParts = fullAddress.split(',').map(part => part.trim());

      // For Pakistan addresses, typical format is:
      // "Street, Area, City, Province, Pakistan"
      // We want the city (usually 3rd from end, or 2nd if no area)

      // Filter out known non-city terms
      const nonCityTerms = ['Pakistan', 'PK', 'Province', 'State', 'Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'KPK', 'Balochistan', 'Gilgit-Baltistan', 'GB', 'Azad Kashmir', 'AJK'];

      // Try from end, skip country and province
      for (let i = addressParts.length - 3; i >= 0; i--) {
        const candidate = addressParts[i];
        if (candidate && !nonCityTerms.some(term => candidate.toLowerCase().includes(term.toLowerCase()))) {
          // Check if it's not a number (postcode)
          if (!candidate.match(/^\d+$/)) {
            return candidate;
          }
        }
      }
    }

    return null;
  };

  // Handle address selection from the geocoder
  const handleRetrieve = (result) => {
    const { geometry, properties } = result;
    const address = properties.name || properties.full_address;
    const city = extractCity(result);

    setSelectedAddress(address);
    setInputValue(address);
    setClickedCoordinates(geometry.coordinates);

    updateMapMarker(geometry.coordinates, address, properties.name);

    // Send data back to parent form with city information
    if (onAddressSelect) {
      onAddressSelect({
        address,
        coordinates: geometry.coordinates,
        placeName: properties.name,
        city: city,
        source: 'geocoder'
      });
    }
  };

  // Handle manual map click
  const handleMapClick = async (coordinates) => {
    setIsMapLoading(true);

    try {
      // Get address from clicked coordinates (reverse geocoding)
      const geocodeResult = await reverseGeocode(coordinates);
      const address = geocodeResult.address;
      const city = geocodeResult.city;

      setSelectedAddress(address);
      setInputValue(address);
      setClickedCoordinates(coordinates);

      updateMapMarker(coordinates, address);

      // Send data back to parent form with city information
      if (onAddressSelect) {
        onAddressSelect({
          address,
          coordinates: coordinates,
          placeName: address,
          city: city,
          source: 'map_click'
        });
      }

    } catch (error) {
      // Still set location even if geocoding fails
      const fallbackAddress = `Location at ${coordinates[0].toFixed(4)}, ${coordinates[1].toFixed(4)}`;
      setSelectedAddress(fallbackAddress);
      setInputValue(fallbackAddress);

      updateMapMarker(coordinates, fallbackAddress);

      if (onAddressSelect) {
        onAddressSelect({
          address: fallbackAddress,
          coordinates: coordinates,
          placeName: 'Custom Location',
          city: null,
          source: 'map_click'
        });
      }
    } finally {
      setIsMapLoading(false);
    }
  };

  // Reverse geocoding: convert coordinates to address and extract city
  const reverseGeocode = async (coordinates) => {
    if (!MapboxAccessToken) {
      return { address: 'Custom Location', city: null };
    }

    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${coordinates[0]},${coordinates[1]}.json?access_token=${MapboxAccessToken}&types=address,place&country=pk`
      );

      const data = await response.json();

      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const address = feature.place_name || 'Custom Location';
        const city = extractCity(feature);
        return { address, city, feature };
      }
    } catch (error) {
      // Silently handle errors
    }

    return { address: 'Custom Location', city: null };
  };

  // Update map marker and view
  const updateMapMarker = (coordinates, address, placeName) => {
    if (!mapRef.current) return;

    // Fly to the selected location
    mapRef.current.flyTo({
      center: coordinates,
      zoom: 14,
      essential: true,
    });

    // Clear existing marker and add new one
    if (markerRef.current) markerRef.current.remove();

    markerRef.current = new mapboxgl.Marker({
      color: '#38b6ff',
      draggable: true
    })
      .setLngLat(coordinates)
      .addTo(mapRef.current);

    // Add popup with address
    const popup = new mapboxgl.Popup({ offset: 25 })
      .setText(address);

    markerRef.current.setPopup(popup);

    // When marker is dragged, update location
    markerRef.current.on('dragend', () => {
      const newCoordinates = markerRef.current.getLngLat();
      handleMapClick([newCoordinates.lng, newCoordinates.lat]);
    });
  };

  // Get current location button
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setIsMapLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates = [
          position.coords.longitude,
          position.coords.latitude
        ];
        handleMapClick(coordinates);
      },
      (error) => {
        setIsMapLoading(false);
        // Silently fail - user can use search instead
      }
    );
  };

  return (
    <div className="space-y-4">
      {/* Search and Location Controls */}
      <div className="space-y-3">
        <div className="relative">
          <Geocoder
            accessToken={MapboxAccessToken}
            value={inputValue}
            onChange={setInputValue}
            onRetrieve={handleRetrieve}
            map={mapRef.current}
            mapboxgl={mapboxgl}
            marker={false} // We'll handle markers manually
            options={{
              country: 'PK',
              language: 'en',
              placeholder: 'Search clinic address...',
              proximity: clickedCoordinates ? { longitude: clickedCoordinates[0], latitude: clickedCoordinates[1] } : undefined
            }}
            theme={{
              variables: {
                fontFamily: 'inherit',
                unit: '16px',
                borderRadius: '1rem',
                appearance: 'none',
              },
            }}
          />
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={getCurrentLocation}
            className="flex items-center gap-2 px-4 py-2 text-sm border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-300 transition-colors"
          >
            <MapPin className="h-4 w-4" />
            Use My Current Location
          </button>

          {isMapLoading && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-slate-400">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-[#38b6ff] border-t-transparent"></div>
              Loading location...
            </div>
          )}
        </div>
      </div>

      {/* Interactive Map Display */}
      <div className="relative">
        <div
          ref={mapContainerRef}
          className="h-96 w-full rounded-lg border border-gray-300 dark:border-slate-700 overflow-hidden shadow-inner"
        />

        {/* Click Instructions Overlay */}
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-4 py-2 rounded-lg shadow-lg border border-gray-200 dark:border-slate-700">
          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-[#38b6ff]" />
            <span className="font-medium text-slate-700 dark:text-slate-200">Click anywhere on the map to set location</span>
          </div>
        </div>
      </div>

      {/* Selected Location Details */}
      {selectedAddress && (
        <div className="bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900/30 rounded-lg p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <div className="h-8 w-8 rounded-full bg-green-100 dark:bg-green-900/40 flex items-center justify-center">
                <MapPin className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <div className="ml-3 flex-1">
              <h3 className="text-sm font-medium text-green-800 dark:text-green-300">
                Selected Clinic Location
              </h3>
              <div className="mt-1">
                <p className="text-sm text-green-700 dark:text-green-400 font-medium">{selectedAddress}</p>
                {clickedCoordinates && (
                  <p className="text-xs text-green-600 dark:text-green-500 mt-1">
                    Coordinates: {clickedCoordinates[1].toFixed(6)}°N, {clickedCoordinates[0].toFixed(6)}°E
                  </p>
                )}
              </div>
              <p className="mt-2 text-xs text-green-600 dark:text-green-500">
                ✓ Location saved. You can drag the blue marker to adjust or search for a different address.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Hidden inputs for form submission */}
      {clickedCoordinates && (
        <>
          <input
            type="hidden"
            name="address"
            value={selectedAddress}
            readOnly
          />
          <input
            type="hidden"
            name="latitude"
            value={clickedCoordinates[1]}
            readOnly
          />
          <input
            type="hidden"
            name="longitude"
            value={clickedCoordinates[0]}
            readOnly
          />
        </>
      )}
    </div>
  );
}