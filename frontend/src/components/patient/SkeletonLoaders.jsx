import React from 'react';
import Skeleton from '../common/Skeleton';

export const DoctorCardSkeleton = () => (
    <div className="group relative bg-white dark:bg-slate-900 rounded-[2.5rem] md:rounded-[3.5rem] border border-slate-100 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col md:flex-row h-full animate-pulse">
        {/* Visual Anchor - Left Side */}
        <div className="md:w-2/5 relative bg-slate-50 dark:bg-slate-800/50 h-48 md:h-full">
            <Skeleton className="w-full h-full" variant="rect" />
            <div className="absolute top-6 left-6 z-20 flex items-center gap-2 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md px-4 py-2 rounded-2xl w-16 h-8">
                <Skeleton className="w-full h-full" variant="text" />
            </div>
        </div>

        {/* Content Area - Right Side */}
        <div className="md:w-3/5 p-8 md:p-10 flex flex-col h-full bg-white dark:bg-slate-900/90 relative z-10">
            <div className="flex-1">
                <div className="flex justify-between items-start mb-6">
                    <div className="space-y-2 w-2/3">
                        <Skeleton className="h-8 w-full" variant="text" />
                        <Skeleton className="h-4 w-1/2" variant="text" />
                    </div>
                    <Skeleton className="w-12 h-12 rounded-2xl" variant="rect" />
                </div>

                {/* Professional Stats Grid */}
                <div className="grid grid-cols-2 gap-6 mb-8">
                    <div className="flex items-center gap-3">
                        <Skeleton className="w-10 h-10 rounded-xl" variant="rect" />
                        <div className="space-y-1 w-full">
                            <Skeleton className="h-2 w-1/3" variant="text" />
                            <Skeleton className="h-4 w-2/3" variant="text" />
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <Skeleton className="w-10 h-10 rounded-xl" variant="rect" />
                        <div className="space-y-1 w-full">
                            <Skeleton className="h-2 w-1/3" variant="text" />
                            <Skeleton className="h-4 w-2/3" variant="text" />
                        </div>
                    </div>
                </div>

                {/* Quick Location Detail */}
                <div className="p-4 bg-slate-50 dark:bg-slate-800/80 rounded-2xl border border-slate-100 dark:border-slate-800 mb-8 flex items-center gap-4">
                    <Skeleton className="w-5 h-5 rounded-full" variant="circle" />
                    <div className="space-y-1 w-full flex-1">
                        <Skeleton className="h-3 w-1/2" variant="text" />
                        <Skeleton className="h-2 w-1/3" variant="text" />
                    </div>
                </div>
            </div>

            {/* Action Stack */}
            <div className="flex gap-4">
                <Skeleton className="flex-1 h-14 rounded-2xl" variant="rect" />
                <Skeleton className="w-16 h-14 rounded-2xl hidden sm:block" variant="rect" />
            </div>
        </div>
    </div>
);

export const AppointmentCardSkeleton = () => (
    <div className="group bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col animate-pulse">
        {/* Card Header */}
        <div className="p-8 pb-0 flex justify-between items-start">
            <div className="space-y-2 w-2/3">
                <Skeleton className="h-6 w-full" variant="text" />
                <Skeleton className="h-4 w-1/3" variant="text" />
            </div>
            <Skeleton className="w-20 h-8 rounded-xl" variant="rect" />
        </div>

        {/* Content Section */}
        <div className="p-8 space-y-6">
            <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800/50 space-y-2">
                    <Skeleton className="h-2 w-1/3" variant="text" />
                    <Skeleton className="h-4 w-2/3" variant="text" />
                </div>
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800/50 space-y-2">
                    <Skeleton className="h-2 w-1/3" variant="text" />
                    <Skeleton className="h-4 w-2/3" variant="text" />
                </div>
            </div>

            <div className="p-4 bg-blue-50/50 dark:bg-blue-900/10 rounded-2xl border border-blue-100/50 dark:border-blue-900/20 flex items-center gap-3">
                <Skeleton className="w-8 h-8 rounded-full" variant="circle" />
                <div className="space-y-1 flex-1">
                    <Skeleton className="h-3 w-1/2" variant="text" />
                </div>
            </div>
        </div>

        {/* Card Footer */}
        <div className="mt-auto p-4 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex gap-3">
            <Skeleton className="flex-1 h-12 rounded-xl" variant="rect" />
            <Skeleton className="w-12 h-12 rounded-xl" variant="rect" />
        </div>
    </div>
);

export const DoctorDashboardSkeleton = () => (
    <div className="space-y-10 pb-12 animate-pulse">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 w-1/2">
                <Skeleton className="h-12 w-full" variant="text" />
                <Skeleton className="h-6 w-2/3" variant="text" />
            </div>
            <Skeleton className="w-48 h-12 rounded-2xl" variant="rect" />
        </div>

        {/* Stats Overview */}
        <div className="space-y-6">
            <Skeleton className="h-8 w-32" variant="text" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {Array(4).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-32 rounded-[2rem]" variant="rect" />
                ))}
            </div>
        </div>

        {/* Analytics & Activity */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-8">
            <div className="xl:col-span-8 space-y-8">
                <Skeleton className="h-[450px] rounded-[2.5rem]" variant="rect" />
                <Skeleton className="h-[400px] rounded-[2.5rem]" variant="rect" />
            </div>
            <div className="xl:col-span-4 space-y-8">
                <Skeleton className="h-[300px] rounded-[2.5rem]" variant="rect" />
                <Skeleton className="h-[250px] rounded-[2.5rem]" variant="rect" />
            </div>
        </div>
    </div>
);

export const TableSkeleton = ({ rows = 5, cols = 4 }) => (
    <div className="w-full overflow-hidden animate-pulse">
        <div className="flex border-b border-gray-100 dark:border-slate-800 pb-4 mb-4">
            {Array(cols).fill(0).map((_, i) => (
                <Skeleton key={i} className="flex-1 h-4 mr-4" variant="text" />
            ))}
        </div>
        {Array(rows).fill(0).map((_, rowIndex) => (
            <div key={rowIndex} className="flex items-center py-4 border-b border-gray-50 dark:border-slate-800/50">
                {Array(cols).fill(0).map((_, colIndex) => (
                    <div key={colIndex} className="flex-1 mr-4">
                        <Skeleton className="h-4 w-3/4" variant="text" />
                    </div>
                ))}
            </div>
        ))}
    </div>
);
