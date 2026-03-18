import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Lock, HardDrive, DollarSign, LogOut, Settings, BarChart3,
  Folder, FileText, Shield, Eye, RefreshCw
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { useAuth } from '../context/AuthContext';
import { providerAPI } from '../utils/api';
import { toast } from 'sonner';

const ProviderStorage = () => {
  const navigate = useNavigate();
  const { user, logout, isProvider } = useAuth();
  const [storageData, setStorageData] = useState(null);
  const [browseData, setBrowseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('summary'); // 'summary' or 'browse'

  useEffect(() => {
    if (!isProvider) {
      navigate('/dashboard');
      return;
    }
    loadData();
  }, [isProvider, navigate]);

  const loadData = async () => {
    try {
      const [storage, browse] = await Promise.all([
        providerAPI.getStorage(),
        providerAPI.browseStorage()
      ]);
      setStorageData(storage);
      setBrowseData(browse);
    } catch (error) {
      toast.error('Failed to load storage data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Logged out successfully');
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="min-h-screen bg-vault-charcoal">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 bottom-0 w-64 bg-vault-charcoal border-r border-white/5 flex flex-col z-40">
        <div className="p-6 border-b border-white/5">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-vault-green rounded-lg flex items-center justify-center">
              <Lock className="w-4 h-4 text-black" />
            </div>
            <span className="font-cabinet font-bold text-xl text-white">VaultPeer</span>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <Link 
            to="/dashboard" 
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <BarChart3 className="w-5 h-5" />
            <span>Dashboard</span>
          </Link>
          <Link 
            to="/provider/listings" 
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <HardDrive className="w-5 h-5" />
            <span>My Listings</span>
          </Link>
          <Link 
            to="/provider/storage" 
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 text-white"
          >
            <Folder className="w-5 h-5" />
            <span className="font-medium">My Storage</span>
          </Link>
          <Link 
            to="/provider/earnings" 
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <DollarSign className="w-5 h-5" />
            <span>Earnings</span>
          </Link>
          <Link 
            to="/settings" 
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <Settings className="w-5 h-5" />
            <span>Settings</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-white/5">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-vault-subtle flex items-center justify-center">
              <span className="font-cabinet font-bold text-vault-green">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-zinc-500 capitalize">{user?.role}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            className="w-full justify-start text-zinc-400 hover:text-white"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Log Out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-8">
              <div>
                <h1 className="font-cabinet text-3xl font-bold text-white mb-2">
                  Provider Storage
                </h1>
                <p className="text-zinc-400">
                  View encrypted client files stored on your hard drive
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Button
                  variant={viewMode === 'summary' ? 'default' : 'outline'}
                  className={viewMode === 'summary' ? 'bg-vault-green text-black' : 'border-white/10'}
                  onClick={() => setViewMode('summary')}
                >
                  Summary
                </Button>
                <Button
                  variant={viewMode === 'browse' ? 'default' : 'outline'}
                  className={viewMode === 'browse' ? 'bg-vault-green text-black' : 'border-white/10'}
                  onClick={() => setViewMode('browse')}
                >
                  <Eye className="w-4 h-4 mr-2" />
                  Browse Files
                </Button>
                <Button variant="outline" className="border-white/10" onClick={loadData}>
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>

            {/* Storage Stats */}
            {storageData && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="solid-card rounded-xl p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-vault-green/10 flex items-center justify-center">
                      <HardDrive className="w-5 h-5 text-vault-green" />
                    </div>
                    <span className="text-zinc-400">Total Files</span>
                  </div>
                  <p className="font-cabinet text-3xl font-bold text-white">
                    {storageData.total_files}
                  </p>
                </div>
                <div className="solid-card rounded-xl p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-vault-indigo/10 flex items-center justify-center">
                      <Shield className="w-5 h-5 text-vault-indigo" />
                    </div>
                    <span className="text-zinc-400">Storage Used</span>
                  </div>
                  <p className="font-cabinet text-3xl font-bold text-white">
                    {formatBytes(storageData.total_size_bytes)}
                  </p>
                </div>
                <div className="solid-card rounded-xl p-6">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                      <Folder className="w-5 h-5 text-blue-400" />
                    </div>
                    <span className="text-zinc-400">Active Contracts</span>
                  </div>
                  <p className="font-cabinet text-3xl font-bold text-white">
                    {storageData.contracts?.length || 0}
                  </p>
                </div>
              </div>
            )}

            {/* Storage Path Info */}
            {browseData && (
              <div className="p-4 rounded-lg bg-vault-subtle border border-white/5 mb-6">
                <div className="flex items-center gap-2 text-sm">
                  <Folder className="w-4 h-4 text-vault-green" />
                  <span className="text-zinc-400">Storage Location:</span>
                  <code className="text-vault-green font-mono">{browseData.storage_root}</code>
                  {browseData.exists ? (
                    <Badge className="bg-vault-green/20 text-vault-green">Active</Badge>
                  ) : (
                    <Badge className="bg-yellow-500/20 text-yellow-500">Empty</Badge>
                  )}
                </div>
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="w-8 h-8 border-2 border-vault-green border-t-transparent rounded-full animate-spin" />
              </div>
            ) : viewMode === 'summary' ? (
              /* Summary View */
              <div className="space-y-4">
                {storageData?.contracts?.length > 0 ? (
                  storageData.contracts.map((contract) => (
                    <div key={contract.contract_id} className="solid-card rounded-xl p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg bg-vault-indigo/10 border border-vault-indigo/30 flex items-center justify-center">
                            <Folder className="w-6 h-6 text-vault-indigo" />
                          </div>
                          <div>
                            <p className="font-cabinet font-bold text-white">
                              Contract: {contract.contract_id.substring(0, 8)}...
                            </p>
                            <p className="text-zinc-400 text-sm">
                              {contract.file_count} encrypted files
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-vault-green">
                            {formatBytes(contract.total_size_bytes)}
                          </p>
                          <p className="text-xs text-zinc-500">storage used</p>
                        </div>
                      </div>

                      <div className="border-t border-white/5 pt-4">
                        <p className="text-xs text-zinc-500 mb-2">Encrypted Files:</p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {contract.files.slice(0, 8).map((file) => (
                            <div 
                              key={file.file_id}
                              className="p-3 rounded-lg bg-vault-charcoal border border-white/5"
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <Lock className="w-3 h-3 text-vault-green" />
                                <span className="text-xs text-white truncate">
                                  {file.encrypted_filename}
                                </span>
                              </div>
                              <p className="text-xs text-zinc-500">
                                {formatBytes(file.size_bytes)}
                              </p>
                            </div>
                          ))}
                          {contract.files.length > 8 && (
                            <div className="p-3 rounded-lg bg-vault-charcoal border border-white/5 flex items-center justify-center">
                              <span className="text-xs text-zinc-400">
                                +{contract.files.length - 8} more
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-16 solid-card rounded-xl">
                    <HardDrive className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
                    <h3 className="font-cabinet text-xl font-bold text-white mb-2">
                      No Files Stored Yet
                    </h3>
                    <p className="text-zinc-400">
                      When clients upload files to your storage, they'll appear here (encrypted).
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* Browse View - Filesystem style */
              <div className="solid-card rounded-xl overflow-hidden">
                <div className="p-4 border-b border-white/5 bg-vault-subtle">
                  <p className="font-mono text-sm text-vault-green">
                    {browseData?.storage_root || '/app/storage/[provider_id]'}
                  </p>
                </div>
                
                {browseData?.directories?.length > 0 ? (
                  <div className="divide-y divide-white/5">
                    {browseData.directories.map((dir) => (
                      <div key={dir.contract_id} className="p-4">
                        <div className="flex items-center gap-2 mb-3">
                          <Folder className="w-5 h-5 text-vault-indigo" />
                          <span className="font-mono text-white">{dir.contract_id}/</span>
                        </div>
                        <div className="ml-6 space-y-1">
                          {dir.files.map((file, idx) => (
                            <div 
                              key={idx}
                              className="flex items-center justify-between py-2 px-3 rounded bg-vault-charcoal"
                            >
                              <div className="flex items-center gap-2">
                                {file.type === 'encrypted' ? (
                                  <Lock className="w-4 h-4 text-vault-green" />
                                ) : (
                                  <FileText className="w-4 h-4 text-zinc-500" />
                                )}
                                <span className="font-mono text-sm text-white">{file.name}</span>
                                {file.type === 'encrypted' && (
                                  <Badge className="bg-vault-green/20 text-vault-green text-xs">
                                    AES-256
                                  </Badge>
                                )}
                              </div>
                              <span className="font-mono text-xs text-zinc-500">
                                {formatBytes(file.size_bytes)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-12 text-center">
                    <Folder className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
                    <p className="text-zinc-400">Storage directory is empty</p>
                  </div>
                )}
              </div>
            )}

            {/* Security Notice */}
            <div className="mt-8 p-4 rounded-lg bg-vault-green/5 border border-vault-green/20">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-vault-green mt-0.5" />
                <div>
                  <p className="font-medium text-vault-green mb-1">Zero-Knowledge Security</p>
                  <p className="text-sm text-zinc-400">
                    All files stored on your drive are encrypted with AES-256-GCM. 
                    You can see the files exist but cannot decrypt or view their contents. 
                    Only the client with the encryption key can access the data.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default ProviderStorage;
