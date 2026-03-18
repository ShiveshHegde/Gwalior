import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { 
  Lock, HardDrive, Search, Filter, MapPin, Zap, Star,
  ChevronDown, ArrowUpDown, Globe
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Slider } from '../components/ui/slider';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { listingsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const Marketplace = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    region: '',
    minGb: 0,
    maxPrice: 10,
    minUptime: 0,
    sortBy: 'price_per_gb_monthly'
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    loadListings();
  }, [filters.sortBy]);

  const loadListings = async () => {
    try {
      const params = {};
      if (filters.region) params.region = filters.region;
      if (filters.minGb > 0) params.min_gb = filters.minGb;
      if (filters.maxPrice < 10) params.max_price = filters.maxPrice;
      if (filters.minUptime > 0) params.min_uptime = filters.minUptime;
      params.sort_by = filters.sortBy;

      const data = await listingsAPI.getAll(params);
      setListings(data);
    } catch (error) {
      toast.error('Failed to load listings');
    } finally {
      setLoading(false);
    }
  };

  const handleBuyStorage = (listing) => {
    if (!isAuthenticated) {
      toast.info('Please log in to purchase storage');
      navigate('/login');
      return;
    }
    navigate(`/purchase/${listing.id}`);
  };

  const regions = ['Global', 'North America', 'Europe', 'Asia', 'Oceania', 'South America'];

  return (
    <div className="min-h-screen bg-vault-charcoal">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-vault-charcoal/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
            <div className="w-8 h-8 bg-vault-green rounded-lg flex items-center justify-center">
              <Lock className="w-4 h-4 text-black" />
            </div>
            <span className="font-cabinet font-bold text-xl text-white">VaultPeer</span>
          </Link>
          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <Button 
                variant="ghost" 
                onClick={() => navigate('/dashboard')}
                data-testid="dashboard-btn"
              >
                Dashboard
              </Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => navigate('/login')}>Log In</Button>
                <Button 
                  className="bg-vault-green text-black font-bold"
                  onClick={() => navigate('/register')}
                >
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="pt-24 pb-12 px-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="font-cabinet text-3xl sm:text-4xl font-bold text-white mb-3">
              Storage Marketplace
            </h1>
            <p className="text-zinc-400">
              Find secure, encrypted storage from providers worldwide. All data is encrypted before it leaves your device.
            </p>
          </motion.div>

          {/* Filters Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="solid-card rounded-xl p-4 mb-6"
          >
            <div className="flex flex-wrap items-center gap-4">
              {/* Search */}
              <div className="flex-1 min-w-[200px]">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <Input
                    placeholder="Search providers..."
                    className="pl-10 input-dark"
                    data-testid="search-input"
                  />
                </div>
              </div>

              {/* Region Filter */}
              <Select
                value={filters.region}
                onValueChange={(value) => setFilters({ ...filters, region: value })}
              >
                <SelectTrigger className="w-[180px] input-dark" data-testid="region-filter">
                  <Globe className="w-4 h-4 mr-2 text-zinc-500" />
                  <SelectValue placeholder="All Regions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Regions</SelectItem>
                  {regions.map((region) => (
                    <SelectItem key={region} value={region}>{region}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Sort */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="border-white/10" data-testid="sort-btn">
                    <ArrowUpDown className="w-4 h-4 mr-2" />
                    Sort
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => setFilters({ ...filters, sortBy: 'price_per_gb_monthly' })}>
                    Price: Low to High
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilters({ ...filters, sortBy: 'available_gb' })}>
                    Most Storage
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilters({ ...filters, sortBy: 'uptime_score' })}>
                    Highest Uptime
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilters({ ...filters, sortBy: 'created_at' })}>
                    Newest First
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Advanced Filters Toggle */}
              <Button 
                variant="outline" 
                className="border-white/10"
                onClick={() => setShowFilters(!showFilters)}
                data-testid="advanced-filters-btn"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filters
              </Button>

              {/* Apply Button */}
              <Button 
                className="bg-vault-green text-black font-bold"
                onClick={loadListings}
                data-testid="apply-filters-btn"
              >
                Apply
              </Button>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 pt-4 border-t border-white/5 grid grid-cols-1 md:grid-cols-3 gap-6"
              >
                <div>
                  <label className="text-zinc-400 text-sm mb-2 block">Minimum Storage: {filters.minGb} GB</label>
                  <Slider
                    value={[filters.minGb]}
                    onValueChange={([value]) => setFilters({ ...filters, minGb: value })}
                    max={500}
                    step={10}
                    className="mt-2"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 text-sm mb-2 block">Max Price: ${filters.maxPrice.toFixed(2)}/GB/mo</label>
                  <Slider
                    value={[filters.maxPrice]}
                    onValueChange={([value]) => setFilters({ ...filters, maxPrice: value })}
                    max={10}
                    step={0.1}
                    className="mt-2"
                  />
                </div>
                <div>
                  <label className="text-zinc-400 text-sm mb-2 block">Min Uptime: {filters.minUptime}%</label>
                  <Slider
                    value={[filters.minUptime]}
                    onValueChange={([value]) => setFilters({ ...filters, minUptime: value })}
                    max={100}
                    step={1}
                    className="mt-2"
                  />
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Listings Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="solid-card rounded-xl p-6 animate-pulse">
                  <div className="h-12 bg-vault-subtle rounded-lg mb-4" />
                  <div className="h-4 bg-vault-subtle rounded w-2/3 mb-2" />
                  <div className="h-4 bg-vault-subtle rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : listings.length === 0 ? (
            <div className="text-center py-16 solid-card rounded-xl">
              <HardDrive className="w-12 h-12 mx-auto text-zinc-600 mb-4" />
              <h3 className="font-cabinet text-xl font-bold text-white mb-2">No Listings Found</h3>
              <p className="text-zinc-400">Try adjusting your filters or check back later.</p>
            </div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {listings.map((listing, index) => (
                <motion.div
                  key={listing.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <ListingCard listing={listing} onBuy={() => handleBuyStorage(listing)} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
};

const ListingCard = ({ listing, onBuy }) => {
  return (
    <div className="solid-card rounded-xl overflow-hidden hover:border-vault-green/50 transition-all group" data-testid={`listing-${listing.id}`}>
      {/* Header */}
      <div className="p-6 border-b border-white/5">
        <div className="flex items-start justify-between mb-4">
          <div className="w-12 h-12 rounded-xl bg-vault-green/10 border border-vault-green/30 flex items-center justify-center group-hover:bg-vault-green group-hover:border-vault-green transition-all">
            <HardDrive className="w-6 h-6 text-vault-green group-hover:text-black transition-colors" />
          </div>
          <div className="text-right">
            <p className="font-cabinet text-2xl font-bold text-white">
              ${listing.price_per_gb_monthly.toFixed(2)}
            </p>
            <p className="text-zinc-500 text-xs font-mono">per GB / month</p>
          </div>
        </div>

        <h3 className="font-cabinet font-bold text-lg text-white mb-1">
          {listing.provider_name}
        </h3>
        <p className="text-zinc-400 text-sm flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          {listing.region}
        </p>
      </div>

      {/* Stats */}
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-zinc-400 text-sm">Available</span>
          <span className="font-mono text-white">{listing.available_gb.toFixed(1)} GB</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-zinc-400 text-sm">Uptime</span>
          <span className="font-mono text-vault-green flex items-center gap-1">
            <Zap className="w-3 h-3" />
            {listing.uptime_score}%
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-zinc-400 text-sm">Bandwidth</span>
          <span className="font-mono text-zinc-300">{listing.bandwidth_cap_mbps} Mbps</span>
        </div>

        {/* Features */}
        <div className="flex flex-wrap gap-2 pt-2">
          <span className="px-2 py-1 rounded bg-vault-subtle text-xs text-zinc-400">AES-256</span>
          <span className="px-2 py-1 rounded bg-vault-subtle text-xs text-zinc-400">P2P</span>
          <span className="px-2 py-1 rounded bg-vault-subtle text-xs text-zinc-400">Zero-Knowledge</span>
        </div>

        <Button 
          className="w-full bg-vault-green text-black font-bold hover:shadow-vault mt-4"
          onClick={onBuy}
          data-testid={`buy-btn-${listing.id}`}
        >
          Buy Storage
        </Button>
      </div>
    </div>
  );
};

export default Marketplace;
