import { useCallback, useEffect, useRef, useState } from 'react';
import { GoogleMap, useJsApiLoader, Autocomplete } from '@react-google-maps/api';
import { MapPin, Navigation, X, Loader2, Search, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  acquirePreciseGpsCoordinates,
  resolveCityName,
  getCityCoords,
  DEFAULT_CITY,
} from '../../utils/locationUtils';

const libraries = ['places'];
const GOOGLE_MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

const mapOptions = {
  disableDefaultUI: true,
  zoomControl: true,
  gestureHandling: 'greedy',
  styles: [
    { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  ],
};

const extractCityFromGeocodeResult = (result) => {
  if (!result?.address_components) return '';
  for (const component of result.address_components) {
    if (component.types.includes('locality')) {
      const matched = resolveCityName(component.long_name);
      if (matched) return matched;
    }
  }
  for (const component of result.address_components) {
    if (component.types.includes('administrative_area_level_2')) {
      const matched = resolveCityName(component.long_name);
      if (matched) return matched;
    }
  }
  return '';
};

/**
 * Foodpanda / InDrive style location picker — move the map, pin stays centered.
 */
const LocationPinPickerModal = ({
  isOpen,
  onClose,
  onConfirm,
  initialLat,
  initialLng,
  initialCity = '',
  title = 'Set your location',
  subtitle = 'Move the map to place the pin on your exact spot',
  confirmLabel = 'Confirm location',
  isRTL = false,
}) => {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: GOOGLE_MAPS_KEY,
    libraries,
  });

  const mapRef = useRef(null);
  const geocodeTimer = useRef(null);
  const [autocomplete, setAutocomplete] = useState(null);
  const [searchValue, setSearchValue] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState(initialCity || '');
  const [center, setCenter] = useState(() => {
    if (initialLat && initialLng) return { lat: initialLat, lng: initialLng };
    const fallback = getCityCoords(initialCity || DEFAULT_CITY);
    return { lat: fallback.lat, lng: fallback.lng };
  });
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isGpsLoading, setIsGpsLoading] = useState(false);
  const [zoom, setZoom] = useState(initialLat ? 17 : 13);

  const reverseGeocodeCenter = useCallback(async (lat, lng) => {
    if (!window.google?.maps) return;
    setIsGeocoding(true);
    try {
      const geocoder = new window.google.maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });
      if (response.results?.length) {
        const result = response.results[0];
        setAddress(result.formatted_address || '');
        const resolvedCity = extractCityFromGeocodeResult(result);
        if (resolvedCity) setCity(resolvedCity);
      } else {
        setAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      }
    } catch {
      setAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } finally {
      setIsGeocoding(false);
    }
  }, []);

  const scheduleGeocode = useCallback((lat, lng) => {
    if (geocodeTimer.current) clearTimeout(geocodeTimer.current);
    geocodeTimer.current = setTimeout(() => reverseGeocodeCenter(lat, lng), 400);
  }, [reverseGeocodeCenter]);

  const onMapLoad = useCallback((map) => {
    mapRef.current = map;
    const c = map.getCenter();
    if (c) scheduleGeocode(c.lat(), c.lng());
  }, [scheduleGeocode]);

  const onMapIdle = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    if (!c) return;
    const lat = c.lat();
    const lng = c.lng();
    setCenter({ lat, lng });
    scheduleGeocode(lat, lng);
  }, [scheduleGeocode]);

  useEffect(() => {
    if (!isOpen || !isLoaded || !mapRef.current) return;
    if (initialLat && initialLng) {
      mapRef.current.panTo({ lat: initialLat, lng: initialLng });
      mapRef.current.setZoom(17);
      scheduleGeocode(initialLat, initialLng);
    }
  }, [isOpen, isLoaded, initialLat, initialLng, scheduleGeocode]);

  const handleUseGps = async () => {
    setIsGpsLoading(true);
    try {
      const pos = await acquirePreciseGpsCoordinates({ forceFresh: true });
      setCenter({ lat: pos.lat, lng: pos.lng });
      setZoom(17);
      mapRef.current?.panTo({ lat: pos.lat, lng: pos.lng });
      mapRef.current?.setZoom(17);
      await reverseGeocodeCenter(pos.lat, pos.lng);
      if (typeof pos.accuracy === 'number') {
        toast.success(`GPS locked (~${Math.round(pos.accuracy)}m)`);
      }
    } catch {
      toast.error('Could not get GPS. Allow location or drag the map manually.');
    } finally {
      setIsGpsLoading(false);
    }
  };

  const onPlaceChanged = () => {
    if (!autocomplete) return;
    const place = autocomplete.getPlace();
    if (!place?.geometry?.location) {
      toast.error('Address not found');
      return;
    }
    const lat = place.geometry.location.lat();
    const lng = place.geometry.location.lng();
    setCenter({ lat, lng });
    setZoom(17);
    mapRef.current?.panTo({ lat, lng });
    mapRef.current?.setZoom(17);
    setSearchValue(place.formatted_address || place.name || '');
    setAddress(place.formatted_address || '');
    const resolvedCity = extractCityFromGeocodeResult(place);
    if (resolvedCity) setCity(resolvedCity);
  };

  const handleConfirm = () => {
    const map = mapRef.current;
    const c = map?.getCenter();
    const lat = c?.lat() ?? center.lat;
    const lng = c?.lng() ?? center.lng;
    const finalCity = resolveCityName(city) || city || DEFAULT_CITY;

    onConfirm?.({
      lat,
      lng,
      city: finalCity,
      address: address || searchValue || finalCity,
    });
    onClose?.();
  };

  useEffect(() => {
    if (!isOpen || !isLoaded || loadError) return;
    if (initialLat && initialLng) return;

    let cancelled = false;
    (async () => {
      setIsGpsLoading(true);
      try {
        const pos = await acquirePreciseGpsCoordinates({ forceFresh: true });
        if (cancelled) return;
        setCenter({ lat: pos.lat, lng: pos.lng });
        setZoom(17);
        mapRef.current?.panTo({ lat: pos.lat, lng: pos.lng });
        mapRef.current?.setZoom(17);
        await reverseGeocodeCenter(pos.lat, pos.lng);
      } catch {
        // User can drag map or search manually
      } finally {
        if (!cancelled) setIsGpsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [isOpen, isLoaded, loadError, initialLat, initialLng, reverseGeocodeCenter]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100001] flex flex-col bg-white dark:bg-slate-950">
      {/* Header */}
      <div className={`shrink-0 flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-950 ${isRTL ? 'flex-row-reverse' : ''}`}>
        <div className={`min-w-0 ${isRTL ? 'text-right' : 'text-left'}`}>
          <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">{title}</h2>
          <p className="text-[10px] font-bold text-slate-400 mt-0.5">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Search */}
      {isLoaded && !loadError && (
        <div className="shrink-0 px-4 py-3 space-y-2 bg-white dark:bg-slate-950 border-b border-slate-50 dark:border-slate-800">
          <Autocomplete
            onLoad={setAutocomplete}
            onPlaceChanged={onPlaceChanged}
            options={{
              componentRestrictions: { country: 'pk' },
              fields: ['address_components', 'geometry', 'formatted_address', 'name'],
            }}
          >
            <div className="relative">
              <Search className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 ${isRTL ? 'right-3' : 'left-3'}`} />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search area, street, or landmark..."
                className={`w-full py-3 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl text-sm font-bold text-slate-800 dark:text-slate-200 outline-none focus:border-[#38b6ff] ${isRTL ? 'pr-10 pl-4 text-right' : 'pl-10 pr-4'}`}
              />
            </div>
          </Autocomplete>
          <button
            type="button"
            onClick={handleUseGps}
            disabled={isGpsLoading}
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#38b6ff]/10 text-[#38b6ff] border border-[#38b6ff]/20 text-[10px] font-black uppercase tracking-widest ${isRTL ? 'flex-row-reverse' : ''}`}
          >
            {isGpsLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
            Use my current GPS
          </button>
        </div>
      )}

      {/* Map + center pin */}
      <div className="relative flex-1 min-h-[240px]">
        {loadError && (
          <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-red-500 text-sm font-bold">
            Map failed to load. Check VITE_GOOGLE_MAPS_API_KEY.
          </div>
        )}
        {!isLoaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-100 dark:bg-slate-900">
            <Loader2 className="w-8 h-8 text-[#38b6ff] animate-spin" />
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Loading map...</p>
          </div>
        )}
        {isLoaded && !loadError && (
          <GoogleMap
            mapContainerStyle={{ width: '100%', height: '100%' }}
            center={center}
            zoom={zoom}
            onLoad={onMapLoad}
            onIdle={onMapIdle}
            options={mapOptions}
          />
        )}

        {/* Fixed center pin (Foodpanda style) */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-10">
          <div className="relative -mt-8 flex flex-col items-center">
            <MapPin className="w-10 h-10 text-[#38b6ff] drop-shadow-lg fill-[#38b6ff]" strokeWidth={1.5} />
            <div className="w-3 h-1.5 bg-black/20 rounded-full blur-[2px] mt-0.5" />
          </div>
        </div>

        {isGeocoding && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 bg-white/95 dark:bg-slate-900/95 rounded-full shadow-lg text-[10px] font-black text-[#38b6ff] uppercase tracking-widest">
            <Loader2 className="w-3 h-3 animate-spin" />
            Updating address...
          </div>
        )}
      </div>

      {/* Bottom confirm sheet */}
      <div className="shrink-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-white dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
        <div className={`flex items-start gap-3 mb-4 ${isRTL ? 'flex-row-reverse text-right' : ''}`}>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
              {city ? `${city} · Pin location` : 'Pin location'}
            </p>
            <p className="text-sm font-bold text-slate-800 dark:text-slate-100 leading-snug line-clamp-2">
              {address || 'Move the map to set your exact spot'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isGeocoding}
          className="w-full py-4 rounded-2xl bg-[#38b6ff] hover:bg-blue-500 text-white font-black uppercase tracking-widest text-xs shadow-lg shadow-blue-500/25 disabled:opacity-60 transition-all active:scale-[0.98]"
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  );
};

export default LocationPinPickerModal;
