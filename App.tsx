
import React, { useState, useEffect, useCallback, createContext, useContext, useRef, useMemo } from 'react';
import type { IDBPDatabase } from 'idb';
import type { DhruviDB, User, InventoryItem, Bill, BillItem, Reminder, Note } from './types';
import { Section } from './types';
import { initDB } from './services/db';
import { hashPassword, verifyPassword } from './services/auth';

// --- ICONS (as inline SVG components) ---
const Icon = ({ path, className = 'w-6 h-6' }: { path: string; className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d={path} />
  </svg>
);
const InventoryIcon = () => <Icon path="M20 5H4V3h16v2zm-1 3H5c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-2 9H7v-2h10v2zm0-3H7v-2h10v2zm0-3H7V9h10v2z" />;
const BillingIcon = () => <Icon path="M18 17H6v-2h12v2zm0-4H6v-2h12v2zm0-4H6V7h12v2zM3 22l1.5-1.5L6 22l1.5-1.5L9 22l1.5-1.5L12 22l1.5-1.5L15 22l1.5-1.5L18 22l1.5-1.5L21 22V2l-1.5 1.5L18 2l-1.5 1.5L15 2l-1.5 1.5L12 2l-1.5 1.5L9 2 7.5 3.5 6 2 4.5 3.5 3 2v20z" />;
const SearchIcon = () => <Icon path="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />;
const ReminderIcon = () => <Icon path="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" />;
const NotesIcon = () => <Icon path="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />;
const SettingsIcon = () => <Icon path="M19.43 12.98c.04-.32.07-.64.07-.98s-.03-.66-.07-.98l2.11-1.65c.19-.15.24-.42.12-.64l-2-3.46c-.12-.22-.39-.3-.61-.22l-2.49 1c-.52-.4-1.08-.73-1.69-.98l-.38-2.65C14.46 2.18 14.25 2 14 2h-4c-.25 0-.46.18-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1c-.23-.09-.49 0-.61.22l-2 3.46c-.13.22-.07.49.12.64l2.11 1.65c-.04.32-.07.65-.07.98s.03.66.07.98l-2.11 1.65c-.19.15-.24.42-.12.64l2 3.46c.12.22.39.3.61.22l2.49-1c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1c.23.09.49 0 .61-.22l2-3.46c.12-.22.07-.49-.12-.64l-2.11-1.65zM12 15.5c-1.93 0-3.5-1.57-3.5-3.5s1.57-3.5 3.5-3.5 3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5z" />;
const HashIcon = () => <Icon path="M3 11h8V3H3v8zm2-6h4v4H5V5zm8-2v8h8V3h-8zm6 6h-4V5h4v4zM3 21h8v-8H3v8zm2-6h4v4H5v-4zm13-2h-2v4h-4v2h4v4h2v-4h4v-2h-4v-4z" />;
const LogoutIcon = () => <Icon path="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />;
const MoonIcon = () => <Icon path="M10 2c-1.71 0-3.19.64-4.4 1.6A7.95 7.95 0 0 0 2.06 9.4c-1.37 2.58-.93 5.8 1.1 7.82.5.5 1.09.9 1.74 1.21A8.01 8.01 0 0 0 10 20c4.41 0 8-3.59 8-8s-3.59-8-8-8z" />;
const SunIcon = () => <Icon path="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM12 9c1.65 0 3 1.35 3 3s-1.35 3-3 3-3-1.35-3-3 1.35-3 3-3zM2 12c0 .55.45 1 1 1h2c.55 0 1-.45 1-1s-.45-1-1-1H3c-.55 0-1 .45-1 1zm18 0c0 .55.45 1 1 1h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1zm-8.99 7.99c.55 0 1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1v2c0 .55.45 1 1 1zm0-18c.55 0 1-.45 1-1V3c0-.55-.45-1-1-1s-1 .45-1 1v2c0 .55.45 1 1 1zm-5.65 2.34c.39.39 1.02.39 1.41 0l1.41-1.41c.39-.39.39-1.02 0-1.41s-1.02-.39-1.41 0L6.34 6.34c-.39.39-.39 1.02 0 1.41zm11.3 11.3c.39.39 1.02.39 1.41 0l1.41-1.41c.39-.39.39-1.02 0-1.41s-1.02-.39-1.41 0L17.66 17.66c-.39.39-.39 1.02 0 1.41z" />;
const BackIcon = () => <Icon path="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />;
const PlusIcon = () => <Icon path="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />;
const DeleteIcon = () => <Icon path="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />;

// --- TYPES & CONTEXT ---
type Theme = 'light' | 'dark';

interface AppContextType {
    db: IDBPDatabase<DhruviDB> | null;
    currentUser: User | null;
    login: (user: User) => void;
    logout: () => void;
    theme: Theme;
    toggleTheme: () => void;
    navigateTo: (section: Section) => void;
    goBack: () => void;
    currentSection: Section;
    showToast: (message: string, type?: 'success' | 'error') => void;
    // FIX: Add navHistory to the context type to make it available to consumers.
    navHistory: Section[];
}

const AppContext = createContext<AppContextType | null>(null);
const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) throw new Error("useAppContext must be used within an AppProvider");
    return context;
};

