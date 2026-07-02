import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, ChevronDown } from 'lucide-react';
import { filterPakistaniCities, matchPakistaniCity, isKnownPakistaniCity } from '../../utils/pakistaniCities';

const CitySelect = ({
    name = 'city',
    value = '',
    onChange,
    error,
    placeholder = 'Type city name (min 2 letters)',
    required = false,
    hint,
}) => {
    const [query, setQuery] = useState(value || '');
    const [open, setOpen] = useState(false);
    const [highlightIndex, setHighlightIndex] = useState(0);
    const containerRef = useRef(null);

    useEffect(() => {
        setQuery(value || '');
    }, [value]);

    const suggestions = useMemo(() => filterPakistaniCities(query), [query]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectCity = (city) => {
        const matched = matchPakistaniCity(city);
        setQuery(matched);
        setOpen(false);
        onChange?.(matched);
    };

    const handleInputChange = (e) => {
        const next = e.target.value;
        setQuery(next);
        setOpen(true);
        setHighlightIndex(0);
        onChange?.(next);
    };

    const handleKeyDown = (e) => {
        if (!open || suggestions.length === 0) {
            if (e.key === 'ArrowDown' && query.trim().length >= 2) setOpen(true);
            return;
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlightIndex((i) => Math.min(i + 1, suggestions.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlightIndex((i) => Math.max(i - 1, 0));
        } else if (e.key === 'Enter' && suggestions[highlightIndex]) {
            e.preventDefault();
            selectCity(suggestions[highlightIndex]);
        } else if (e.key === 'Escape') {
            setOpen(false);
        }
    };

    const handleBlur = () => {
        if (query.trim().length >= 2) {
            const matched = matchPakistaniCity(query);
            if (isKnownPakistaniCity(matched)) {
                setQuery(matched);
                onChange?.(matched);
            }
        }
    };

    return (
        <div ref={containerRef} className="relative">
            <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                <input
                    type="text"
                    name={name}
                    value={query}
                    onChange={handleInputChange}
                    onFocus={() => query.trim().length >= 2 && setOpen(true)}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    required={required}
                    autoComplete="off"
                    placeholder={placeholder}
                    className={`w-full pl-10 pr-10 py-3 rounded-lg border ${
                        error
                            ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10'
                            : 'border-gray-300 dark:border-slate-700 focus:ring-[#38b6ff] bg-white dark:bg-slate-800'
                    } focus:ring-2 focus:border-transparent text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500`}
                />
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>

            {hint && !error && (
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">{hint}</p>
            )}

            {open && suggestions.length > 0 && (
                <ul className="absolute z-50 mt-1 w-full max-h-52 overflow-y-auto bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl shadow-xl py-1">
                    {suggestions.map((city, index) => (
                        <li key={city}>
                            <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => selectCity(city)}
                                className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors ${
                                    index === highlightIndex
                                        ? 'bg-[#38b6ff]/10 text-[#38b6ff]'
                                        : 'text-slate-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800'
                                }`}
                            >
                                {city}
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {open && query.trim().length >= 2 && suggestions.length === 0 && (
                <div className="absolute z-50 mt-1 w-full px-4 py-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl shadow-lg text-sm text-gray-500">
                    No matching city — pick the closest from the list
                </div>
            )}

            {error && (
                <p className="mt-1 text-sm text-red-600">{error}</p>
            )}
        </div>
    );
};

export default CitySelect;
