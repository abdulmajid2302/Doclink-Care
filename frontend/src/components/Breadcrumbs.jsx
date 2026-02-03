import React from 'react';
import { ChevronRight, Home } from 'lucide-react';

const Breadcrumbs = ({ items = [], onNavigate, homeLabel = "Dashboard", homeAction = "doctors" }) => {
    return (
        <nav className="flex mb-6 animate-in fade-in slide-in-from-left-4 duration-500" aria-label="Breadcrumb">
            <ol className="inline-flex items-center space-x-1 md:space-x-3 bg-white dark:bg-slate-900 px-4 py-2 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 transition-colors duration-300">
                <li className="inline-flex items-center">
                    <button
                        onClick={() => onNavigate(homeAction)}
                        className="inline-flex items-center text-sm font-medium text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-[#38b6ff] transition-colors"
                    >
                        <Home className="w-4 h-4 mr-2 translate-y-[2px]" />
                        {homeLabel}
                    </button>
                </li>
                {items.map((item, index) => (
                    <li key={index}>
                        <div className="flex items-center">
                            <ChevronRight className="w-4 h-4 text-gray-300 dark:text-slate-700 mx-1" />
                            {index === items.length - 1 ? (
                                <span className="ml-1 text-sm font-bold text-[#38b6ff] md:ml-2">
                                    {item.label}
                                </span>
                            ) : (
                                <button
                                    onClick={() => item.action && item.action()}
                                    className="ml-1 text-sm font-medium text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-[#38b6ff] md:ml-2 transition-colors"
                                >
                                    {item.label}
                                </button>
                            )}
                        </div>
                    </li>
                ))}
            </ol>
        </nav>
    );
};

export default Breadcrumbs;