// --- UI COMPONENTS ---
const Loader = () => (
    <div className="fixed inset-0 bg-gray-900 bg-opacity-50 flex items-center justify-center z-50">
        <div className="w-16 h-16 border-4 border-t-transparent border-[var(--md-sys-color-primary)] rounded-full animate-spin"></div>
        <span className="ml-4 text-white text-xl">Loading...</span>
    </div>
);

const Toast = ({ message, type, onDismiss }: { message: string; type: 'success' | 'error'; onDismiss: () => void }) => {
    useEffect(() => {
        const timer = setTimeout(onDismiss, 3000);
        return () => clearTimeout(timer);
    }, [onDismiss]);

    const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500';
    return (
        <div className={`fixed bottom-20 right-4 px-4 py-2 rounded-lg text-white shadow-lg ${bgColor} animate-fade-in-up`}>
            {message}
        </div>
    );
};

// --- AUTHENTICATION SECTION ---
const AuthSection = () => {
    const { login, db, showToast } = useAppContext();
    const [isLogin, setIsLogin] = useState(true);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!db) {
            showToast("Database not ready", "error");
            return;
        }
        setIsLoading(true);
        try {
            if (isLogin) {
                const user = await db.getFromIndex('users', 'username', username);
                if (!user) {
                    showToast('User not found', 'error');
                    setIsLoading(false);
                    return;
                }
                const isValid = await verifyPassword(password, user);
                if (isValid) {
                    login(user);
                    showToast('Login successful!', 'success');
                } else {
                    showToast('Invalid credentials', 'error');
                }
            } else { // Register
                const existingUser = await db.getFromIndex('users', 'username', username);
                if (existingUser) {
                    showToast('Username already exists', 'error');
                    setIsLoading(false);
                    return;
                }
                const { passwordHash, salt } = await hashPassword(password);
                const newUser: User = { username, passwordHash, salt };
                const id = await db.add('users', newUser);
                login({ ...newUser, id });
                showToast('Registration successful!', 'success');
            }
        } catch (error) {
            console.error('Auth error:', error);
            showToast('An error occurred', 'error');
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-100 dark:bg-gray-800 p-4">
        {isLoading && <Loader />}
        <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-lg shadow-xl p-8">
            <h1 className="text-3xl font-bold text-center mb-2 text-[var(--md-sys-color-primary)]">DHRUVI Healthcare</h1>
            <p className="text-center text-lg mb-8 text-[var(--md-sys-color-on-surface-variant)]">{isLogin ? 'Welcome Back!' : 'Create an Account'}</p>
            <form onSubmit={handleSubmit}>
                <div className="mb-4">
                    <label className="block text-sm font-medium mb-1" htmlFor="username">Username</label>
                    <input id="username" type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]" required />
                </div>
                <div className="mb-6">
                    <label className="block text-sm font-medium mb-1" htmlFor="password">Password</label>
                    <input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]" required />
                </div>
                <button type="submit" className="w-full bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] py-2 rounded-md hover:opacity-90 transition-opacity disabled:opacity-50" disabled={isLoading}>
                    {isLogin ? 'Login' : 'Register'}
                </button>
            </form>
            <p className="text-center mt-6">
                {isLogin ? "Don't have an account? " : "Already have an account? "}
                <button onClick={() => setIsLogin(!isLogin)} className="text-[var(--md-sys-color-primary)] hover:underline">
                    {isLogin ? 'Register here' : 'Login here'}
                </button>
            </p>
        </div>
      </div>
    );
};

