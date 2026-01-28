// Quick Theme Debug Component
// Add this temporarily to PatientDashboard to test theme

import { useTheme } from '../../contexts/ThemeContext';

export default function ThemeDebug() {
    const { theme, toggleTheme, isDark } = useTheme();

    return (
        <div style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            background: isDark ? '#1e293b' : '#fff',
            color: isDark ? '#fff' : '#000',
            padding: '20px',
            borderRadius: '10px',
            border: '2px solid',
            borderColor: isDark ? '#38b6ff' : '#ccc',
            zIndex: 9999
        }}>
            <p><strong>Current Theme:</strong> {theme}</p>
            <p><strong>Is Dark:</strong> {isDark ? 'Yes' : 'No'}</p>
            <p><strong>HTML Class:</strong> {document.documentElement.className}</p>
            <button
                onClick={toggleTheme}
                style={{
                    marginTop: '10px',
                    padding: '8px 16px',
                    background: '#38b6ff',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '5px',
                    cursor: 'pointer'
                }}
            >
                Toggle Theme
            </button>
        </div>
    );
}
