import React from 'react';
import Skeleton from '../common/Skeleton';

export const DoctorCardSkeleton = () => (
    <div className="group bg-white dark:bg-slate-900 rounded-[2rem] sm:rounded-[3rem] border border-slate-100 dark:border-slate-800 p-5 sm:p-8 shadow-sm flex flex-col gap-6 sm:gap-8 flex-1 animate-pulse">
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-center sm:items-start text-center sm:text-left">
            <div className="shrink-0 relative">
                <div className="w-20 h-20 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-2xl sm:rounded-[2rem] bg-slate-50 dark:bg-slate-800" />
            </div>
            <div className="flex-1 flex flex-col justify-center pt-2 w-full items-center sm:items-start">
                <div className="flex gap-2 mb-2 sm:mb-3">
                    <div className="w-16 sm:w-20 h-5 sm:h-6 bg-slate-50 dark:bg-slate-800 rounded-full" />
                    <div className="w-12 sm:w-16 h-5 sm:h-6 bg-slate-50 dark:bg-slate-800 rounded-full" />
                </div>
                <div className="w-40 sm:w-48 h-6 sm:h-8 bg-slate-50 dark:bg-slate-800 rounded-xl mb-2" />
                <div className="w-24 sm:w-32 h-3 sm:h-4 bg-slate-50 dark:bg-slate-800 rounded-xl" />
            </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <div className="bg-slate-50 dark:bg-slate-800 p-3 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl h-16 sm:h-20" />
            <div className="bg-slate-50 dark:bg-slate-800 p-3 sm:p-4 md:p-5 rounded-xl sm:rounded-2xl h-16 sm:h-20" />
        </div>

        <div className="pt-4 sm:pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4 sm:gap-6 mt-auto">
            <div className="w-full md:w-32 space-y-2 shrink-0 mb-1 md:mb-0">
                <div className="w-20 sm:w-24 h-2 sm:h-3 bg-slate-50 dark:bg-slate-800 rounded-xl" />
                <div className="w-full h-6 sm:h-8 bg-slate-50 dark:bg-slate-800 rounded-xl" />
            </div>
            <div className="flex flex-col sm:flex-row w-full md:w-auto gap-2.5 sm:gap-3 items-stretch md:items-center md:justify-end shrink-0">
                <div className="h-12 sm:h-14 md:h-16 w-full sm:w-36 bg-slate-50 dark:bg-slate-800 rounded-xl sm:rounded-2xl shrink-0" />
                <div className="h-12 sm:h-14 md:h-16 w-full sm:flex-1 md:flex-none md:w-[220px] lg:w-64 bg-slate-50 dark:bg-slate-800 rounded-xl sm:rounded-2xl shrink-0" />
            </div>
        </div>
    </div>
);

export const AppointmentCardSkeleton = () => (
    <div className="group w-full max-w-sm sm:max-w-none mx-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col animate-pulse">
        {/* Card Header */}
        <div className="p-4 pb-0 flex justify-between items-start">
            <div className="space-y-2 w-2/3">
                <Skeleton className="h-5 w-full" variant="text" />
                <Skeleton className="h-3 w-1/3" variant="text" />
            </div>
            <Skeleton className="w-16 h-6 rounded-lg" variant="rect" />
        </div>

        {/* Content Section */}
        <div className="p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800/50 space-y-1.5">
                    <Skeleton className="h-2 w-1/3" variant="text" />
                    <Skeleton className="h-3 w-2/3" variant="text" />
                </div>
                <div className="p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800/50 space-y-1.5">
                    <Skeleton className="h-2 w-1/3" variant="text" />
                    <Skeleton className="h-3 w-2/3" variant="text" />
                </div>
            </div>

            <div className="p-2.5 bg-blue-50/50 dark:bg-blue-900/10 rounded-lg border border-blue-100/50 dark:border-blue-900/20 flex items-center gap-2.5">
                <Skeleton className="w-7 h-7 rounded-full" variant="circle" />
                <div className="space-y-1 flex-1">
                    <Skeleton className="h-2.5 w-1/2" variant="text" />
                </div>
            </div>
        </div>

        {/* Card Footer */}
        <div className="mt-auto p-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex gap-2">
            <Skeleton className="flex-1 h-9 rounded-lg" variant="rect" />
            <Skeleton className="w-9 h-9 rounded-lg" variant="rect" />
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
