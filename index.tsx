
import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { 
  User, Send, Upload, Loader2, Trash2, 
  Settings, X, CheckCircle2, PartyPopper, Lock, 
  MessageSquare, Database, Smartphone,
  FileText, ListChecks
} from 'lucide-react';

// --- TYPES & INTERFACES ---
interface Contact {
  id: string;
  name: string;
  phone: string;
  assigned: boolean;
  assignedTo: string;
  assignedAt?: number;
  timestamp: number;
}

type AdminTab = 'paste' | 'sheet' | 'csv';

interface UploadStatus {
  message: string;
  type: 'success' | 'error' | 'info' | '';
}

// --- CONSTANTS ---
const SECRET_MARKETING_CODES = [
  "MYST782X", "WIN99GOP", "LUCK450Q", "FAST712K", "GOLD888V", "ZAPP321M", "BOOM444R", "DASH901T", 
  "FREE112Z", "NEXT555B", "GIFT880S", "WOW3321Y", "MAGIC500", "COOL222P", "SUPER77G", "TOP999KK", 
  "CASH505J", "SNAP404L", "FLIP101W", "STAR777C", "BOSS111N", "JET999AA", "XTRA882D", "BOLD333E", 
  "WAVE771F", "ROCK440G", "CLUB221H", "VIBE662I", "KING007K", "ACE555MM", "NEO404XY", "ZIG888ZA", 
  "UP999WIN", "GO112GET", "FLY778PP", "HOT221SS", "YES990OK", "PLUS333X", "MEGA444V", "PRO101ZZ", 
  "MAX777YY", "LINK882B", "CLICK55S", "BINGO999", "JUMP111W", "SWIFT44K", "ULTRA22X", "PRIME777", 
  "HUGE990L", "OPEN2026"
];

const ADMIN_CODE = "ADS@2026";
const BATCH_SIZE = 29;
const STORAGE_KEY = 'whatsapp_hub_contacts_v3_unified';

