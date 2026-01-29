import { useRef, useEffect, useState } from 'react';
import { Geocoder } from '@mapbox/search-js-react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { MapPin, Target, Layers, Navigation, HelpCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MapboxAccessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN;

export default function AddressPicker({ onAddressSelect, initialValue = '' }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [inputValue, setInputValue] = useState(initialValue);
  const [selectedAddress, setSelectedAddress] = useState(initialValue);
  const [isMapLoading, setIsMapLoading] = useState(false);
  const [clickedCoordinates, setClickedCoordinates] = useState(null);
  const [mapStyle, setMapStyle] = useState('streets-v11'); // streets-v11 or satellite-streets-v11
  const [showTooltip, setShowTooltip] = useState(true);

  // Initialize the Mapbox map
  useEffect(() => {
    if (!MapboxAccessToken) return;

    mapboxgl.accessToken = MapboxAccessToken;
    const isDarkMode = document.documentElement.classList.contains('dark') || document.body.classList.contains('dark');

    mapRef.current = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: `mapbox://styles/mapbox/${mapStyle}`,
      center: [67.0011, 24.8607], // Default center for Pakistan
      zoom: 12, // Higher default zoom
    });

    mapRef.current.addControl(new mapboxgl.NavigationControl(), 'bottom-right');

    mapRef.current.on('click', async (e) => {
      await handleMapClick([e.lngLat.lng, e.lngLat.lat]);
    });

    mapRef.current.on('mouseenter', () => {
      mapRef.current.getCanvas().style.cursor = 'crosshair';
    });

    mapRef.current.on('mouseleave', () => {
      mapRef.current.getCanvas().style.cursor = '';
    });

    // Auto-zooming if initial coordinate is provided (though we don't have it here yet)

    return () => {
      if (mapRef.current) mapRef.current.remove();
    };
  }, []);

  // Handle style toggle
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setStyle(`mapbox://styles/mapbox/${mapStyle}`);
    }
  }, [mapStyle]);

  // Extract city from Mapbox geocoding result
  const extractCity = (result) => {
    if (!result) return null;

    if (result.context && Array.isArray(result.context)) {
      const placeContext = result.context.find(ctx => {
        const placeTypes = Array.isArray(ctx.place_type) ? ctx.place_type : [ctx.place_type];
        return placeTypes.includes('place');
      });

      if (placeContext && placeContext.text) return placeContext.text;

      const districtContext = result.context.find(ctx => {
        const placeTypes = Array.isArray(ctx.place_type) ? ctx.place_type : [ctx.place_type];
        return placeTypes.includes('district');
      });

      if (districtContext && districtContext.text) return districtContext.text;

      const localityContext = result.context.find(ctx => {
        const placeTypes = Array.isArray(ctx.place_type) ? ctx.place_type : [ctx.place_type];
        return placeTypes.includes('locality');
      });

      if (localityContext && localityContext.text) return localityContext.text;
    }

    const fullAddress = result.place_name || result.properties?.full_address || '';
    if (fullAddress) {
      const addressParts = fullAddress.split(',').map(part => part.trim());
      const nonCityTerms = ['Pakistan', 'PK', 'Province', 'State', 'Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'KPK', 'Balochistan', 'Gilgit-Baltistan', 'GB', 'Azad Kashmir', 'AJK'];

      for (let i = addressParts.length - 3; i >= 0; i--) {
        const candidate = addressParts[i];
        if (candidate && !nonCityTerms.some(term => candidate.toLowerCase().includes(term.toLowerCase()))) {
          if (!candidate.match(/^\d+$/)) return candidate;
        }
      }
    }

    return null;
  };

  const handleRetrieve = (result) => {
    const { geometry, properties } = result;
    // Mapbox sometimes includes place names that are more useful than "full_address"
    const address = result.place_name || properties.full_address || properties.name;
    const city = extractCity(result);

    setSelectedAddress(address);
    setInputValue(address);
    setClickedCoordinates(geometry.coordinates);

    updateMapMarker(geometry.coordinates, address);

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

  const handleMapClick = async (coordinates) => {
    setIsMapLoading(true);
    setShowTooltip(false);

    try {
      const geocodeResult = await reverseGeocode(coordinates);
      const address = geocodeResult.address;
      const city = geocodeResult.city;

      setSelectedAddress(address);
      setInputValue(address);
      setClickedCoordinates(coordinates);

      updateMapMarker(coordinates, address);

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
      const fallbackAddress = `Precise Location: ${coordinates[0].toFixed(5)}, ${coordinates[1].toFixed(5)}`;
      setSelectedAddress(fallbackAddress);
      setInputValue(fallbackAddress);
      updateMapMarker(coordinates, fallbackAddress);

      if (onAddressSelect) {
        onAddressSelect({
          address: fallbackAddress,
          coordinates: coordinates,
          placeName: 'Manually Set Location',
          city: null,
          source: 'map_click'
        });
      }
    } finally {
      setIsMapLoading(false);
    }
  };

  const reverseGeocode = async (coordinates) => {
    if (!MapboxAccessToken) return { address: 'Custom Location', city: null };

    try {
      // Limit to Pakistan and include more detailed types
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${coordinates[0]},${coordinates[1]}.json?access_token=${MapboxAccessToken}&types=address,place,neighborhood,poi&country=pk&limit=1`
      );

      const data = await response.json();

      if (data.features && data.features.length > 0) {
        const feature = data.features[0];
        const address = feature.place_name;
        const city = extractCity(feature);
        return { address, city, feature };
      }
    } catch (error) {
      console.error("Geocoding failed:", error);
    }

    return { address: 'Custom Location', city: null };
  };

  const updateMapMarker = (coordinates, address) => {
    if (!mapRef.current) return;

    mapRef.current.flyTo({
      center: coordinates,
      zoom: 16, // Zoom in closer for precision
      essential: true,
      padding: { top: 0, bottom: 50, left: 0, right: 0 }
    });

    if (markerRef.current) markerRef.current.remove();

    // Create a custom element for the marker to make it look premium
    const el = document.createElement('div');
    el.className = 'custom-marker';
    el.innerHTML = `
      <div style="background-color: #38b6ff; width: 40px; height: 40px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.3); animation: bounce 0.5s ease;">
        <div style="width: 12px; height: 12px; background: white; border-radius: 50%; transform: rotate(45deg);"></div>
      </div>
    `;

    markerRef.current = new mapboxgl.Marker({
      element: el,
      draggable: true
    })
      .setLngLat(coordinates)
      .addTo(mapRef.current);

    const popup = new mapboxgl.Popup({ offset: 35, closeButton: false })
      .setHTML(`<div style="padding: 10px; font-weight: bold; font-family: sans-serif; color: #1e293b;">${address}</div>`);

    markerRef.current.setPopup(popup);
    markerRef.current.togglePopup();

    markerRef.current.on('dragend', () => {
      const newCoordinates = markerRef.current.getLngLat();
      handleMapClick([newCoordinates.lng, newCoordinates.lat]);
    });
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported');
      return;
    }

    setIsMapLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        handleMapClick([position.coords.longitude, position.coords.latitude]);
      },
      () => setIsMapLoading(false)
    );
  };

  return (
    <div className="space-y-4">
      {/* Search Header */}
      <div className="flex flex-col gap-3">
        <div className="relative group">
          <Geocoder
            accessToken={MapboxAccessToken}
            value={inputValue}
            onChange={setInputValue}
            onRetrieve={handleRetrieve}
            map={mapRef.current}
            mapboxgl={mapboxgl}
            marker={false}
            options={{
              country: 'PK',
              language: 'en',
              placeholder: 'Search clinic address or landmark...',
              proximity: clickedCoordinates ? { longitude: clickedCoordinates[0], latitude: clickedCoordinates[1] } : undefined
            }}
            theme={{
              variables: {
                fontFamily: 'inherit',
                unit: '16px',
                borderRadius: '1.25rem',
                appearance: 'none',
                boxShadow: '0 4px 15px rgba(0,0,0,0.05)',
              }
            }}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={getCurrentLocation}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-[#38b6ff] rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-blue-100 transition-all border border-blue-100 dark:border-blue-800"
          >
            <Target className="h-4 w-4" />
            My Location
          </button>

          <button
            type="button"
            onClick={() => setMapStyle(mapStyle === 'streets-v11' ? 'satellite-streets-v11' : 'streets-v11')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-widest transition-all border ${mapStyle === 'satellite-streets-v11'
              ? 'bg-emerald-500 text-white border-emerald-400'
              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-100 dark:border-slate-700'
              }`}
          >
            <Layers className="h-4 w-4" />
            {mapStyle === 'streets-v11' ? 'Satellite View' : 'Streets View'}
          </button>

          {isMapLoading && (
            <div className="flex items-center gap-2 text-xs font-bold text-blue-500 animate-pulse bg-blue-50 dark:bg-blue-950/20 px-3 py-2 rounded-lg">
              <Navigation className="h-3 w-3 animate-spin" />
              PINPOINTING...
            </div>
          )}
        </div>
      </div>

      {/* Map Content */}
      <div className="relative group">
        <div
          ref={mapContainerRef}
          className="h-[400px] w-full rounded-[2.5rem] border-4 border-white dark:border-slate-800 overflow-hidden shadow-2xl transition-all duration-500 group-hover:border-[#38b6ff]/20"
        />

        {/* Floating Instruction */}
        {showTooltip && !clickedCoordinates && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md px-6 py-4 rounded-3xl shadow-2xl border border-blue-100 dark:border-blue-800 pointer-events-none animate-bounce">
            <div className="flex items-center gap-3">
              <MapPin className="h-6 w-6 text-[#38b6ff]" />
              <div className="text-left">
                <p className="font-black text-slate-900 dark:text-slate-100 uppercase tracking-tighter leading-tight">Precision Mode</p>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Click map for exact spot</p>
              </div>
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-6 left-6 flex flex-col gap-2">
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              <HelpCircle className="w-3 h-3 text-[#38b6ff]" />
              <span>Drag pin to adjust</span>
            </div>
          </div>
        </div>
      </div>

      {/* Selected Result Display */}
      {selectedAddress && (
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/20 dark:to-teal-950/20 border border-emerald-100 dark:border-emerald-900/30 rounded-[2rem] p-6 shadow-sm animate-in fade-in slide-in-from-top-2 duration-500">
          <div className="flex items-start gap-4">
            <div className="h-12 w-12 rounded-2xl bg-white dark:bg-emerald-900/40 flex items-center justify-center shadow-md">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-[0.2em] mb-1">Clinic Verified Location</p>
              <p className="text-sm font-black text-slate-800 dark:text-slate-100 leading-snug">{selectedAddress}</p>
              {clickedCoordinates && (
                <div className="mt-3 flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <span className="bg-white dark:bg-slate-800 px-2 py-1 rounded-md shadow-sm">Lat: {clickedCoordinates[1].toFixed(6)}</span>
                  <span className="bg-white dark:bg-slate-800 px-2 py-1 rounded-md shadow-sm">Lng: {clickedCoordinates[0].toFixed(6)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Global Style Injection for Pin Animation */}
      <style>{`
        @keyframes bounce {
          0%, 20%, 53%, 80%, 100% { transform: translateY(0) rotate(-45deg); }
          40%, 43% { transform: translateY(-30px) rotate(-45deg); }
          70% { transform: translateY(-15px) rotate(-45deg); }
          90% { transform: translateY(-4px) rotate(-45deg); }
        }
        .custom-marker {
          cursor: pointer;
        }
        .mapboxgl-popup-content {
          border-radius: 12px;
          border: none;
          box-shadow: 0 10px 25px rgba(0,0,0,0.1);
        }
      `}</style>

      {/* Hidden inputs for form submission compatibility */}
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