// --- MAIN DASHBOARD & SECTIONS ---
const Dashboard = () => {
    const { currentSection } = useAppContext();
    const sectionRef = useRef<HTMLElement>(null);

    useEffect(() => {
        if (sectionRef.current) {
            gsap.fromTo(sectionRef.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 });
        }
    }, [currentSection]);

    const renderSection = () => {
        switch (currentSection) {
            case Section.Inventory: return <InventorySection />;
            case Section.Billing: return <BillingSection />;
            case Section.Search: return <SearchSection />;
            case Section.Reminders: return <RemindersSection />;
            case Section.Notes: return <NotesSection />;
            case Section.Settings: return <SettingsSection />;
            case Section.HashImport: return <HashImportSection />;
            default: return <InventorySection />;
        }
    };
    
    return (
        <div className="flex flex-col h-screen">
            <AppBar />
            <main ref={sectionRef} className="flex-1 overflow-y-auto p-4 pb-20">
                {renderSection()}
            </main>
            <BottomNav />
        </div>
    );
};

const AppBar = () => {
    const { currentSection, toggleTheme, theme, goBack, navHistory } = useAppContext();
    return (
        <header className="app-bar flex items-center justify-between p-4 shadow-md text-[var(--md-sys-color-on-surface)]">
             <div className="flex items-center">
                {navHistory.length > 0 && (
                     <button onClick={goBack} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700 mr-2">
                        <BackIcon />
                    </button>
                )}
                <h1 className="text-xl font-semibold">{currentSection}</h1>
            </div>
            <button onClick={toggleTheme} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                {theme === 'light' ? <MoonIcon /> : <SunIcon />}
            </button>
        </header>
    );
}

const BottomNav = () => {
    const { currentSection, navigateTo } = useAppContext();
    
    const navItems = [
        { section: Section.Inventory, icon: <InventoryIcon /> },
        { section: Section.Billing, icon: <BillingIcon /> },
        { section: Section.Search, icon: <SearchIcon /> },
        { section: Section.Reminders, icon: <ReminderIcon /> },
        { section: Section.Notes, icon: <NotesIcon /> },
        { section: Section.Settings, icon: <SettingsIcon /> },
        { section: Section.HashImport, icon: <HashIcon /> },
    ];
    
    return (
        <nav className="bottom-nav fixed bottom-0 left-0 right-0 grid grid-cols-7 gap-1 p-1 border-t dark:border-gray-700">
            {navItems.map(item => (
                <button
                    key={item.section}
                    onClick={() => navigateTo(item.section)}
                    className={`flex flex-col items-center justify-center p-2 rounded-lg text-xs ${currentSection === item.section ? 'active-nav-item' : 'text-[var(--md-sys-color-on-surface-variant)]'}`}
                >
                    {item.icon}
                    <span className="mt-1">{item.section.split(' ')[0]}</span>
                </button>
            ))}
        </nav>
    );
}

