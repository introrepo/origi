import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  Timestamp 
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User
} from 'firebase/auth';
import { db, auth } from './firebase';
import { 
  Globe, 
  Clock, 
  Terminal, 
  Shield, 
  LogOut, 
  LogIn, 
  RefreshCw,
  ChevronRight,
  Code2,
  ExternalLink
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ExternalRequest {
  id: string;
  method: string;
  headers: Record<string, string>;
  body: string;
  origin: string;
  timestamp: Timestamp;
}

export default function App() {
  const [requests, setRequests] = useState<ExternalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<ExternalRequest | null>(null);

  useEffect(() => {
    const q = query(collection(db, 'requests'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const reqs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ExternalRequest[];
      setRequests(reqs);
      setLoading(false);
    }, (error) => {
      console.error("Firestore error:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
      </div>
    );
  }

  const receiveUrl = `${window.location.origin}/api/receive`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-slate-950/80 backdrop-blur-md border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-900/20">
              <Globe className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-lg text-white leading-tight">Request Receiver</h1>
              <p className="text-xs text-slate-500 font-mono">v1.0.0 • Public Monitor</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-xs font-medium text-slate-400">Live</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Endpoint Info */}
        <section className="mb-10">
          <div className="bg-gradient-to-br from-blue-600/10 to-purple-600/10 border border-blue-500/20 rounded-2xl p-6 relative overflow-hidden">
            <div className="relative z-10">
              <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Terminal className="w-4 h-4" />
                Your Webhook Endpoint
              </h2>
              <div className="flex flex-col md:flex-row gap-4 items-start md:items-center">
                <div className="flex-1 w-full font-mono text-sm bg-slate-950/50 border border-slate-800 p-4 rounded-xl text-blue-300 break-all">
                  {receiveUrl}
                </div>
                <button 
                  onClick={() => navigator.clipboard.writeText(receiveUrl)}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all flex items-center gap-2 shrink-0"
                >
                  <Code2 className="w-4 h-4" />
                  Copy URL
                </button>
              </div>
              <p className="mt-4 text-sm text-slate-400">
                Send POST or GET requests to this URL from any origin. All requests are logged and displayed below.
              </p>
            </div>
            <div className="absolute top-0 right-0 -mt-8 -mr-8 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full" />
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Requests List */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                Recent Requests
                <span className="bg-slate-900 text-slate-400 text-xs px-2 py-0.5 rounded-full border border-slate-800">
                  {requests.length}
                </span>
              </h3>
            </div>

            {requests.length === 0 ? (
              <div className="bg-slate-900/50 border border-dashed border-slate-800 rounded-2xl p-12 text-center">
                <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4">
                  <RefreshCw className="w-6 h-6 text-slate-600" />
                </div>
                <p className="text-slate-500">Waiting for incoming requests...</p>
              </div>
            ) : (
              <div className="space-y-3">
                {requests.map((req) => (
                  <button
                    key={req.id}
                    onClick={() => setSelectedRequest(req)}
                    className={cn(
                      "w-full text-left p-4 rounded-xl border transition-all group relative overflow-hidden",
                      selectedRequest?.id === req.id
                        ? "bg-blue-600/10 border-blue-500/50 shadow-lg shadow-blue-900/10"
                        : "bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50"
                    )}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider",
                          req.method === 'POST' ? "bg-green-500/20 text-green-400" : "bg-blue-500/20 text-blue-400"
                        )}>
                          {req.method}
                        </span>
                        <span className="text-xs text-slate-500 font-mono truncate max-w-[150px] md:max-w-xs">
                          {req.origin}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-500 text-[10px] font-mono">
                        <Clock className="w-3 h-3" />
                        {req.timestamp?.toDate().toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-300 font-mono truncate">
                        {req.body ? (req.body.length > 50 ? req.body.substring(0, 50) + '...' : req.body) : 'No body'}
                      </p>
                      <ChevronRight className={cn(
                        "w-4 h-4 transition-transform",
                        selectedRequest?.id === req.id ? "text-blue-400 translate-x-1" : "text-slate-600 group-hover:translate-x-1"
                      )} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Request Details */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <h3 className="text-lg font-semibold text-white mb-4">Details</h3>
              {selectedRequest ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                  <div className="p-4 border-b border-slate-800 bg-slate-950/50 flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400">ID: {selectedRequest.id.substring(0, 8)}...</span>
                    <button 
                      onClick={() => setSelectedRequest(null)}
                      className="text-slate-500 hover:text-white text-xs"
                    >
                      Close
                    </button>
                  </div>
                  <div className="p-6 space-y-6">
                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Origin</label>
                      <div className="flex items-center gap-2 text-sm text-blue-300 bg-blue-500/5 p-2 rounded-lg border border-blue-500/10">
                        <Globe className="w-4 h-4" />
                        <span className="truncate">{selectedRequest.origin}</span>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Headers</label>
                      <div className="bg-slate-950 rounded-xl p-4 font-mono text-[11px] max-h-48 overflow-y-auto border border-slate-800">
                        {Object.entries(selectedRequest.headers).map(([key, value]) => (
                          <div key={key} className="mb-1 last:mb-0">
                            <span className="text-purple-400">{key}:</span> <span className="text-slate-300">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Body</label>
                      <div className="bg-slate-950 rounded-xl p-4 font-mono text-[11px] min-h-[100px] border border-slate-800 whitespace-pre-wrap break-all text-green-400">
                        {selectedRequest.body || 'Empty body'}
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                      <span>Received At</span>
                      <span>{selectedRequest.timestamp?.toDate().toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-8 text-center">
                  <div className="w-12 h-12 bg-slate-800/50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <ExternalLink className="w-6 h-6 text-slate-700" />
                  </div>
                  <p className="text-slate-500 text-sm italic">Select a request from the list to view full details including headers and payload.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-slate-900 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-slate-600 text-xs">
            Built with React, Express & Firebase • CORS Enabled Receiver
          </p>
        </div>
      </footer>
    </div>
  );
}
