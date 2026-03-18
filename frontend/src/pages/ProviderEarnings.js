import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Lock, HardDrive, DollarSign, LogOut, Settings, BarChart3,
  TrendingUp, Calendar, Download
} from 'lucide-react';
import { Button } from '../components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import { useAuth } from '../context/AuthContext';
import { providerAPI } from '../utils/api';
import { toast } from 'sonner';

const ProviderEarnings = () => {
  const navigate = useNavigate();
  const { user, logout, isProvider } = useAuth();
  const [earnings, setEarnings] = useState(null);
  const [stats, setStats] = useState(null);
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
      const [earningsData, statsData] = await Promise.all([
        providerAPI.getEarnings(),
        providerAPI.getStats()
      ]);
      setEarnings(earningsData);
      setStats(statsData);
    } catch (error) {
      toast.error('Failed to load earnings');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Logged out successfully');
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
            to="/provider/earnings" 
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 text-white"
          >
            <DollarSign className="w-5 h-5" />
            <span className="font-medium">Earnings</span>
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
                <h1 className="font-cabinet text-3xl font-bold text-white mb-2">Earnings</h1>
                <p className="text-zinc-400">Track your storage rental income</p>
              </div>
              <Button variant="outline" className="border-white/10">
                <Download className="w-4 h-4 mr-2" />
                Export Report
              </Button>
            </div>

            {/* Earnings Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="solid-card rounded-xl p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-vault-green/10 flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-vault-green" />
                  </div>
                  <span className="text-zinc-400">Total Earnings</span>
                </div>
                <p className="font-cabinet text-3xl font-bold text-vault-green tabular-nums">
                  ${earnings?.total_earnings?.toFixed(2) || '0.00'}
                </p>
                <p className="text-xs text-zinc-500 mt-1">After 15% platform fee</p>
              </div>

              <div className="solid-card rounded-xl p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-vault-indigo/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-vault-indigo" />
                  </div>
                  <span className="text-zinc-400">Active Contracts</span>
                </div>
                <p className="font-cabinet text-3xl font-bold text-white tabular-nums">
                  {stats?.active_contracts || 0}
                </p>
                <p className="text-xs text-zinc-500 mt-1">Generating income</p>
              </div>

              <div className="solid-card rounded-xl p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-blue-400" />
                  </div>
                  <span className="text-zinc-400">Storage Sold</span>
                </div>
                <p className="font-cabinet text-3xl font-bold text-white tabular-nums">
                  {stats?.total_storage_sold?.toFixed(0) || 0} GB
                </p>
                <p className="text-xs text-zinc-500 mt-1">Currently rented</p>
              </div>
            </div>

            {/* Transactions Table */}
            <div className="solid-card rounded-xl overflow-hidden">
              <div className="p-6 border-b border-white/5">
                <h2 className="font-cabinet text-xl font-bold text-white">Transaction History</h2>
              </div>
              
              {loading ? (
                <div className="p-8 text-center">
                  <div className="w-8 h-8 border-2 border-vault-green border-t-transparent rounded-full animate-spin mx-auto" />
                </div>
              ) : earnings?.transactions?.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Contract ID</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Platform Fee</TableHead>
                      <TableHead>Your Earnings</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {earnings.transactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="font-mono text-sm">
                          {new Date(tx.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="font-mono text-sm text-zinc-400">
                          {tx.contract_id.substring(0, 8)}...
                        </TableCell>
                        <TableCell className="font-mono">
                          ${tx.amount.toFixed(2)}
                        </TableCell>
                        <TableCell className="font-mono text-zinc-400">
                          -${tx.platform_fee.toFixed(2)}
                        </TableCell>
                        <TableCell className="font-mono text-vault-green">
                          +${tx.provider_payout.toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded text-xs ${
                            tx.payment_status === 'paid' 
                              ? 'bg-vault-green/20 text-vault-green' 
                              : 'bg-yellow-500/20 text-yellow-500'
                          }`}>
                            {tx.payment_status}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="p-12 text-center">
                  <DollarSign className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
                  <h3 className="font-cabinet text-lg font-bold text-white mb-2">No Transactions Yet</h3>
                  <p className="text-zinc-400">When clients purchase your storage, transactions will appear here.</p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default ProviderEarnings;