// INVENTORY SECTION
const InventorySection = () => {
    const { db, showToast } = useAppContext();
    const [inventory, setInventory] = useState<InventoryItem[]>([]);
    const [page, setPage] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const itemsPerPage = 20;

    const fetchInventory = useCallback(async () => {
        if (!db) return;
        setIsLoading(true);
        const allItems = await db.getAll('inventory');
        setInventory(allItems.reverse());
        setIsLoading(false);
    }, [db]);

    useEffect(() => {
        fetchInventory();
    }, [fetchInventory]);

    const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !db) return;

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = new Uint8Array(e.target?.result as ArrayBuffer);
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const worksheet = workbook.Sheets[sheetName];
                const json: any[] = XLSX.utils.sheet_to_json(worksheet);
                
                const validItems = json.filter(row => row.ITEM && row.PACK && row.MRP && !isNaN(parseFloat(row.MRP)))
                    .map(row => ({
                        ITEM: String(row.ITEM),
                        PACK: String(row.PACK),
                        MRP: parseFloat(row.MRP),
                        BATCH: row.BATCH ? String(row.BATCH) : undefined,
                        EXPM: row.EXPM ? String(row.EXPM) : undefined,
                        EXPY: row.EXPY ? String(row.EXPY) : undefined,
                    }));
                
                const tx = db.transaction('inventory', 'readwrite');
                await Promise.all(validItems.map(item => tx.store.add(item)));
                await tx.done;

                showToast(`${validItems.length} items imported successfully!`, 'success');
                fetchInventory();
            } catch (error) {
                console.error("Error processing Excel file:", error);
                showToast("Failed to import Excel file.", "error");
            }
        };
        reader.readAsArrayBuffer(file);
    };
    
    const exportToExcel = () => {
        const worksheet = XLSX.utils.json_to_sheet(inventory);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Inventory");
        XLSX.writeFile(workbook, "inventory.xlsx");
    };
    
    const exportToPDF = () => {
        const docDefinition = {
            content: [
                { text: 'Inventory List', style: 'header' },
                {
                    style: 'tableExample',
                    table: {
                        headerRows: 1,
                        widths: ['*', 'auto', 'auto'],
                        body: [
                            ['Item', 'Pack', 'MRP'],
                            ...inventory.map(item => [item.ITEM, item.PACK, item.MRP.toFixed(2)])
                        ]
                    }
                }
            ],
            styles: { header: { fontSize: 18, bold: true, margin: [0, 0, 0, 10] } }
        };
        pdfMake.createPdf(docDefinition).download('inventory.pdf');
    };

    const paginatedInventory = inventory.slice((page - 1) * itemsPerPage, page * itemsPerPage);
    const totalPages = Math.ceil(inventory.length / itemsPerPage);

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div className="flex gap-2">
                    <label className="cursor-pointer bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] px-4 py-2 rounded-md hover:opacity-90 transition-opacity text-sm">
                        Import Excel
                        <input type="file" accept=".xlsx, .xls" className="hidden" onChange={handleFileUpload} />
                    </label>
                    <button onClick={exportToExcel} className="bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] px-4 py-2 rounded-md hover:opacity-90 transition-opacity text-sm">Export Excel</button>
                    <button onClick={exportToPDF} className="bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] px-4 py-2 rounded-md hover:opacity-90 transition-opacity text-sm">Export PDF</button>
                </div>
            </div>
            
            {isLoading ? <p>Loading inventory...</p> : 
            inventory.length === 0 ? <p className="text-center text-gray-500 mt-8">No inventory items found. Please import an Excel file.</p> :
            <>
                <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-lg shadow">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700 text-xs uppercase">
                            <tr>
                                <th className="px-6 py-3">Item Name</th>
                                <th className="px-6 py-3">Pack</th>
                                <th className="px-6 py-3">MRP</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paginatedInventory.map(item => (
                                <tr key={item.id} className="border-b dark:border-gray-700">
                                    <td className="px-6 py-4 font-medium">{item.ITEM}</td>
                                    <td className="px-6 py-4">{item.PACK}</td>
                                    <td className="px-6 py-4">₹{item.MRP.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="flex justify-between items-center mt-4">
                    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded disabled:opacity-50">Previous</button>
                    <span>Page {page} of {totalPages}</span>
                    <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded disabled:opacity-50">Next</button>
                </div>
            </>
            }
        </div>
    );
};

// BILLING SECTION
const BillingSection = () => {
    // This is a placeholder for the Billing section logic.
    // A full implementation would be quite extensive.
    const { navigateTo } = useAppContext();
    return (
        <div className="text-center">
            <h2 className="text-2xl font-bold mb-4">Billing</h2>
            <p className="mb-4">Add items to the bill from the Search section.</p>
            <button
                onClick={() => navigateTo(Section.Search)}
                className="bg-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-primary)] px-6 py-2 rounded-md hover:opacity-90 transition-opacity"
            >
                Go to Search
            </button>
        </div>
    );
}

// SEARCH SECTION
const SearchSection = () => {
    const { db } = useAppContext();
    const [inventory, setInventory] = useState<InventoryItem[]>([]);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<any[]>([]);
    const fuse = useMemo(() => {
      if(inventory.length > 0) {
        return new Fuse(inventory, {
            keys: ['ITEM', 'PACK'],
            threshold: 0.3,
            includeScore: true,
        });
      }
      return null;
    }, [inventory]);

    useEffect(() => {
        if (!db) return;
        const fetchAllInventory = async () => {
            const allItems = await db.getAll('inventory');
            setInventory(allItems);
        };
        fetchAllInventory();
    }, [db]);

    useEffect(() => {
        if (query.trim() === '') {
            setResults([]);
            return;
        }
        if(fuse) {
          const searchResults = fuse.search(query);
          setResults(searchResults);
        }
    }, [query, fuse]);

    return (
        <div>
            <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for products..."
                className="w-full p-3 mb-4 border rounded-md dark:bg-gray-700 dark:border-gray-600 focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]"
            />
            {results.length > 0 && (
                 <div className="overflow-x-auto bg-white dark:bg-gray-800 rounded-lg shadow">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700 text-xs uppercase">
                            <tr>
                                <th className="px-6 py-3">Item</th>
                                <th className="px-6 py-3">Pack</th>
                                <th className="px-6 py-3">MRP</th>
                                <th className="px-6 py-3">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {results.map(({ item }) => (
                                <tr key={item.id} className="border-b dark:border-gray-700">
                                    <td className="px-6 py-4 font-medium">{item.ITEM}</td>
                                    <td className="px-6 py-4">{item.PACK}</td>
                                    <td className="px-6 py-4">₹{item.MRP.toFixed(2)}</td>
                                    <td className="px-6 py-4">
                                        <button className="bg-green-500 text-white px-3 py-1 text-xs rounded">Add to Bill</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {query && results.length === 0 && <p className="text-center text-gray-500 mt-4">No results found.</p>}
        </div>
    );
};

// OTHER SECTIONS (Placeholders)
const RemindersSection = () => <div className="text-center p-8">Reminders Section - Coming Soon</div>;
const NotesSection = () => <div className="text-center p-8">Notes Section - Coming Soon</div>;
const HashImportSection = () => <div className="text-center p-8">Hash Import Section - Coming Soon</div>;

// SETTINGS SECTION
const SettingsSection = () => {
    const { currentUser, logout, theme, toggleTheme } = useAppContext();
    return (
        <div className="p-4 max-w-md mx-auto">
            <h2 className="text-2xl font-bold mb-6">Settings</h2>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex justify-between items-center mb-4">
                    <span className="font-medium">Logged in as:</span>
                    <span className="font-bold text-[var(--md-sys-color-primary)]">{currentUser?.username}</span>
                </div>
                 <div className="flex justify-between items-center mb-6">
                    <span className="font-medium">Theme:</span>
                    <button onClick={toggleTheme} className="flex items-center gap-2 p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-700">
                        {theme === 'light' ? <MoonIcon /> : <SunIcon />}
                        <span className="capitalize">{theme}</span>
                    </button>
                </div>
                <button onClick={logout} className="w-full flex items-center justify-center gap-2 bg-red-500 text-white py-2 rounded-md hover:bg-red-600 transition-colors">
                    <LogoutIcon />
                    Logout
                </button>
            </div>
        </div>
    );
};

// --- MAIN APP COMPONENT ---
export default function App() {
    const [db, setDb] = useState<IDBPDatabase<DhruviDB> | null>(null);
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [theme, setTheme] = useState<Theme>(localStorage.getItem('theme') as Theme || 'light');
    const [currentSection, setCurrentSection] = useState<Section>(Section.Inventory);
    const [navHistory, setNavHistory] = useState<Section[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    useEffect(() => {
        async function setup() {
            try {
                const database = await initDB();
                setDb(database);
                const sessionUser = localStorage.getItem('currentUser');
                if (sessionUser) {
                    setCurrentUser(JSON.parse(sessionUser));
                }
            } catch (error) {
                console.error("DB setup failed", error);
            } finally {
                setIsLoading(false);
            }
        }
        setup();
    }, []);
    
    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
        localStorage.setItem('theme', theme);
    }, [theme]);
    
    const login = (user: User) => {
        setCurrentUser(user);
        localStorage.setItem('currentUser', JSON.stringify(user));
    };

    const logout = () => {
        setCurrentUser(null);
        localStorage.removeItem('currentUser');
        setCurrentSection(Section.Inventory);
        setNavHistory([]);
    };
    
    const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

    const navigateTo = (section: Section) => {
        if (section !== currentSection) {
            setNavHistory(prev => [...prev, currentSection]);
            setCurrentSection(section);
        }
    };
    
    const goBack = () => {
        const lastSection = navHistory[navHistory.length - 1];
        if (lastSection) {
            setCurrentSection(lastSection);
            setNavHistory(prev => prev.slice(0, -1));
        }
    };
    
    const showToast = (message: string, type: 'success' | 'error' = 'success') => {
        setToast({ message, type });
    };

    const contextValue = {
        db,
        currentUser,
        login,
        logout,
        theme,
        toggleTheme,
        navigateTo,
        goBack,
        currentSection,
        navHistory,
        showToast,
    };
    
    if (isLoading) return <Loader />;

    return (
        <AppContext.Provider value={contextValue}>
            {!currentUser ? <AuthSection /> : <Dashboard />}
            {toast && <Toast message={toast.message} type={toast.type} onDismiss={() => setToast(null)} />}
        </AppContext.Provider>
    );
}
