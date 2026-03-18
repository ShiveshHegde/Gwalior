import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Lock, HardDrive, LogOut, Settings, BarChart3, FolderOpen,
  ChevronRight, Shield, CreditCard
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { useAuth } from '../context/AuthContext';
import { contractsAPI, clientAPI, paymentsAPI } from '../utils/api';
import { toast } from 'sonner';

const MyStorage = () => {
  const navigate = useNavigate();
  const { user, logout, isAuthenticated } = useAuth();
  const [contracts, setContracts] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    loadData();
  }, [isAuthenticated, navigate]);

  const loadData = async () => {
    try {
      const [contractsData, statsData] = await Promise.all([
        contractsAPI.getAll(),
        clientAPI.getStats()
      ]);
      // Filter only client's contracts
      setContracts(contractsData.filter(c => c.client_id === user.id));
      setStats(statsData);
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

  const activeContracts = contracts.filter(c => c.status === 'active');
  const pendingContracts = contracts.filter(c => c.status === 'pending_payment');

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
            to="/marketplace" 
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <HardDrive className="w-5 h-5" />
            <span>Marketplace</span>
          </Link>
          <Link 
            to="/my-storage" 
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 text-white"
          >
            <FolderOpen className="w-5 h-5" />
            <span className="font-medium">My Storage</span>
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
                <h1 className="font-cabinet text-3xl font-bold text-white mb-2">My Storage</h1>
                <p className="text-zinc-400">Manage your encrypted storage subscriptions</p>
              </div>
              <Button 
                className="bg-vault-green text-black font-bold"
                onClick={() => navigate('/marketplace')}
              >
                Get More Storage
              </Button>
            </div>

            {/* Stats Overview */}
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="solid-card rounded-xl p-5">
                  <p className="text-zinc-400 text-sm mb-1">Total Storage</p>
                  <p className="font-cabinet text-2xl font-bold text-white tabular-nums">
                    {stats.total_storage_gb.toFixed(1)} GB
                  </p>
                </div>
                <div className="solid-card rounded-xl p-5">
                  <p className="text-zinc-400 text-sm mb-1">Used Storage</p>
                  <p className="font-cabinet text-2xl font-bold text-vault-green tabular-nums">
                    {stats.used_storage_gb.toFixed(2)} GB
                  </p>
                </div>
                <div className="solid-card rounded-xl p-5">
                  <p className="text-zinc-400 text-sm mb-1">Files Stored</p>
                  <p className="font-cabinet text-2xl font-bold text-white tabular-nums">
                    {stats.file_count}
                  </p>
                </div>
                <div className="solid-card rounded-xl p-5">
                  <p className="text-zinc-400 text-sm mb-1">Monthly Cost</p>
                  <p className="font-cabinet text-2xl font-bold text-white tabular-nums">
                    ${stats.monthly_cost.toFixed(2)}
                  </p>
                </div>
              </div>
            )}

            {/* Pending Contracts */}
            {pendingContracts.length > 0 && (
              <div className="mb-8">
                <h2 className="font-cabinet text-xl font-bold text-yellow-500 mb-4">
                  Pending Payment
                </h2>
                <div className="space-y-4">
                  {pendingContracts.map((contract) => (
                    <PendingContractCard 
                      key={contract.id} 
                      contract={contract}
                      onCompletePayment={async () => {
                        try {
                          const { checkout_url } = await paymentsAPI.createCheckout({
                            contract_id: contract.id,
                            origin_url: window.location.origin
                          });
                          window.location.href = checkout_url;
                        } catch (error) {
                          toast.error('Failed to initiate payment');
                        }
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Active Contracts */}
            {activeContracts.length > 0 ? (
              <div>
                <h2 className="font-cabinet text-xl font-bold text-white mb-4">
                  Active Storage ({activeContracts.length})
                </h2>
                <div className="space-y-4">
                  {activeContracts.map((contract) => (
                    <ContractCard 
                      key={contract.id} 
                      contract={contract}
                      onClick={() => navigate(`/files/${contract.id}`)}
                    />
                  ))}
                </div>
              </div>
            ) : loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="solid-card rounded-xl p-6 animate-pulse">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-vault-subtle rounded-lg" />
                      <div className="flex-1">
                        <div className="h-4 bg-vault-subtle rounded w-1/3 mb-2" />
                        <div className="h-3 bg-vault-subtle rounded w-1/4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-16 solid-card rounded-xl">
                <HardDrive className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
                <h3 className="font-cabinet text-xl font-bold text-white mb-2">No Active Storage</h3>
                <p className="text-zinc-400 mb-6">Browse the marketplace to find secure storage providers.</p>
                <Button 
                  className="bg-vault-green text-black font-bold"
                  onClick={() => navigate('/marketplace')}
                >
                  Browse Marketplace
                </Button>
              </div>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
};

const ContractCard = ({ contract, onClick }) => {
  const usedPercent = contract.allocated_gb > 0 
    ? ((contract.used_gb || 0) / contract.allocated_gb) * 100 
    : 0;

  return (
    <div 
      className="solid-card rounded-xl p-6 cursor-pointer hover:border-vault-green/50 transition-all group"
      onClick={onClick}
      data-testid={`contract-${contract.id}`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-vault-green/10 border border-vault-green/30 flex items-center justify-center group-hover:bg-vault-green group-hover:border-vault-green transition-all">
            <HardDrive className="w-7 h-7 text-vault-green group-hover:text-black transition-colors" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-cabinet font-bold text-lg text-white">{contract.provider_name}</p>
              <Shield className="w-4 h-4 text-vault-green" />
            </div>
            <p className="text-zinc-400 text-sm">{contract.allocated_gb} GB encrypted storage</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-vault-green text-lg">${contract.monthly_cost.toFixed(2)}/mo</p>
          <p className="text-xs text-zinc-500">
            Since {new Date(contract.start_date).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-sm mb-1">
          <span className="text-zinc-400">Storage Used</span>
          <span className="font-mono text-white">
            {(contract.used_gb || 0).toFixed(2)} / {contract.allocated_gb} GB
          </span>
        </div>
        <Progress value={usedPercent} className="h-2" />
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-white/5">
        <div className="flex items-center gap-2 text-xs text-zinc-500">
          <div className="w-2 h-2 bg-vault-green rounded-full" />
          Active
        </div>
        <span className="text-vault-green text-sm flex items-center gap-1 group-hover:translate-x-1 transition-transform">
          Manage Files <ChevronRight className="w-4 h-4" />
        </span>
      </div>
    </div>
  );
};

const PendingContractCard = ({ contract, onCompletePayment }) => {
  const [processing, setProcessing] = useState(false);

  const handleClick = async () => {
    setProcessing(true);
    try {
      await onCompletePayment();
    } catch (e) {
      setProcessing(false);
    }
  };

  return (
    <div 
      className="solid-card rounded-xl p-5 border-yellow-500/30"
      data-testid={`pending-contract-${contract.id}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-yellow-500/10 flex items-center justify-center">
            <HardDrive className="w-6 h-6 text-yellow-500" />
          </div>
          <div>
            <p className="font-cabinet font-bold text-white">{contract.provider_name}</p>
            <p className="text-zinc-400 text-sm">{contract.allocated_gb} GB allocated • ${contract.monthly_cost.toFixed(2)}/mo</p>
          </div>
        </div>
        <Button 
          className="bg-yellow-500 text-black font-bold hover:bg-yellow-400"
          onClick={handleClick}
          disabled={processing}
        >
          <CreditCard className="w-4 h-4 mr-2" />
          {processing ? 'Redirecting...' : 'Complete Payment'}
        </Button>
      </div>
      <p className="text-xs text-yellow-500/70 mt-3">
        Payment pending. Complete checkout to activate your storage.
      </p>
    </div>
  );
};

export default MyStorage;
