
import React, { useState, useEffect, useRef } from 'react';
import { 
  User, Send, Upload, Loader2, Trash2, 
  Settings, X, CheckCircle2, PartyPopper, Lock, 
  Sparkles, MessageSquare, Database, Smartphone,
  FileText, ListChecks, Eraser
} from 'lucide-react';
import { Contact, AdminTab, UploadStatus, AppStats } from './types';
import { SECRET_MARKETING_CODES, ADMIN_CODE, BATCH_SIZE } from './constants';
import { getStoredContacts, saveContacts, clearAllContacts, assignNextBatch } from './services/dbService';
import { generateMarketingMessage, speakCompletionMessage } from './services/geminiService';

export default function App() {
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
  const [isGenerating, setIsGenerating] = useState(false);
  
  const hasSpokenRef = useRef(false);

  useEffect(() => {
    setAllContacts(getStoredContacts());
  }, []);

  const stats: AppStats = {
    total: allContacts.length,
    assigned: allContacts.filter(c => c.assigned).length,
    remaining: allContacts.length - allContacts.filter(c => c.assigned).length
  };

  const isBatchComplete = assignedNumbers.length > 0 && sentIds.size === assignedNumbers.length;

  useEffect(() => {
    if (isBatchComplete && !hasSpokenRef.current) {
      speakCompletionMessage(userName);
      hasSpokenRef.current = true;
    }
  }, [isBatchComplete, userName]);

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
    saveContacts(updated); setAllContacts(updated);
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

  const resetData = () => {
    if (window.confirm("ശ്രദ്ധിക്കുക! നിങ്ങൾ അപ്‌ലോഡ് ചെയ്ത എല്ലാ നമ്പറുകളും ഡിലീറ്റ് ചെയ്യപ്പെടും. തുടരണോ?")) {
      clearAllContacts(); 
      setAllContacts([]); 
      setAssignedNumbers([]); 
      setSentIds(new Set());
      setUploadStatus({ message: 'ഡാറ്റ മുഴുവൻ നീക്കം ചെയ്തു.', type: 'info' });
    }
  };

  const getNumbers = () => {
    if (!userName.trim()) { alert("പേര് നൽകുക."); return; }
    setLoading(true);
    const batch = assignNextBatch(userName, BATCH_SIZE);
    if (batch.length === 0) alert("പുതിയ നമ്പറുകൾ ലഭ്യമല്ല!");
    else { 
      setAssignedNumbers(batch); 
      setAllContacts(getStoredContacts()); 
      setSentIds(new Set());
      hasSpokenRef.current = false;
    }
    setLoading(false);
  };

  const handleSendMessage = (item: Contact) => {
    if (!message.trim()) { alert("മെസ്സേജ് നൽകുക."); return; }
    window.open(`https://wa.me/${item.phone}?text=${encodeURIComponent(message)}`, '_blank');
    const newSentIds = new Set(sentIds); newSentIds.add(item.id); setSentIds(newSentIds);
  };

  const handleAIGenerate = async () => {
    const topic = prompt("വിഷയം നൽകുക (ഉദാ: Real Estate):"); if (!topic) return;
    setIsGenerating(true);
    try { setMessage(await generateMarketingMessage(topic)); }
    catch (e) { console.error(e); } finally { setIsGenerating(false); }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 pb-16 antialiased font-['Plus_Jakarta_Sans']">
      {/* 1. Header with Stats */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-amber-500 p-1.5 rounded-lg shadow-amber-100 shadow-md">
              <MessageSquare className="text-white w-4 h-4" />
            </div>
            <h1 className="text-sm font-black uppercase tracking-tight text-slate-800">Distributor Hub</h1>
          </div>
          <button onClick={() => isAdmin ? setIsAdmin(false) : setShowAdminLogin(true)} className="p-2 hover:bg-slate-50 rounded-full transition-all group">
            {isAdmin ? <X size={20} className="text-rose-500 group-hover:rotate-90 transition-transform" /> : <Settings size={20} className="text-slate-400 group-hover:rotate-45 transition-transform" />}
          </button>
        </div>
        
        <div className="max-w-xl mx-auto px-4 pb-3 grid grid-cols-3 gap-2">
          {[
            { label: 'TOTAL', val: stats.total, color: 'text-slate-900', bg: 'bg-white' },
            { label: 'USED', val: stats.assigned, color: 'text-amber-600', bg: 'bg-amber-50/30' },
            { label: 'REMAINING', val: stats.remaining, color: 'text-orange-500', bg: 'bg-orange-50/30' }
          ].map((s, i) => (
            <div key={i} className={`${s.bg} rounded-xl border border-slate-100 p-2 text-center shadow-sm`}>
              <span className="text-[8px] font-black text-slate-400 block tracking-[0.1em]">{s.label}</span>
              <span className={`text-base font-black ${s.color}`}>{s.val}</span>
            </div>
          ))}
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 mt-6 space-y-6">
        
        {/* Admin Login Modal */}
        {showAdminLogin && !isAdmin && (
          <div className="bg-white p-6 rounded-3xl shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Administrator Access</h2>
              <X size={18} onClick={() => setShowAdminLogin(false)} className="cursor-pointer text-slate-300 hover:text-slate-500"/>
            </div>
            <div className="flex gap-2">
              <input 
                type="password" value={adminPassword} onChange={(e)=>setAdminPassword(e.target.value)} 
                placeholder="Access PIN..." className="flex-1 p-3.5 bg-slate-50 border border-slate-100 rounded-2xl outline-none text-sm font-mono tracking-widest" 
              />
              <button onClick={handleAdminAccess} className="bg-slate-900 text-white px-8 rounded-2xl text-xs font-black hover:bg-black transition-all shadow-lg">ENTER</button>
            </div>
          </div>
        )}

        {/* 2. DATA CONSOLE (Admin Section) */}
        {isAdmin && (
          <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-4 duration-300">
            {/* Header */}
            <div className="px-6 py-4 flex justify-between items-center border-b border-slate-50">
              <div className="flex items-center gap-2">
                <Database size={18} className="text-amber-600" />
                <span className="text-sm font-black uppercase text-[#334155] tracking-tight">DATA CONSOLE</span>
              </div>
              <button onClick={resetData} title="Clear Database" className="text-rose-400 hover:text-rose-600 p-1.5 rounded-xl hover:bg-rose-50 transition-all flex items-center gap-1.5">
                <Trash2 size={18}/>
              </button>
            </div>
            
            {/* Tab Navigation */}
            <div className="flex px-5 py-2.5 border-b border-slate-50 bg-[#f8fafc]/50">
              {['PASTE', 'SHEET', 'CSV', 'TEXT', 'CODES'].map((t) => (
                <button 
                  key={t} onClick={() => setAdminTab(t.toLowerCase() as AdminTab)}
                  className={`flex-1 py-2 text-[11px] font-black rounded-xl transition-all duration-200 ${adminTab === t.toLowerCase() ? 'bg-white text-amber-700 shadow-md border border-slate-100' : 'text-slate-400 hover:text-slate-600'}`}
                >
                  {t}
                </button>
              ))}
            </div>
            
            <div className="p-6 space-y-5">
              <div className="min-h-[140px]">
                {adminTab === 'paste' && (
                  <textarea 
                    value={manualPaste} onChange={(e)=>setManualPaste(e.target.value)} 
                    placeholder="Name, Phone (ഓരോ വരിയിലും ഓരോരുത്തർ)..." 
                    className="w-full p-4 bg-[#f8fafc] border border-slate-100 rounded-2xl text-sm h-32 outline-none focus:ring-2 focus:ring-amber-500/10 resize-none font-medium text-slate-600 shadow-inner" 
                  />
                )}
                {adminTab === 'sheet' && (
                  <div className="space-y-3">
                    <p className="text-[10px] font-bold text-slate-400 uppercase ml-1">Google Sheet Public CSV Link</p>
                    <input 
                      type="text" value={sheetUrl} onChange={(e)=>setSheetUrl(e.target.value)} 
                      placeholder="https://docs.google.com/spreadsheets/d/.../export?format=csv" 
                      className="w-full p-4 bg-[#f8fafc] border border-slate-100 rounded-2xl text-sm outline-none font-medium shadow-inner" 
                    />
                  </div>
                )}
                {adminTab === 'csv' && (
                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 bg-[#f8fafc] flex flex-col items-center group hover:border-amber-300 transition-all cursor-pointer">
                    <input type="file" accept=".csv" id="csv-up" onChange={handleFileUpload} className="hidden" />
                    <label htmlFor="csv-up" className="cursor-pointer text-xs font-black text-slate-400 uppercase flex flex-col items-center gap-3">
                      <div className="bg-white p-4 rounded-full shadow-md group-hover:scale-110 transition-transform"><Upload size={28} className="text-amber-600"/></div>
                      Click to Upload .CSV
                    </label>
                  </div>
                )}
                {adminTab === 'text' && (
                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 bg-[#f8fafc] flex flex-col items-center group hover:border-amber-300 transition-all cursor-pointer">
                    <input type="file" accept=".txt" id="txt-up" onChange={handleFileUpload} className="hidden" />
                    <label htmlFor="txt-up" className="cursor-pointer text-xs font-black text-slate-400 uppercase flex flex-col items-center gap-3">
                      <div className="bg-white p-4 rounded-full shadow-md group-hover:scale-110 transition-transform"><FileText size={28} className="text-amber-600"/></div>
                      Click to Upload .TXT
                    </label>
                  </div>
                )}
                {adminTab === 'codes' && (
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto scrollbar-hide p-1">
                    {SECRET_MARKETING_CODES.map((c, i) => (
                      <div key={i} className="bg-slate-50 border border-slate-100 p-3 rounded-2xl text-[10px] font-mono text-center font-bold text-slate-500 shadow-sm">{c}</div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={adminTab === 'sheet' ? handleSheetFetch : handleManualUpload} 
                  disabled={loading}
                  className="w-full bg-[#334155] hover:bg-black text-white py-4.5 rounded-[1.25rem] font-black text-sm shadow-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 size={20} className="animate-spin" /> : "ADD TO LIST"}
                </button>
              </div>

              {uploadStatus.message && (
                <div className={`p-4 rounded-2xl text-[11px] font-black flex items-center gap-3 ${uploadStatus.type === 'error' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-800'}`}>
                  <CheckCircle2 size={18}/> {uploadStatus.message}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. Staff Access Terminal */}
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200">
          {!isStaffAuthenticated ? (
            <div className="space-y-6 text-center py-4">
              <div className="bg-slate-50 w-16 h-16 rounded-[1.5rem] flex items-center justify-center mx-auto shadow-inner rotate-3">
                <Lock size={32} className="text-slate-400" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-tighter">Staff Terminal</h3>
                <p className="text-[11px] text-slate-400 font-medium italic">തുടങ്ങാൻ രഹസ്യ കോഡ് നൽകുക.</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 max-w-sm mx-auto">
                <input 
                  type="text" value={staffCodeInput} onChange={(e)=>setStaffCodeInput(e.target.value)} 
                  onKeyPress={(e)=>e.key==='Enter'&&handleStaffAuth()} 
                  placeholder="CODE..." 
                  className="flex-1 p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none text-xs text-center font-black tracking-[0.5em] uppercase focus:ring-4 focus:ring-amber-500/5 transition-all" 
                />
                <button onClick={handleStaffAuth} className="bg-amber-500 text-white px-10 py-4 sm:py-0 rounded-2xl text-xs font-black shadow-lg shadow-amber-100 hover:bg-amber-600 transition-all active:scale-95">LOGIN</button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <div className="flex justify-between items-center pb-3 border-b border-slate-50">
                <span className="text-[11px] font-black text-amber-600 uppercase flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" /> Active Operator
                </span>
                <button onClick={()=>setIsStaffAuthenticated(false)} className="text-[10px] font-bold text-slate-300 uppercase hover:text-rose-500 transition-colors">Logout</button>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input 
                    type="text" value={userName} onChange={(e)=>setUserName(e.target.value)} 
                    placeholder="ನಿങ്ങളുടെ പേര്..." 
                    className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl text-xs font-black pl-12 outline-none shadow-inner focus:ring-4 focus:ring-amber-500/5 transition-all" 
                  />
                  <User size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                </div>
                <button 
                  onClick={getNumbers} 
                  disabled={loading || (assignedNumbers.length > 0 && !isBatchComplete)} 
                  className="bg-amber-500 text-white px-8 py-4 sm:py-0 rounded-2xl text-[11px] font-black uppercase shadow-2xl shadow-amber-200/50 active:scale-95 disabled:opacity-30 hover:bg-amber-600 transition-all"
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : `GET BATCH (${BATCH_SIZE})`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 4. AI Generator & Queue */}
        {assignedNumbers.length > 0 && (
          <div className="space-y-5">
            <div className="bg-white p-6 rounded-[2.5rem] border border-amber-100 shadow-2xl shadow-amber-100/30 relative overflow-hidden animate-in zoom-in-95 duration-500">
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles size={20} className="text-amber-500" />
                  <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Message Studio</span>
                </div>
                <button 
                  onClick={handleAIGenerate} 
                  disabled={isGenerating} 
                  className="flex items-center gap-2 px-5 py-2 bg-amber-50 text-amber-700 rounded-2xl text-[10px] font-black uppercase border border-amber-100 hover:bg-amber-100 transition-all active:scale-95 shadow-sm"
                >
                  {isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Smartphone size={16} />}
                  Auto Write
                </button>
              </div>
              <textarea 
                value={message} onChange={(e)=>setMessage(e.target.value)} 
                placeholder="മെസ്സേജ് ഇവിടെ ടൈപ്പ് ചെയ്യുക..." 
                className="w-full p-5 bg-slate-50 border border-slate-50 rounded-[1.5rem] text-[14px] font-bold h-20 outline-none focus:ring-4 focus:ring-amber-200/20 resize-none text-slate-700 shadow-inner leading-relaxed" 
              />
              <div className="flex justify-between items-center mt-4 px-2">
                <div className="flex items-center gap-3">
                  <div className="h-2.5 w-36 bg-slate-100 rounded-full overflow-hidden shadow-inner">
                    <div className={`h-full transition-all duration-1000 ${isBatchComplete ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${(sentIds.size/assignedNumbers.length)*100}%` }} />
                  </div>
                  <span className={`text-[10px] font-black uppercase tracking-tight ${isBatchComplete ? 'text-emerald-600' : 'text-amber-600'}`}>{sentIds.size} / {assignedNumbers.length} SENT</span>
                </div>
                <span className="text-[11px] font-mono font-bold text-slate-300">{message.length}/200</span>
              </div>
            </div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between px-3">
                <div className="flex items-center gap-2">
                  <ListChecks size={20} className="text-slate-400" />
                  <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Dispatch Queue</h4>
                </div>
              </div>
              
              <div className="grid gap-3">
                {assignedNumbers.map((item, idx) => {
                  const isSent = sentIds.has(item.id);
                  return (
                    <div 
                      key={item.id} 
                      className={`bg-white px-6 py-4 rounded-[1.75rem] border flex items-center justify-between transition-all duration-500 ${isSent ? 'bg-emerald-50 border-emerald-200 shadow-emerald-50' : 'border-slate-100 shadow-xl shadow-slate-200/20 hover:border-amber-200 group'}`}
                    >
                      <div className="flex items-center gap-5">
                        <div className={`w-12 h-12 rounded-[1.25rem] flex items-center justify-center text-[14px] font-black transition-colors ${isSent ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-50 text-amber-500 shadow-inner group-hover:bg-amber-100'}`}>
                          {isSent ? <CheckCircle2 size={24}/> : idx + 1}
                        </div>
                        <div>
                          <p className={`text-[10px] font-black uppercase mb-0.5 tracking-tight ${isSent ? 'text-emerald-400' : 'text-slate-300'}`}>{item.name}</p>
                          <p className={`text-lg font-black tracking-tight leading-none ${isSent ? 'text-emerald-800' : 'text-slate-900'}`}>{item.phone}</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => handleSendMessage(item)} 
                        disabled={isSent} 
                        className={`p-4 rounded-[1.25rem] transition-all ${isSent ? 'text-emerald-400 bg-emerald-100/50 cursor-default' : 'bg-amber-500 text-white shadow-2xl shadow-amber-200 active:scale-90 hover:bg-amber-600'}`}
                      >
                        <Send size={24} />
                      </button>
                    </div>
                  );
                })}
              </div>

              {isBatchComplete && (
                <div className="bg-emerald-600 p-8 rounded-[2.5rem] text-center space-y-4 animate-in zoom-in duration-500 shadow-2xl shadow-emerald-200">
                   <div className="bg-white/20 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-2">
                      <PartyPopper className="text-white" size={32} />
                    </div>
                    <h2 className="text-2xl font-black text-white tracking-tight">മികച്ച ജോലി, {userName}!</h2>
                    <p className="text-emerald-100 font-bold uppercase tracking-widest text-xs">ബാച്ച് പൂർത്തിയായി.</p>
                    <button 
                      onClick={() => window.location.reload()} 
                      className="w-full bg-white text-emerald-700 py-4 rounded-[1.5rem] font-black text-sm uppercase shadow-xl hover:scale-105 transition-transform"
                    >
                      GET NEXT BATCH
                    </button>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <footer className="text-center mt-16 pb-20 opacity-20 flex flex-col items-center gap-3">
        <Database size={24} className="text-slate-900" />
        <span className="text-[10px] font-black tracking-[0.8em] uppercase">Distributor Engine v3.9 • ADS@2026</span>
      </footer>
    </div>
  );
}
