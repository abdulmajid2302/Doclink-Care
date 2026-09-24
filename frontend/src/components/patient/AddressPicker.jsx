import { useRef, useState, useCallback, useEffect } from 'react';
import { GoogleMap, useJsApiLoader, Autocomplete, Marker, InfoWindow } from '@react-google-maps/api';
import { MapPin, Target, Layers, Navigation, HelpCircle, CheckCircle2, Loader2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage, TOAST } from '../../utils/toastMessages';
import { acquirePreciseGpsCoordinates } from '../../utils/locationUtils';

const libraries = ['places', 'marker'];
const mapContainerStyle = {
  width: '100%',
  height: '400px',
  borderRadius: '2.5rem',
};

const center = {
  lat: 24.8607, // Default center for Pakistan
  lng: 67.0011,
};

const options = {
  disableDefaultUI: false,
  zoomControl: true,
  mapTypeControl: false,
  scaleControl: true,
  streetViewControl: false,
  rotateControl: false,
  fullscreenControl: true,
  styles: [
    {
      "featureType": "poi",
      "elementType": "labels",
      "stylers": [{ "visibility": "off" }]
    }
  ]
};

const GoogleMapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

export default function AddressPicker({ onAddressSelect, initialValue = '' }) {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GoogleMapsApiKey,
    libraries,
  });

  const [map, setMap] = useState(null);
  const [autocomplete, setAutocomplete] = useState(null);
  const [inputValue, setInputValue] = useState(initialValue);
  const [selectedAddress, setSelectedAddress] = useState(initialValue);
  const [isMapLoading, setIsMapLoading] = useState(false);
  const [markerPosition, setMarkerPosition] = useState(null);
  const [showTooltip, setShowTooltip] = useState(true);

  const autocompleteRef = useRef(null);

  // Initialize marker if initialValue looks like it might have coordinates or we need to geocode it
  // But usually initialValue is just a string address. 
  // If we had coordinates passed in, we could set the marker.

  const onMapLoad = useCallback((map) => {
    setMap(map);
  }, []);

  const onAutocompleteLoad = (autocompleteInstance) => {
    setAutocomplete(autocompleteInstance);
  };

  const onPlaceChanged = () => {
    if (autocomplete !== null) {
      const place = autocomplete.getPlace();
      if (!place.geometry || !place.geometry.location) {
        toast.error(TOAST.locationNotFound);
        return;
      }

      const address = place.formatted_address;
      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();
      const coordinates = [lng, lat];

      const city = extractCityFromPlace(place);

      setSelectedAddress(address);
      setInputValue(address);
      setMarkerPosition({ lat, lng });

      if (map) {
        map.panTo({ lat, lng });
        map.setZoom(16);
      }

      if (onAddressSelect) {
        onAddressSelect({
          address,
          coordinates,
          placeName: place.name,
          city: city,
          source: 'geocoder'
        });
      }
    }
  };

  const extractCityFromPlace = (place) => {
    let city = null;
    if (place.address_components) {
      for (const component of place.address_components) {
        if (component.types.includes('locality')) {
          city = component.long_name;
          break;
        } else if (component.types.includes('administrative_area_level_2')) {
          city = component.long_name;
        }
      }
    }
    return city;
  };

  const handleMapClick = useCallback(async (e) => {
    const lat = e.latLng.lat();
    const lng = e.latLng.lng();
    const coordinates = [lng, lat];

    setIsMapLoading(true);
    setShowTooltip(false);

    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });

      if (response.results && response.results.length > 0) {
        const result = response.results[0];
        const address = result.formatted_address;
        const city = extractCityFromPlace(result);

        setSelectedAddress(address);
        setInputValue(address);
        setMarkerPosition({ lat, lng });

        if (onAddressSelect) {
          onAddressSelect({
            address,
            coordinates,
            placeName: address,
            city: city,
            source: 'map_click'
          });
        }
      } else {
        throw new Error("No results found");
      }
    } catch (error) {
      const fallbackAddress = `Precise Location: ${lng.toFixed(5)}, ${lat.toFixed(5)}`;
      setSelectedAddress(fallbackAddress);
      setInputValue(fallbackAddress);
      setMarkerPosition({ lat, lng });

      if (onAddressSelect) {
        onAddressSelect({
          address: fallbackAddress,
          coordinates,
          placeName: 'Manually Set Location',
          city: null,
          source: 'map_click'
        });
      }
    } finally {
      setIsMapLoading(false);
    }
  }, [onAddressSelect]);

  const getCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast.error(TOAST.locationUnsupported);
      return;
    }

    setIsMapLoading(true);
    try {
      const position = await acquirePreciseGpsCoordinates({ forceFresh: true });
      const lat = position.lat;
      const lng = position.lng;

      const latLng = {
        latLng: {
          lat: () => lat,
          lng: () => lng
        }
      };
      await handleMapClick(latLng);

      if (map) {
        map.panTo({ lat, lng });
        map.setZoom(17);
      }

      if (typeof position.accuracy === 'number') {
        toast.success(`Location pinned (~${Math.round(position.accuracy)}m)`);
      }
    } catch {
      toast.error(TOAST.locationDenied);
    } finally {
      setIsMapLoading(false);
    }
  };

  if (loadError) {
    return (
      <div className="p-10 text-center bg-red-50 text-red-600 rounded-3xl border border-red-100">
        <p className="font-bold">Error loading Google Maps</p>
        <p className="text-sm mt-2">{loadError.message}</p>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="h-[400px] w-full bg-slate-100 dark:bg-slate-800 rounded-[2.5rem] flex flex-col items-center justify-center gap-4 animate-pulse">
        <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
        <p className="font-bold text-slate-400 uppercase tracking-widest text-xs">Loading Medical Map...</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Search Header */}
      <div className="flex flex-col gap-3">
        <div className="relative group">
          <Autocomplete
            onLoad={onAutocompleteLoad}
            onPlaceChanged={onPlaceChanged}
            options={{
              componentRestrictions: { country: "pk" },
              fields: ["address_components", "geometry", "icon", "name", "formatted_address"],
            }}
          >
            <div className="relative">
              <input
                type="text"
                placeholder="Search clinic address or landmark..."
                className="w-full pl-12 pr-4 py-4 bg-white dark:bg-slate-900 rounded-[1.25rem] font-bold text-slate-800 dark:text-slate-200 outline-none border border-slate-100 dark:border-slate-800 focus:border-[#1a73e8]/50 transition-all shadow-sm"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            </div>
          </Autocomplete>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={getCurrentLocation}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-50 dark:bg-blue-900/20 text-[#1a73e8] rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-blue-100 transition-all border border-blue-100 dark:border-blue-800"
          >
            <Target className="h-4 w-4" />
            My Location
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
        <GoogleMap
          mapContainerStyle={mapContainerStyle}
          center={markerPosition || center}
          zoom={initialValue ? 16 : 12}
          onLoad={onMapLoad}
          onClick={handleMapClick}
          options={options}
        >
          {markerPosition && (
            <Marker
              position={markerPosition}
              draggable={true}
              onDragEnd={(e) => {
                const lat = e.latLng.lat();
                const lng = e.latLng.lng();
                handleMapClick({ latLng: { lat: () => lat, lng: () => lng } });
              }}
              animation={window.google.maps.Animation.DROP}
            />
          )}

          {markerPosition && selectedAddress && (
            <InfoWindow
              position={markerPosition}
              options={{ pixelOffset: new window.google.maps.Size(0, -30) }}
            >
              <div style={{ padding: '8px', fontWeight: 'bold', fontFamily: 'sans-serif', color: '#1e293b', maxWidth: '200px' }}>
                {selectedAddress}
              </div>
            </InfoWindow>
          )}
        </GoogleMap>

        {/* Legend */}
        <div className="absolute bottom-6 left-6 flex flex-col gap-2 z-10">
          <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md p-3 rounded-2xl shadow-lg border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              <HelpCircle className="w-3 h-3 text-[#1a73e8]" />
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
              {markerPosition && (
                <div className="mt-3 flex items-center gap-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  <span className="bg-white dark:bg-slate-800 px-2 py-1 rounded-md shadow-sm">Lat: {markerPosition.lat.toFixed(6)}</span>
                  <span className="bg-white dark:bg-slate-800 px-2 py-1 rounded-md shadow-sm">Lng: {markerPosition.lng.toFixed(6)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hidden inputs for form submission compatibility */}
      {markerPosition && (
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
            value={markerPosition.lat}
            readOnly
          />
          <input
            type="hidden"
            name="longitude"
            value={markerPosition.lng}
            readOnly
          />
        </>
      )}
    </div>
  );
}
