export const downloadCsv = (rows, headers, filename) => {
    const csvLines = [
        headers.join(','),
        ...rows.map(row =>
            headers.map(h => {
                const val = row[h.key] ?? '';
                return `"${String(val).replace(/"/g, '""')}"`;
            }).join(',')
        )
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
};

export const downloadExcel = (rows, headers, filename) => {
    const csvLines = [
        headers.map(h => h.label).join('\t'),
        ...rows.map(row =>
            headers.map(h => String(row[h.key] ?? '').replace(/\t/g, ' ')).join('\t')
        )
    ];
    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    triggerDownload(blob, filename.endsWith('.xls') ? filename : `${filename}.xls`);
};

const triggerDownload = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

export const PATIENT_EXPORT_HEADERS = [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'gender', label: 'Gender' },
    { key: 'bloodGroup', label: 'Blood Group' },
    { key: 'dateOfBirth', label: 'Date of Birth' },
    { key: 'totalVisits', label: 'Total Visits' },
    { key: 'lastVisit', label: 'Last Visit' },
    { key: 'registered', label: 'Registered' }
];

export const formatPatientExportRows = (patients) =>
    patients.map(p => ({
        name: p.patientName || p.name || '',
        email: p.patientEmail || p.email || '',
        phone: p.patientPhone || p.phone || '',
        gender: p.gender || '',
        bloodGroup: p.bloodGroup || '',
        dateOfBirth: p.dateOfBirth ? new Date(p.dateOfBirth).toLocaleDateString() : '',
        totalVisits: p.totalVisits ?? 0,
        lastVisit: p.lastVisit ? new Date(p.lastVisit).toLocaleDateString() : '',
        registered: p.registeredAt ? new Date(p.registeredAt).toLocaleDateString() : ''
    }));
