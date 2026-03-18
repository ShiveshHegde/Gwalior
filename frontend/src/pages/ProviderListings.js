import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Lock, HardDrive, DollarSign, Plus, LogOut, Settings, BarChart3,
  Pause, Play, Trash2, Users
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../components/ui/alert-dialog';
import { useAuth } from '../context/AuthContext';
import { listingsAPI, providerAPI } from '../utils/api';
import { toast } from 'sonner';

const ProviderListings = () => {
  const navigate = useNavigate();
  const { user, logout, isProvider } = useAuth();
  const [listings, setListings] = useState([]);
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
      const [listingsData, statsData] = await Promise.all([
        listingsAPI.getMyListings(),
        providerAPI.getStats()
      ]);
      setListings(listingsData);
      setStats(statsData);
    } catch (error) {
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (listing) => {
    const newStatus = listing.status === 'active' ? 'paused' : 'active';
    try {
      await listingsAPI.updateStatus(listing.id, newStatus);
      toast.success(`Listing ${newStatus === 'active' ? 'activated' : 'paused'}`);
      loadData();
    } catch (error) {
      toast.error('Failed to update listing');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    toast.success('Logged out successfully');
  };

  const activeListings = listings.filter(l => l.status === 'active');
  const pausedListings = listings.filter(l => l.status === 'paused');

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
            className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/5 text-white"
          >
            <HardDrive className="w-5 h-5" />
            <span className="font-medium">My Listings</span>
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
                <h1 className="font-cabinet text-3xl font-bold text-white mb-2">My Listings</h1>
                <p className="text-zinc-400">Manage your storage listings</p>
              </div>
              <Button 
                className="bg-vault-indigo text-white font-bold hover:bg-vault-indigo-hover"
                onClick={() => navigate('/provider/create-listing')}
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Listing
              </Button>
            </div>

            {/* Quick Stats */}
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                <div className="solid-card rounded-xl p-5">
                  <p className="text-zinc-400 text-sm mb-1">Total Listings</p>
                  <p className="font-cabinet text-2xl font-bold text-white">{stats.listings_count}</p>
                </div>
                <div className="solid-card rounded-xl p-5">
                  <p className="text-zinc-400 text-sm mb-1">Storage Listed</p>
                  <p className="font-cabinet text-2xl font-bold text-white">{stats.total_storage_listed.toFixed(0)} GB</p>
                </div>
                <div className="solid-card rounded-xl p-5">
                  <p className="text-zinc-400 text-sm mb-1">Storage Sold</p>
                  <p className="font-cabinet text-2xl font-bold text-vault-green">{stats.total_storage_sold.toFixed(0)} GB</p>
                </div>
                <div className="solid-card rounded-xl p-5">
                  <p className="text-zinc-400 text-sm mb-1">Active Clients</p>
                  <p className="font-cabinet text-2xl font-bold text-white">{stats.active_clients}</p>
                </div>
              </div>
            )}

            {/* Active Listings */}
            {activeListings.length > 0 && (
              <div className="mb-8">
                <h2 className="font-cabinet text-xl font-bold text-vault-green mb-4">
                  Active Listings ({activeListings.length})
                </h2>
                <div className="space-y-4">
                  {activeListings.map((listing) => (
                    <ListingCard 
                      key={listing.id} 
                      listing={listing} 
                      onToggle={() => handleToggleStatus(listing)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Paused Listings */}
            {pausedListings.length > 0 && (
              <div className="mb-8">
                <h2 className="font-cabinet text-xl font-bold text-yellow-500 mb-4">
                  Paused Listings ({pausedListings.length})
                </h2>
                <div className="space-y-4">
                  {pausedListings.map((listing) => (
                    <ListingCard 
                      key={listing.id} 
                      listing={listing} 
                      onToggle={() => handleToggleStatus(listing)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Empty State */}
            {!loading && listings.length === 0 && (
              <div className="text-center py-16 solid-card rounded-xl">
                <HardDrive className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
                <h3 className="font-cabinet text-xl font-bold text-white mb-2">No Listings Yet</h3>
                <p className="text-zinc-400 mb-6">Create your first listing to start earning.</p>
                <Button 
                  className="bg-vault-indigo text-white font-bold"
                  onClick={() => navigate('/provider/create-listing')}
                >
                  <Plus className="w-4 h-4 mr-2" />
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

const ListingCard = ({ listing, onToggle }) => {
  const soldGb = listing.total_gb - listing.available_gb;
  const utilizationPercent = (soldGb / listing.total_gb) * 100;

  return (
    <div className="solid-card rounded-xl p-6" data-testid={`listing-${listing.id}`}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${
            listing.status === 'active' 
              ? 'bg-vault-green/10 border border-vault-green/30' 
              : 'bg-yellow-500/10 border border-yellow-500/30'
          }`}>
            <HardDrive className={`w-7 h-7 ${
              listing.status === 'active' ? 'text-vault-green' : 'text-yellow-500'
            }`} />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <p className="font-cabinet font-bold text-lg text-white">
                {listing.total_gb} GB Storage
              </p>
              <Badge className={listing.status === 'active' ? 'bg-vault-green/20 text-vault-green' : 'bg-yellow-500/20 text-yellow-500'}>
                {listing.status}
              </Badge>
            </div>
            <p className="text-zinc-400 text-sm">{listing.region}</p>
          </div>
        </div>

        <div className="text-right">
          <p className="font-mono text-vault-green text-lg">${listing.price_per_gb_monthly.toFixed(2)}/GB/mo</p>
          <p className="text-xs text-zinc-500">Uptime: {listing.uptime_score}%</p>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-white/5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-zinc-400">Storage Utilization</span>
          <span className="text-sm font-mono text-white">{soldGb.toFixed(0)} / {listing.total_gb} GB sold</span>
        </div>
        <div className="w-full h-2 bg-vault-subtle rounded-full overflow-hidden">
          <div 
            className="h-full bg-vault-green rounded-full transition-all"
            style={{ width: `${utilizationPercent}%` }}
          />
        </div>
      </div>

      <div className="flex items-center gap-3 mt-4">
        <Button 
          variant="outline" 
          size="sm"
          className="flex-1 border-white/10"
          onClick={onToggle}
        >
          {listing.status === 'active' ? (
            <>
              <Pause className="w-4 h-4 mr-2" />
              Pause
            </>
          ) : (
            <>
              <Play className="w-4 h-4 mr-2" />
              Activate
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default ProviderListings;
