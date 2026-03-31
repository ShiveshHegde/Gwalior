import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Lock, HardDrive, DollarSign, LogOut, Settings, BarChart3,
  Folder, Shield, RefreshCw, AlertCircle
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
  const [storageSummary, setStorageSummary] = useState(null);
  const [allocations, setAllocations] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isProvider) {
      navigate('/dashboard');
      return;
    }
    loadData();
  }, [isProvider, navigate]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [summary, allocs] = await Promise.all([
        providerAPI.getStorageSummary(),
        providerAPI.getAllocations()
      ]);
      setStorageSummary(summary);
      setAllocations(allocs);
    } catch (error) {
      console.error('[v0] Storage load error:', error);
      toast.error('Failed to load storage summary');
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
                  Storage Overview
                </h1>
                <p className="text-zinc-400">
                  Your available storage capacity and client allocations
                </p>
              </div>
              <Button variant="outline" className="border-white/10" onClick={loadData}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-16">
                <div className="w-8 h-8 border-2 border-vault-green border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <>
                {/* Storage Summary Cards */}
                {storageSummary && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                    <div className="solid-card rounded-xl p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-vault-green/10 flex items-center justify-center">
                          <HardDrive className="w-5 h-5 text-vault-green" />
                        </div>
                        <span className="text-zinc-400 text-sm">Total Capacity</span>
                      </div>
                      <p className="font-cabinet text-2xl font-bold text-white">
                        {storageSummary.total_capacity_gb.toFixed(1)} GB
                      </p>
                    </div>

                    <div className="solid-card rounded-xl p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-vault-indigo/10 flex items-center justify-center">
                          <Folder className="w-5 h-5 text-vault-indigo" />
                        </div>
                        <span className="text-zinc-400 text-sm">Allocated</span>
                      </div>
                      <p className="font-cabinet text-2xl font-bold text-white">
                        {storageSummary.allocated_gb.toFixed(1)} GB
                      </p>
                    </div>

                    <div className="solid-card rounded-xl p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                          <Folder className="w-5 h-5 text-blue-400" />
                        </div>
                        <span className="text-zinc-400 text-sm">Available</span>
                      </div>
                      <p className="font-cabinet text-2xl font-bold text-white">
                        {storageSummary.available_gb.toFixed(1)} GB
                      </p>
                    </div>

                    <div className="solid-card rounded-xl p-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                          <Shield className="w-5 h-5 text-yellow-400" />
                        </div>
                        <span className="text-zinc-400 text-sm">Active Allocations</span>
                      </div>
                      <p className="font-cabinet text-2xl font-bold text-white">
                        {storageSummary.allocation_count}
                      </p>
                    </div>
                  </div>
                )}

                {/* Storage Utilization */}
                {storageSummary && (
                  <div className="solid-card rounded-xl p-6 mb-8">
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-medium text-white">Storage Utilization</span>
                        <span className="text-vault-green font-mono font-bold">
                          {storageSummary.utilization_percentage.toFixed(1)}%
                        </span>
                      </div>
                      <Progress 
                        value={storageSummary.utilization_percentage} 
                        className="h-2"
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4 pt-4 border-t border-white/5">
                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Total Capacity</p>
                        <p className="font-mono text-sm font-bold text-white">
                          {storageSummary.total_capacity_gb.toFixed(2)} GB
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Currently Used</p>
                        <p className="font-mono text-sm font-bold text-vault-green">
                          {storageSummary.allocated_gb.toFixed(2)} GB
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-500 mb-1">Remaining</p>
                        <p className="font-mono text-sm font-bold text-blue-400">
                          {storageSummary.available_gb.toFixed(2)} GB
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Security Notice */}
                <div className="p-4 rounded-lg bg-vault-green/5 border border-vault-green/20 mb-8">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-vault-green mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-vault-green mb-1">Filesystem-Level Isolation</p>
                      <p className="text-sm text-zinc-400">
                        Client-purchased storage is physically isolated at the filesystem level. 
                        Your provider process cannot access allocated client directories—security is enforced by the operating system, not just the application.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Allocations List */}
                {allocations && allocations.allocations.length > 0 ? (
                  <div>
                    <h2 className="font-cabinet text-xl font-bold text-white mb-4">
                      Active Allocations ({allocations.allocation_count})
                    </h2>
                    <div className="space-y-3">
                      {allocations.allocations.map((alloc, idx) => (
                        <div 
                          key={idx}
                          className="solid-card rounded-xl p-4 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-vault-indigo/10 flex items-center justify-center">
                              <Folder className="w-5 h-5 text-vault-indigo" />
                            </div>
                            <div>
                              <p className="font-mono text-sm text-white break-all">
                                {alloc.contract_id}
                              </p>
                              <p className="text-xs text-zinc-500">
                                Allocated at {new Date(alloc.allocated_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-mono font-bold text-vault-green">
                              {alloc.current_usage_gb.toFixed(2)} GB
                            </p>
                            <Badge className="bg-vault-green/20 text-vault-green text-xs mt-1">
                              Active
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 solid-card rounded-xl">
                    <Folder className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
                    <h3 className="font-cabinet text-lg font-bold text-white mb-2">
                      No Active Allocations
                    </h3>
                    <p className="text-zinc-400 mb-4">
                      When clients purchase storage from your listings, allocations will appear here.
                    </p>
                  </div>
                )}

                {/* Info Box */}
                <div className="mt-8 p-4 rounded-lg bg-vault-subtle border border-white/5">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-zinc-400 mt-0.5 flex-shrink-0" />
                    <div className="text-sm text-zinc-400">
                      <p className="mb-2">
                        <span className="font-medium">No client details are visible here.</span> 
                        {' '}Your storage summary shows only aggregated metrics and allocation statistics.
                      </p>
                      <p>
                        Individual files and client information remain private and inaccessible—protected by filesystem-level permissions.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default ProviderStorage;
