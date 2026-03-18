import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, HardDrive, Shield, Zap, Check, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Slider } from '../components/ui/slider';
import { listingsAPI, contractsAPI, paymentsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { 
  generateEncryptionKey, 
  saveEncryptionKey, 
  hasEncryptionKey,
  loadEncryptionKey 
} from '../utils/encryption';

const Purchase = () => {
  const { listingId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [selectedGb, setSelectedGb] = useState(10);
  const [step, setStep] = useState(1);
  const [keyGenerated, setKeyGenerated] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      toast.info('Please log in to purchase storage');
      navigate('/login');
      return;
    }
    loadListing();
  }, [listingId, isAuthenticated, navigate]);

  const loadListing = async () => {
    try {
      const data = await listingsAPI.getOne(listingId);
      setListing(data);
      setSelectedGb(Math.min(10, Math.floor(data.available_gb)));
    } catch (error) {
      toast.error('Listing not found');
      navigate('/marketplace');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateKey = async () => {
    try {
      if (hasEncryptionKey()) {
        // Load existing key
        await loadEncryptionKey();
        toast.info('Using your existing encryption key');
      } else {
        // Generate new key
        const key = await generateEncryptionKey();
        await saveEncryptionKey(key);
        toast.success('Encryption key generated and stored securely');
      }
      setKeyGenerated(true);
      setStep(2);
    } catch (error) {
      toast.error('Failed to generate encryption key');
    }
  };

  const handlePurchase = async () => {
    setPurchasing(true);
    try {
      // Create contract
      const contract = await contractsAPI.create({
        listing_id: listingId,
        allocated_gb: selectedGb
      });

      // Create checkout session
      const { checkout_url } = await paymentsAPI.createCheckout({
        contract_id: contract.id,
        origin_url: window.location.origin
      });

      // Redirect to Stripe
      window.location.href = checkout_url;
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to initiate purchase');
      setPurchasing(false);
    }
  };

  const monthlyTotal = selectedGb * (listing?.price_per_gb_monthly || 0);
  const platformFee = monthlyTotal * 0.15;

  if (loading) {
    return (
      <div className="min-h-screen bg-vault-charcoal flex items-center justify-center">
        <div className="w-12 h-12 border-2 border-vault-green border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-vault-charcoal">
      <div className="max-w-4xl mx-auto p-6 pt-12">
        <Button
          variant="ghost"
          className="mb-6"
          onClick={() => navigate('/marketplace')}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Marketplace
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid md:grid-cols-2 gap-8"
        >
          {/* Left: Provider Info */}
          <div className="solid-card rounded-xl p-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-16 h-16 rounded-xl bg-vault-green/10 border border-vault-green/30 flex items-center justify-center">
                <HardDrive className="w-8 h-8 text-vault-green" />
              </div>
              <div>
                <h2 className="font-cabinet text-xl font-bold text-white">{listing.provider_name}</h2>
                <p className="text-zinc-400">{listing.region}</p>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between">
                <span className="text-zinc-400">Available Storage</span>
                <span className="font-mono text-white">{listing.available_gb.toFixed(1)} GB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Uptime Score</span>
                <span className="font-mono text-vault-green">{listing.uptime_score}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Price per GB</span>
                <span className="font-mono text-white">${listing.price_per_gb_monthly.toFixed(2)}/mo</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Bandwidth</span>
                <span className="font-mono text-white">{listing.bandwidth_cap_mbps} Mbps</span>
              </div>
            </div>

            <div className="border-t border-white/5 pt-4">
              <h3 className="font-cabinet font-bold text-white mb-3">Security Features</h3>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-zinc-300 text-sm">
                  <Check className="w-4 h-4 text-vault-green" />
                  AES-256-GCM Encryption
                </div>
                <div className="flex items-center gap-2 text-zinc-300 text-sm">
                  <Check className="w-4 h-4 text-vault-green" />
                  Zero-Knowledge Protocol
                </div>
                <div className="flex items-center gap-2 text-zinc-300 text-sm">
                  <Check className="w-4 h-4 text-vault-green" />
                  Kernel-Level Lock
                </div>
                <div className="flex items-center gap-2 text-zinc-300 text-sm">
                  <Check className="w-4 h-4 text-vault-green" />
                  Client-Side Key Generation
                </div>
              </div>
            </div>
          </div>

          {/* Right: Purchase Flow */}
          <div className="space-y-6">
            {/* Step 1: Key Generation */}
            <div className={`solid-card rounded-xl p-6 ${step === 1 ? 'border-vault-green' : ''}`}>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  step > 1 ? 'bg-vault-green text-black' : step === 1 ? 'bg-vault-green/20 text-vault-green' : 'bg-vault-subtle text-zinc-500'
                }`}>
                  {step > 1 ? <Check className="w-4 h-4" /> : '1'}
                </div>
                <h3 className="font-cabinet font-bold text-white">Generate Encryption Key</h3>
              </div>
              
              {step === 1 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <p className="text-zinc-400 text-sm mb-4">
                    Your encryption key is generated locally on your device. It never leaves your machine. 
                    Without this key, your files cannot be decrypted.
                  </p>
                  <div className="p-4 rounded-lg bg-vault-subtle border border-white/5 mb-4">
                    <div className="flex items-center gap-2 text-vault-green text-sm">
                      <Shield className="w-4 h-4" />
                      {hasEncryptionKey() ? 'Existing key found on this device' : 'A new 256-bit key will be generated'}
                    </div>
                  </div>
                  <Button 
                    className="w-full bg-vault-green text-black font-bold"
                    onClick={handleGenerateKey}
                    data-testid="generate-key-btn"
                  >
                    <Lock className="w-4 h-4 mr-2" />
                    {hasEncryptionKey() ? 'Continue with Existing Key' : 'Generate Encryption Key'}
                  </Button>
                </motion.div>
              )}
            </div>

            {/* Step 2: Select Storage */}
            <div className={`solid-card rounded-xl p-6 ${step === 2 ? 'border-vault-green' : ''}`}>
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  step > 2 ? 'bg-vault-green text-black' : step === 2 ? 'bg-vault-green/20 text-vault-green' : 'bg-vault-subtle text-zinc-500'
                }`}>
                  {step > 2 ? <Check className="w-4 h-4" /> : '2'}
                </div>
                <h3 className="font-cabinet font-bold text-white">Select Storage Amount</h3>
              </div>

              {step >= 2 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div className="mb-6">
                    <div className="flex justify-between mb-2">
                      <span className="text-zinc-400">Storage Amount</span>
                      <span className="font-mono text-vault-green text-lg">{selectedGb} GB</span>
                    </div>
                    <Slider
                      value={[selectedGb]}
                      onValueChange={([value]) => setSelectedGb(value)}
                      min={1}
                      max={Math.floor(listing.available_gb)}
                      step={1}
                      className="my-4"
                      data-testid="storage-slider"
                    />
                    <div className="flex justify-between text-xs text-zinc-500">
                      <span>1 GB</span>
                      <span>{Math.floor(listing.available_gb)} GB</span>
                    </div>
                  </div>

                  {/* Price Summary */}
                  <div className="p-4 rounded-lg bg-vault-subtle border border-white/5 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-zinc-400">{selectedGb} GB × ${listing.price_per_gb_monthly.toFixed(2)}</span>
                      <span className="text-white">${monthlyTotal.toFixed(2)}</span>
                    </div>
                    <div className="border-t border-white/5 pt-2 flex justify-between">
                      <span className="font-bold text-white">Monthly Total</span>
                      <span className="font-cabinet text-xl font-bold text-vault-green">
                        ${monthlyTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <Button 
                    className="w-full bg-vault-green text-black font-bold mt-4"
                    onClick={handlePurchase}
                    disabled={purchasing}
                    data-testid="checkout-btn"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    {purchasing ? 'Processing...' : 'Proceed to Checkout'}
                  </Button>

                  <p className="text-xs text-zinc-500 text-center mt-3">
                    Secure payment via Stripe. Cancel anytime.
                  </p>
                </motion.div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Purchase;
