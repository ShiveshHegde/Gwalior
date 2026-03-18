import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Lock, HardDrive, DollarSign, Users, TrendingUp, Plus, 
  Settings, LogOut, Shield, Zap, FolderOpen, ChevronRight,
  BarChart3, Activity
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { useAuth } from '../context/AuthContext';
import { providerAPI, clientAPI, contractsAPI, listingsAPI } from '../utils/api';
import { toast } from 'sonner';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, logout, isProvider, isClient } = useAuth();
  const [providerStats, setProviderStats] = useState(null);
  const [clientStats, setClientStats] = useState(null);
  const [contracts, setContracts] = useState([]);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        if (isProvider) {
          const [stats, myListings] = await Promise.all([
            providerAPI.getStats(),
            listingsAPI.getMyListings()
          ]);
          setProviderStats(stats);
          setListings(myListings);
        }
        if (isClient) {
          const [stats, myContracts] = await Promise.all([
            clientAPI.getStats(),
            contractsAPI.getAll()
          ]);
          setClientStats(stats);
          setContracts(myContracts.filter(c => c.client_id === user.id));
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [isProvider, isClient, user?.id]);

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
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 text-white"
            data-testid="nav-dashboard"
          >
            <BarChart3 className="w-5 h-5" />
            <span className="font-medium">Dashboard</span>
          </Link>
          
          {isClient && (
            <>
              <Link 
                to="/marketplace" 
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                data-testid="nav-marketplace"
              >
                <HardDrive className="w-5 h-5" />
                <span>Marketplace</span>
              </Link>
              <Link 
                to="/my-storage" 
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                data-testid="nav-my-storage"
              >
                <FolderOpen className="w-5 h-5" />
                <span>My Storage</span>
              </Link>
            </>
          )}

          {isProvider && (
            <>
              <Link 
                to="/provider/listings" 
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                data-testid="nav-listings"
              >
                <HardDrive className="w-5 h-5" />
                <span>My Listings</span>
              </Link>
              <Link 
                to="/provider/earnings" 
                className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                data-testid="nav-earnings"
              >
                <DollarSign className="w-5 h-5" />
                <span>Earnings</span>
              </Link>
            </>
          )}

          <Link 
            to="/settings" 
            className="flex items-center gap-3 px-4 py-3 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
            data-testid="nav-settings"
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
            data-testid="logout-btn"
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
                  Welcome back, {user?.name?.split(' ')[0]}
                </h1>
                <p className="text-zinc-400">
                  {isProvider && isClient ? 'Your provider & client overview' : 
                   isProvider ? 'Your provider dashboard' : 'Your storage overview'}
                </p>
              </div>
              <div className="flex gap-3">
                {isClient && (
                  <Button 
                    className="bg-vault-green text-black font-bold hover:shadow-vault"
                    onClick={() => navigate('/marketplace')}
                    data-testid="browse-storage-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Browse Storage
                  </Button>
                )}
                {isProvider && (
                  <Button 
                    className="bg-vault-indigo text-white font-bold hover:bg-vault-indigo-hover"
                    onClick={() => navigate('/provider/create-listing')}
                    data-testid="create-listing-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Listing
                  </Button>
                )}
              </div>
            </div>

            {/* Provider Stats */}
            {isProvider && providerStats && (
              <div className="mb-8">
                <h2 className="font-cabinet text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-vault-green" />
                  Provider Stats
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <StatCard
                    icon={<DollarSign className="w-5 h-5" />}
                    label="Total Earnings"
                    value={`$${providerStats.total_earnings.toFixed(2)}`}
                    color="green"
                    testId="stat-earnings"
                  />
                  <StatCard
                    icon={<Users className="w-5 h-5" />}
                    label="Active Clients"
                    value={providerStats.active_clients}
                    color="indigo"
                    testId="stat-clients"
                  />
                  <StatCard
                    icon={<HardDrive className="w-5 h-5" />}
                    label="Storage Sold"
                    value={`${providerStats.total_storage_sold.toFixed(1)} GB`}
                    color="blue"
                    testId="stat-storage-sold"
                  />
                  <StatCard
                    icon={<Activity className="w-5 h-5" />}
                    label="Uptime Score"
                    value={`${providerStats.uptime_score}%`}
                    color="green"
                    testId="stat-uptime"
                  />
                </div>

                {/* Storage Utilization */}
                <div className="mt-4 solid-card rounded-xl p-6">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-zinc-400 text-sm">Storage Utilization</span>
                    <span className="font-mono text-vault-green">
                      {providerStats.storage_utilization.toFixed(1)}%
                    </span>
                  </div>
                  <Progress value={providerStats.storage_utilization} className="h-2" />
                  <p className="text-xs text-zinc-500 mt-2">
                    {providerStats.total_storage_sold.toFixed(1)} GB sold of {providerStats.total_storage_listed.toFixed(1)} GB listed
                  </p>
                </div>
              </div>
            )}

            {/* Client Stats */}
            {isClient && clientStats && (
              <div className="mb-8">
                <h2 className="font-cabinet text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-vault-green" />
                  Your Storage
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <StatCard
                    icon={<HardDrive className="w-5 h-5" />}
                    label="Total Storage"
                    value={`${clientStats.total_storage_gb.toFixed(1)} GB`}
                    color="green"
                    testId="stat-total-storage"
                  />
                  <StatCard
                    icon={<Zap className="w-5 h-5" />}
                    label="Used Storage"
                    value={`${clientStats.used_storage_gb.toFixed(2)} GB`}
                    color="indigo"
                    testId="stat-used-storage"
                  />
                  <StatCard
                    icon={<FolderOpen className="w-5 h-5" />}
                    label="Files Stored"
                    value={clientStats.file_count}
                    color="blue"
                    testId="stat-files"
                  />
                  <StatCard
                    icon={<DollarSign className="w-5 h-5" />}
                    label="Monthly Cost"
                    value={`$${clientStats.monthly_cost.toFixed(2)}`}
                    color="yellow"
                    testId="stat-monthly-cost"
                  />
                </div>

                {/* Storage Usage */}
                {clientStats.total_storage_gb > 0 && (
                  <div className="mt-4 solid-card rounded-xl p-6">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-zinc-400 text-sm">Storage Usage</span>
                      <span className="font-mono text-vault-green">
                        {clientStats.storage_utilization.toFixed(1)}%
                      </span>
                    </div>
                    <Progress value={clientStats.storage_utilization} className="h-2" />
                    <p className="text-xs text-zinc-500 mt-2">
                      {clientStats.used_storage_gb.toFixed(2)} GB used of {clientStats.total_storage_gb.toFixed(1)} GB available
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Active Contracts for Client */}
            {isClient && contracts.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-cabinet text-xl font-bold text-white">Active Storage</h2>
                  <Link to="/my-storage" className="text-vault-green text-sm hover:underline flex items-center">
                    View All <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid gap-4">
                  {contracts.slice(0, 3).map((contract) => (
                    <ContractCard key={contract.id} contract={contract} onClick={() => navigate(`/files/${contract.id}`)} />
                  ))}
                </div>
              </div>
            )}

            {/* Provider Listings */}
            {isProvider && listings.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-cabinet text-xl font-bold text-white">Your Listings</h2>
                  <Link to="/provider/listings" className="text-vault-green text-sm hover:underline flex items-center">
                    Manage All <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
                <div className="grid gap-4">
                  {listings.slice(0, 3).map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
              </div>
            )}

            {/* Empty States */}
            {!loading && isClient && contracts.length === 0 && (
              <div className="text-center py-16 solid-card rounded-xl">
                <HardDrive className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
                <h3 className="font-cabinet text-xl font-bold text-white mb-2">No Storage Yet</h3>
                <p className="text-zinc-400 mb-6">Browse the marketplace to find secure storage from providers worldwide.</p>
                <Button 
                  className="bg-vault-green text-black font-bold"
                  onClick={() => navigate('/marketplace')}
                >
                  Browse Marketplace
                </Button>
              </div>
            )}

            {!loading && isProvider && listings.length === 0 && (
              <div className="text-center py-16 solid-card rounded-xl">
                <HardDrive className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
                <h3 className="font-cabinet text-xl font-bold text-white mb-2">No Listings Yet</h3>
                <p className="text-zinc-400 mb-6">Create your first listing to start earning from your spare storage.</p>
                <Button 
                  className="bg-vault-indigo text-white font-bold"
                  onClick={() => navigate('/provider/create-listing')}
                >
                  Create Listing
                </Button>
              </div>
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
};

const StatCard = ({ icon, label, value, color, testId }) => {
  const colorClasses = {
    green: 'bg-vault-green/10 text-vault-green border-vault-green/30',
    indigo: 'bg-vault-indigo/10 text-vault-indigo border-vault-indigo/30',
    blue: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
    yellow: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30',
  };

  return (
    <div className="solid-card rounded-xl p-5" data-testid={testId}>
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 border ${colorClasses[color]}`}>
        {icon}
      </div>
      <p className="text-zinc-400 text-sm mb-1">{label}</p>
      <p className="font-cabinet text-2xl font-bold text-white tabular-nums">{value}</p>
    </div>
  );
};

const ContractCard = ({ contract, onClick }) => (
  <div 
    className="solid-card rounded-xl p-5 cursor-pointer hover:border-vault-green/50 transition-colors"
    onClick={onClick}
    data-testid={`contract-card-${contract.id}`}
  >
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-lg bg-vault-green/10 border border-vault-green/30 flex items-center justify-center">
          <HardDrive className="w-6 h-6 text-vault-green" />
        </div>
        <div>
          <p className="font-cabinet font-bold text-white">{contract.provider_name}</p>
          <p className="text-zinc-400 text-sm">{contract.allocated_gb} GB allocated</p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-mono text-vault-green">${contract.monthly_cost.toFixed(2)}/mo</p>
        <p className={`text-xs ${contract.status === 'active' ? 'text-vault-green' : 'text-yellow-500'}`}>
          {contract.status.charAt(0).toUpperCase() + contract.status.slice(1).replace('_', ' ')}
        </p>
      </div>
    </div>
  </div>
);

const ListingCard = ({ listing }) => (
  <div className="solid-card rounded-xl p-5" data-testid={`listing-card-${listing.id}`}>
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-lg bg-vault-indigo/10 border border-vault-indigo/30 flex items-center justify-center">
          <HardDrive className="w-6 h-6 text-vault-indigo" />
        </div>
        <div>
          <p className="font-cabinet font-bold text-white">{listing.total_gb} GB Total</p>
          <p className="text-zinc-400 text-sm">{listing.available_gb} GB available • {listing.region}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="font-mono text-vault-green">${listing.price_per_gb_monthly.toFixed(2)}/GB/mo</p>
        <p className={`text-xs ${listing.status === 'active' ? 'text-vault-green' : 'text-yellow-500'}`}>
          {listing.status.charAt(0).toUpperCase() + listing.status.slice(1)}
        </p>
      </div>
    </div>
  </div>
);

export default Dashboard;