// --- DATABASE HELPERS ---
const getStoredContacts = (): Contact[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

const saveContacts = (contacts: Contact[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
};

const clearAllContacts = () => {
  localStorage.removeItem(STORAGE_KEY);
};

// --- MAIN APP COMPONENT ---
function App() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isStaffAuthenticated, setIsStaffAuthenticated] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');
  const [staffCodeInput, setStaffCodeInput] = useState('');
  const [userName, setUserName] = useState('');
  const [allContacts, setAllContacts] = useState<Contact[]>([]);
  const [assignedNumbers, setAssignedNumbers] = useState<Contact[]>([]);
  const [sentIds, setSentIds] = useState<Set<string>>(new Set()); 
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>({ message: '', type: '' });
  const [sheetUrl, setSheetUrl] = useState('');
  const [manualPaste, setManualPaste] = useState('');
  const [adminTab, setAdminTab] = useState<AdminTab>('paste');

  useEffect(() => {
    setAllContacts(getStoredContacts());
  }, []);

  const stats = {
    total: allContacts.length,
    assigned: allContacts.filter(c => c.assigned).length,
    remaining: allContacts.length - allContacts.filter(c => c.assigned).length
  };

  const isBatchComplete = assignedNumbers.length > 0 && sentIds.size === assignedNumbers.length;

  const handleAdminAccess = () => {
    if (adminPassword.trim().toUpperCase() === ADMIN_CODE) {
      setIsAdmin(true);
      setShowAdminLogin(false);
      setAdminPassword('');
    } else { alert("തെറ്റായ പാസ്‌വേഡ്!"); }
  };

  const handleStaffAuth = () => {
    const input = staffCodeInput.trim().toUpperCase();
    if (SECRET_MARKETING_CODES.includes(input) || input === ADMIN_CODE) {
      setIsStaffAuthenticated(true);
      setStaffCodeInput('');
    } else { alert("അസാധുവായ രഹസ്യ കോഡ്!"); }
  };

  const parseAndSaveData = (text: string, isManual = false) => {
    const rows = text.split(/\r?\n/).map(r => r.trim()).filter(r => r !== '');
    if (rows.length === 0) throw new Error("ഡാറ്റയൊന്നുമില്ല.");
    const dataRows = isManual ? rows : rows.slice(1);
    const newContacts: Contact[] = [];
    dataRows.forEach((row, index) => {
      let cols = row.includes(';') ? row.split(';') : row.split(',');
      if (cols.length < 2 && row.includes('\t')) cols = row.split('\t');
      cols = cols.map(c => c.trim().replace(/^["']|["']$/g, ''));
      let phone = cols.length >= 2 ? cols[1].replace(/\D/g, '') : cols[0].replace(/\D/g, '');
      if (phone) {
        if (phone.length === 10) phone = '91' + phone;
        newContacts.push({
          id: `id_${Date.now()}_${index}_${Math.random()}`,
          name: cols[0] || "No Name", phone, assigned: false, assignedTo: '', timestamp: Date.now() + index
        });
      }
    });
    const updated = [...getStoredContacts(), ...newContacts];
    saveContacts(updated); 
    setAllContacts(updated);
    return newContacts.length;
  };

  const handleManualUpload = () => {
    if (!manualPaste.trim()) return;
    setLoading(true);
    try {
      const count = parseAndSaveData(manualPaste, true);
      setUploadStatus({ message: `${count} numbers added!`, type: 'success' });
      setManualPaste('');
    } catch (error: any) { setUploadStatus({ message: error.message, type: 'error' }); }
    finally { setLoading(false); }
  };

  const handleSheetFetch = async () => {
    if (!sheetUrl.trim()) return;
    setLoading(true);
    try {
      const sheetIdMatch = sheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (!sheetIdMatch) throw new Error("Invalid Link");
      const res = await fetch(`https://docs.google.com/spreadsheets/d/${sheetIdMatch[1]}/export?format=csv`);
      if (!res.ok) throw new Error("Failed to fetch sheet");
      const count = parseAndSaveData(await res.text(), false);
      setUploadStatus({ message: `${count} added from Sheet!`, type: 'success' });
      setSheetUrl('');
    } catch (error: any) { setUploadStatus({ message: error.message, type: 'error' }); }
    finally { setLoading(false); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setLoading(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const count = parseAndSaveData(event.target?.result as string, false);
        setUploadStatus({ message: `${count} added from file!`, type: 'success' });
      } catch (e: any) { setUploadStatus({ message: e.message, type: 'error' }); }
      finally { setLoading(false); }
    };
    reader.readAsText(file);
  };

  const getNumbers = () => {
    if (!userName.trim()) { alert("പേര് നൽകുക."); return; }
    setLoading(true);
    const all = getStoredContacts();
    const unassigned = all.filter(c => !c.assigned)
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(0, BATCH_SIZE);

    if (unassigned.length === 0) {
      alert("പുതിയ നമ്പറുകൾ ലഭ്യമല്ല!");
    } else {
      const ids = new Set(unassigned.map(u => u.id));
      const updatedAll = all.map(c => ids.has(c.id) ? { ...c, assigned: true, assignedTo: userName, assignedAt: Date.now() } : c);
      saveContacts(updatedAll);
      setAssignedNumbers(unassigned); 
      setAllContacts(updatedAll); 
      setSentIds(new Set());
    }
    setLoading(false);
  };

  const handleSendMessage = (item: Contact) => {
    if (!message.trim()) { alert("മെസ്സേജ് നൽകുക."); return; }
    window.open(`https://wa.me/${item.phone}?text=${encodeURIComponent(message)}`, '_blank');
    const newSentIds = new Set(sentIds); 
    newSentIds.add(item.id); 
    setSentIds(newSentIds);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 pb-16 antialiased font-['Plus_Jakarta_Sans']">
      {/* Header Section */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-amber-500 p-1.5 rounded-lg shadow-md">
              <MessageSquare className="text-white w-4 h-4" />
            </div>
            <h1 className="text-sm font-black uppercase tracking-tight text-slate-800">Distributor Hub</h1>
          </div>
          <button onClick={() => isAdmin ? setIsAdmin(false) : setShowAdminLogin(true)} className="p-2 hover:bg-slate-50 rounded-full transition-all group">
            {isAdmin ? <X size={20} className="text-rose-500" /> : <Settings size={20} className="text-slate-400 group-hover:rotate-45 transition-transform" />}
          </button>
        </div>
        
        <div className="max-w-xl mx-auto px-4 pb-3 grid grid-cols-3 gap-2">
          <div className="bg-white rounded-xl border border-slate-100 p-2 text-center shadow-sm">
            <span className="text-[8px] font-black text-slate-400 block uppercase">TOTAL</span>
            <span className="text-base font-black">{stats.total}</span>
          </div>
          <div className="bg-amber-50/30 rounded-xl border border-slate-100 p-2 text-center shadow-sm">
            <span className="text-[8px] font-black text-slate-400 block uppercase">USED</span>
            <span className="text-base font-black text-amber-600">{stats.assigned}</span>
          </div>
          <div className="bg-orange-50/30 rounded-xl border border-slate-100 p-2 text-center shadow-sm">
            <span className="text-[8px] font-black text-slate-400 block uppercase">PENDING</span>
            <span className="text-base font-black text-orange-500">{stats.remaining}</span>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 mt-6 space-y-6">
        
        {/* Admin Login */}
        {showAdminLogin && !isAdmin && (
          <div className="bg-white p-6 rounded-3xl shadow-2xl border border-slate-200">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-[10px] font-black uppercase text-slate-400">Admin Login</h2>
              <X size={18} onClick={() => setShowAdminLogin(false)} className="cursor-pointer text-slate-300"/>
            </div>
            <div className="flex gap-2">
              <input 
                type="password" value={adminPassword} onChange={(e)=>setAdminPassword(e.target.value)} 
                placeholder="PIN..." className="flex-1 p-3.5 bg-slate-50 border rounded-2xl outline-none" 
              />
              <button onClick={handleAdminAccess} className="bg-slate-900 text-white px-8 rounded-2xl text-xs font-black">ENTER</button>
            </div>
          </div>
        )}

        {/* Admin Data Console */}
        {isAdmin && (
          <div className="bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 flex justify-between items-center border-b">
              <div className="flex items-center gap-2">
                <Database className="text-amber-600" size={18}/>
                <span className="text-sm font-black uppercase tracking-tight">DATA CONSOLE</span>
              </div>
              <button onClick={() => { if(confirm("Clear all data?")) { clearAllContacts(); setAllContacts([]); } }} className="text-rose-400"><Trash2 size={18}/></button>
            </div>
            
            <div className="flex px-4 py-2 bg-slate-50 border-b">
              {(['paste', 'sheet', 'csv'] as AdminTab[]).map(tab => (
                <button 
                  key={tab} 
                  onClick={() => setAdminTab(tab)}
                  className={`flex-1 py-2 text-[10px] font-black uppercase rounded-lg transition-all ${adminTab === tab ? 'bg-white text-amber-600 shadow-sm' : 'text-slate-400'}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="p-6 space-y-4">
              {adminTab === 'paste' && (
                <textarea 
                  value={manualPaste} onChange={(e)=>setManualPaste(e.target.value)} 
                  placeholder="Name, Phone (Line by line)..." 
                  className="w-full p-4 bg-slate-50 border rounded-2xl h-32 outline-none text-sm font-medium" 
                />
              )}
              {adminTab === 'sheet' && (
                <input 
                  type="text" value={sheetUrl} onChange={(e)=>setSheetUrl(e.target.value)} 
                  placeholder="Paste CSV Link..." 
                  className="w-full p-4 bg-slate-50 border rounded-2xl text-sm" 
                />
              )}
              {adminTab === 'csv' && (
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 bg-slate-50 text-center cursor-pointer hover:border-amber-300">
                  <input type="file" accept=".csv" id="file-up" onChange={handleFileUpload} className="hidden" />
                  <label htmlFor="file-up" className="cursor-pointer">
                    <Upload className="mx-auto mb-2 text-slate-300" size={32} />
                    <span className="text-[10px] font-black text-slate-400 uppercase">Click to Upload CSV</span>
                  </label>
                </div>
              )}
              
              <button 
                onClick={adminTab === 'sheet' ? handleSheetFetch : handleManualUpload} 
                disabled={loading}
                className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-lg disabled:opacity-50"
              >
                {loading ? <Loader2 className="animate-spin mx-auto" /> : "PROCESS DATA"}
              </button>
              
              {uploadStatus.message && (
                <div className={`p-4 rounded-2xl text-[10px] font-black ${uploadStatus.type === 'error' ? 'bg-rose-50 text-rose-500' : 'bg-amber-50 text-amber-600'}`}>
                  {uploadStatus.message}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Staff Access */}
        <div className="bg-white p-8 rounded-[2rem] shadow-sm border border-slate-200">
          {!isStaffAuthenticated ? (
            <div className="space-y-6 text-center">
              <div className="bg-slate-50 w-16 h-16 rounded-3xl flex items-center justify-center mx-auto">
                <Lock size={32} className="text-slate-400" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-black text-slate-800 uppercase">Staff Login</h3>
                <p className="text-[11px] text-slate-400">തുടങ്ങാൻ രഹസ്യ കോഡ് നൽകുക.</p>
              </div>
              <input 
                type="text" value={staffCodeInput} onChange={(e)=>setStaffCodeInput(e.target.value)} 
                onKeyPress={(e)=>e.key==='Enter'&&handleStaffAuth()} 
                placeholder="CODE..." 
                className="w-full p-4 bg-slate-50 border rounded-2xl text-center font-black uppercase tracking-widest outline-none" 
              />
              <button onClick={handleStaffAuth} className="w-full bg-amber-500 text-white py-4 rounded-2xl font-black shadow-lg">ACCESS TERMINAL</button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-[10px] font-black text-amber-600 uppercase">ACTIVE OPERATOR</span>
                <button onClick={()=>setIsStaffAuthenticated(false)} className="text-[10px] font-bold text-slate-300 uppercase">Logout</button>
              </div>
              <div className="space-y-3">
                <input 
                  type="text" value={userName} onChange={(e)=>setUserName(e.target.value)} 
                  placeholder="നിങ്ങളുടെ പേര്..." 
                  className="w-full p-4 bg-slate-50 border rounded-2xl font-black outline-none shadow-inner" 
                />
                <button 
                  onClick={getNumbers} 
                  disabled={loading || (assignedNumbers.length > 0 && !isBatchComplete)}
                  className="w-full bg-amber-500 text-white py-4 rounded-2xl font-black shadow-lg disabled:opacity-30"
                >
                  {loading ? <Loader2 size={18} className="animate-spin mx-auto" /> : `GET NEW BATCH (${BATCH_SIZE})`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Message Input & Queue */}
        {assignedNumbers.length > 0 && (
          <div className="space-y-5 animate-in slide-in-from-bottom duration-500">
            <div className="bg-white p-6 rounded-[2rem] border-2 border-amber-100 shadow-xl">
              <div className="flex items-center gap-2 mb-4">
                <Smartphone size={18} className="text-amber-500" />
                <span className="text-[10px] font-black uppercase text-slate-400">Compose Message</span>
              </div>
              <textarea 
                value={message} onChange={(e)=>setMessage(e.target.value)} 
                className="w-full p-4 bg-slate-50 border-none rounded-2xl h-24 text-sm font-bold resize-none outline-none text-slate-700 shadow-inner" 
                placeholder="മെസ്സേജ് ഇവിടെ ടൈപ്പ് ചെയ്യുക..." 
              />
              <div className="mt-4 px-2">
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full transition-all duration-1000 ${isBatchComplete ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{width: `${(sentIds.size/assignedNumbers.length)*100}%`}}></div>
                </div>
                <div className="flex justify-between mt-2">
                   <span className="text-[9px] font-black text-slate-400 uppercase">{sentIds.size} / {assignedNumbers.length} COMPLETED</span>
                   <span className="text-[9px] font-black text-slate-400">{message.length} CHARS</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="px-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Dispatch Queue</h4>
              <div className="grid gap-2">
                {assignedNumbers.map((item, idx) => {
                  const isSent = sentIds.has(item.id);
                  return (
                    <div 
                      key={item.id} 
                      className={`bg-white px-5 py-4 rounded-2xl border flex items-center justify-between transition-all ${isSent ? 'bg-emerald-50 border-emerald-200' : 'border-slate-100 hover:border-amber-200 group'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-[12px] font-black ${isSent ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
                          {isSent ? <CheckCircle2 size={18}/> : idx + 1}
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-slate-300 uppercase leading-none mb-1">{item.name}</p>
                          <p className={`text-lg font-black tracking-tight ${isSent ? 'text-emerald-700' : 'text-slate-900'}`}>{item.phone}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleSendMessage(item)} 
                        disabled={isSent} 
                        className={`p-4 rounded-xl transition-all shadow-md ${isSent ? 'text-emerald-300 bg-emerald-50 cursor-default' : 'bg-amber-500 text-white active:scale-90'}`}
                      >
                        <Send size={20}/>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {isBatchComplete && (
              <div className="bg-emerald-600 p-8 rounded-[2rem] text-center text-white font-black animate-in zoom-in duration-500">
                <div className="bg-white/20 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                  <PartyPopper size={24} />
                </div>
                <h2 className="text-xl">മികച്ച ജോലി, {userName}!</h2>
                <p className="text-emerald-100 text-[10px] uppercase mt-1 tracking-widest">ഈ ബാച്ച് പൂർത്തിയായി.</p>
                <button onClick={() => window.location.reload()} className="mt-4 bg-white text-emerald-700 px-8 py-3 rounded-xl text-xs uppercase shadow-xl">Get Next Batch</button>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="text-center mt-12 pb-8 opacity-30">
        <p className="text-[10px] font-black tracking-[0.4em] uppercase">Distributor Engine v3.2 • 2026</p>
      </footer>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
