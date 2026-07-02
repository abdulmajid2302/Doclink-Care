import { useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, ChevronDown } from 'lucide-react';
import { filterPakistaniCities } from '../../utils/pakistaniCities';

const CitySelect = ({
    name = 'city',
    value = '',
    onChange,
    error,
    placeholder = 'Select city from dropdown',
    required = false,
    hint,
}) => {
    const [selectedCity, setSelectedCity] = useState(value || '');
    const [query, setQuery] = useState('');
    const [open, setOpen] = useState(false);
    const [highlightIndex, setHighlightIndex] = useState(0);
    const [isFiltering, setIsFiltering] = useState(false);
    const containerRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        setSelectedCity(value || '');
        if (!isFiltering) {
            setQuery('');
        }
    }, [value, isFiltering]);

    const suggestions = useMemo(() => filterPakistaniCities(query), [query]);

    useEffect(() => {
        setHighlightIndex(0);
    }, [suggestions]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setOpen(false);
                setIsFiltering(false);
                setQuery('');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectCity = (city) => {
        setSelectedCity(city);
        setQuery('');
        setIsFiltering(false);
        setOpen(false);
        onChange?.(city);
    };

    const openDropdown = () => {
        setOpen(true);
        setIsFiltering(true);
        inputRef.current?.focus();
    };

    const handleInputChange = (e) => {
        setQuery(e.target.value);
        setIsFiltering(true);
        setOpen(true);
    };

    const handleFocus = () => {
        setOpen(true);
        setIsFiltering(true);
    };

    const handleBlur = () => {
        window.setTimeout(() => {
            if (!containerRef.current?.contains(document.activeElement)) {
                setOpen(false);
                setIsFiltering(false);
                setQuery('');
            }
        }, 120);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!open) setOpen(true);
            setHighlightIndex((i) => Math.min(i + 1, suggestions.length - 1));
            return;
        }
        if (!open || suggestions.length === 0) return;

        if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlightIndex((i) => Math.max(i - 1, 0));
        } else if (e.key === 'Enter' && suggestions[highlightIndex]) {
            e.preventDefault();
            selectCity(suggestions[highlightIndex]);
        } else if (e.key === 'Escape') {
            setOpen(false);
            setIsFiltering(false);
            setQuery('');
        }
    };

    const displayValue = isFiltering ? query : selectedCity;

    return (
        <div ref={containerRef} className="relative">
            <input type="hidden" name={name} value={selectedCity} readOnly />

            <div className="relative">
                <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none z-10" />
                <input
                    ref={inputRef}
                    type="text"
                    value={displayValue}
                    onChange={handleInputChange}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    onKeyDown={handleKeyDown}
                    required={required && !selectedCity}
                    autoComplete="off"
                    placeholder={placeholder}
                    aria-expanded={open}
                    aria-haspopup="listbox"
                    aria-autocomplete="list"
                    className={`w-full pl-10 pr-10 py-3 rounded-lg border ${
                        error
                            ? 'border-red-300 focus:border-red-500 focus:ring-red-500 bg-red-50 dark:bg-red-900/10'
                            : selectedCity && !isFiltering
                                ? 'border-[#7ed957]/50 focus:ring-[#38b6ff] bg-white dark:bg-slate-800'
                                : 'border-gray-300 dark:border-slate-700 focus:ring-[#38b6ff] bg-white dark:bg-slate-800'
                    } focus:ring-2 focus:border-transparent text-[#0f172a] dark:text-slate-200 font-medium placeholder:text-gray-400 dark:placeholder:text-slate-500`}
                />
                <button
                    type="button"
                    onClick={() => (open ? setOpen(false) : openDropdown())}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-[#38b6ff] hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors"
                    aria-label="Open city list"
                    tabIndex={-1}
                >
                    <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
            </div>

            {hint && !error && (
                <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">{hint}</p>
            )}

            {open && suggestions.length > 0 && (
                <ul
                    role="listbox"
                    className="absolute z-50 mt-1 w-full max-h-52 overflow-y-auto bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl shadow-xl py-1"
                >
                    {!query.trim() && (
                        <li className="px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                            Select a city
                        </li>
                    )}
                    {suggestions.map((city, index) => (
                        <li key={city} role="option" aria-selected={city === selectedCity}>
                            <button
                                type="button"
                                onMouseDown={(e) => e.preventDefault()}
                                onClick={() => selectCity(city)}
                                className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors ${
                                    index === highlightIndex
                                        ? 'bg-[#38b6ff]/10 text-[#38b6ff]'
                                        : city === selectedCity
                                            ? 'bg-[#7ed957]/10 text-[#7ed957]'
                                            : 'text-slate-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800'
                                }`}
                            >
                                {city}
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {open && query.trim().length > 0 && suggestions.length === 0 && (
                <div className="absolute z-50 mt-1 w-full px-4 py-3 bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl shadow-lg text-sm text-gray-500">
                    No matching city — try another spelling or pick from the full list
                </div>
            )}

            {error && (
                <p className="mt-1 text-sm text-red-600">{error}</p>
            )}
        </div>
    );
};

export default CitySelect;
