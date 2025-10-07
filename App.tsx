
import React, { useState, useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { generateVulnerabilityReport } from './services/geminiService';
import type { Vulnerability, ScanStatus } from './types';
import { VulnerabilityCard } from './components/VulnerabilityCard';
import { BugAntIcon, ShieldCheckIcon } from './components/icons';

const VULNERABILITY_OPTIONS = [
    "SQL Injection (SQLi)",
    "Cross-Site Scripting (XSS)",
    "Command Injection",
    "Insecure Direct Object References (IDOR)",
    "Security Misconfiguration",
    "Cross-Site Request Forgery (CSRF)",
];

const severityColors: { [key: string]: string } = {
    'Critical': '#DA3633',
    'High': '#F08833',
    'Medium': '#DBAB0A',
    'Low': '#327D44',
};

const Header: React.FC = () => (
    <header className="py-4 border-b border-border-color">
        <div className="container mx-auto px-4 flex items-center gap-3">
            <ShieldCheckIcon className="w-8 h-8 text-brand-accent"/>
            <h1 className="text-2xl font-bold text-brand-text">AI Vulnerability Scanner</h1>
        </div>
    </header>
);

const ConfigurationPanel: React.FC<{
    onScan: (targetUrl: string, vulnerabilities: string[]) => void;
    isLoading: boolean;
}> = ({ onScan, isLoading }) => {
    const [targetUrl, setTargetUrl] = useState('https://example-vulnerable-app.com');
    const [selectedVulnerabilities, setSelectedVulnerabilities] = useState<Set<string>>(
        new Set(VULNERABILITY_OPTIONS.slice(0, 3))
    );
    const [urlError, setUrlError] = useState('');

    const handleToggleVulnerability = (vuln: string) => {
        setSelectedVulnerabilities(prev => {
            const newSet = new Set(prev);
            if (newSet.has(vuln)) {
                newSet.delete(vuln);
            } else {
                newSet.add(vuln);
            }
            return newSet;
        });
    };

    const handleScan = () => {
        if (!targetUrl || !/^(https?:\/\/)/.test(targetUrl)) {
            setUrlError('Please enter a valid URL (e.g., http://example.com)');
            return;
        }
        if (selectedVulnerabilities.size === 0) {
            alert('Please select at least one vulnerability type to scan for.');
            return;
        }
        setUrlError('');
        onScan(targetUrl, Array.from(selectedVulnerabilities));
    };

    return (
        <div className="bg-brand-secondary p-6 rounded-lg border border-border-color">
            <h2 className="text-xl font-semibold mb-4 text-brand-text">Scan Configuration</h2>
            <div className="mb-4">
                <label htmlFor="targetUrl" className="block text-sm font-medium text-brand-subtle mb-1">Target URL</label>
                <input
                    type="text"
                    id="targetUrl"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    className="w-full bg-brand-primary border border-border-color rounded-md px-3 py-2 text-brand-text focus:ring-2 focus:ring-brand-accent focus:outline-none"
                    placeholder="https://example.com"
                />
                {urlError && <p className="text-red-500 text-sm mt-1">{urlError}</p>}
            </div>
            <div className="mb-6">
                <h3 className="text-md font-medium text-brand-subtle mb-2">Vulnerabilities to Scan For</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {VULNERABILITY_OPTIONS.map(vuln => (
                        <button
                            key={vuln}
                            onClick={() => handleToggleVulnerability(vuln)}
                            className={`text-sm text-left p-2 rounded-md transition-colors duration-200 ${selectedVulnerabilities.has(vuln) ? 'bg-brand-accent text-white' : 'bg-brand-primary hover:bg-border-color'}`}
                        >
                            {vuln}
                        </button>
                    ))}
                </div>
            </div>
            <button
                onClick={handleScan}
                disabled={isLoading}
                className="w-full bg-brand-accent text-white font-bold py-2 px-4 rounded-md hover:bg-blue-500 transition-colors duration-200 disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
                {isLoading ? (
                    <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Scanning...
                    </>
                ) : (
                    <>
                        <BugAntIcon className="w-5 h-5" />
                        Start Scan
                    </>
                )}
            </button>
        </div>
    );
};

const ResultsDisplay: React.FC<{
    status: ScanStatus;
    report: Vulnerability[] | null;
    error: string | null;
}> = ({ status, report, error }) => {
    
    const severityData = useMemo(() => {
        if (!report) return [];
        const counts = report.reduce((acc, vuln) => {
            acc[vuln.severity] = (acc[vuln.severity] || 0) + 1;
            return acc;
        }, {} as { [key: string]: number });
        
        return Object.entries(counts).map(([name, value]) => ({ name, value }));
    }, [report]);

    if (status === 'idle') {
        return (
            <div className="text-center p-10 bg-brand-secondary border border-border-color rounded-lg">
                <ShieldCheckIcon className="mx-auto w-16 h-16 text-brand-subtle" />
                <h2 className="mt-4 text-2xl font-semibold text-brand-text">Ready to Scan</h2>
                <p className="mt-2 text-brand-subtle">Configure your scan settings and click "Start Scan" to begin.</p>
            </div>
        );
    }

    if (status === 'loading') {
        return (
             <div className="text-center p-10 bg-brand-secondary border border-border-color rounded-lg">
                <svg className="animate-spin mx-auto h-12 w-12 text-brand-accent" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <h2 className="mt-4 text-2xl font-semibold text-brand-text">AI Scanner at Work...</h2>
                <p className="mt-2 text-brand-subtle">Analyzing target and generating report. This may take a moment.</p>
            </div>
        );
    }
    
    if (status === 'error') {
        return (
            <div className="text-center p-10 bg-red-900/50 border border-red-700 rounded-lg">
                <h2 className="text-2xl font-semibold text-red-300">Scan Failed</h2>
                <p className="mt-2 text-red-400">{error || 'An unknown error occurred.'}</p>
            </div>
        );
    }

    if (status === 'success' && report) {
        if (report.length === 0) {
             return (
                <div className="text-center p-10 bg-green-900/50 border border-green-700 rounded-lg">
                    <ShieldCheckIcon className="mx-auto w-16 h-16 text-green-400" />
                    <h2 className="mt-4 text-2xl font-semibold text-green-300">No Vulnerabilities Found</h2>
                    <p className="mt-2 text-green-400">The AI scan completed and found no vulnerabilities based on the selected criteria.</p>
                </div>
            );
        }

        return (
            <div className="space-y-6">
                <div className="bg-brand-secondary p-6 rounded-lg border border-border-color">
                    <h2 className="text-xl font-semibold mb-4 text-brand-text">Scan Summary</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                        <div className="md:col-span-1 h-64">
                             <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={severityData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                        {severityData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={severityColors[entry.name]} />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: '#161B22',
                                            borderColor: '#30363D',
                                            color: '#C9D1D9',
                                        }}
                                    />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="md:col-span-2 grid grid-cols-2 gap-4">
                            {Object.keys(severityColors).map(severity => {
                                const count = severityData.find(d => d.name === severity)?.value || 0;
                                return (
                                    <div key={severity} className="p-4 rounded-lg" style={{ backgroundColor: `${severityColors[severity]}1A` }}>
                                        <p className="text-sm font-medium" style={{color: severityColors[severity]}}>{severity}</p>
                                        <p className="text-3xl font-bold text-brand-text">{count}</p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    {report.map((vuln, index) => (
                        <VulnerabilityCard key={index} vulnerability={vuln} />
                    ))}
                </div>
            </div>
        );
    }
    return null;
}

const App: React.FC = () => {
    const [scanStatus, setScanStatus] = useState<ScanStatus>('idle');
    const [report, setReport] = useState<Vulnerability[] | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleScan = async (targetUrl: string, vulnerabilities: string[]) => {
        setScanStatus('loading');
        setError(null);
        setReport(null);

        try {
            const result = await generateVulnerabilityReport(targetUrl, vulnerabilities);
            setReport(result);
            setScanStatus('success');
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred during the scan.');
            setScanStatus('error');
        }
    };
    
    return (
        <div className="min-h-screen bg-brand-primary font-sans">
            <Header />
            <main className="container mx-auto p-4 md:p-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-1">
                        <ConfigurationPanel onScan={handleScan} isLoading={scanStatus === 'loading'} />
                    </div>
                    <div className="lg:col-span-2">
                         <ResultsDisplay status={scanStatus} report={report} error={error} />
                    </div>
                </div>
            </main>
        </div>
    );
};

export default App;
