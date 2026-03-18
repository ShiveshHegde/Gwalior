import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, HardDrive, DollarSign, Zap, Check, Info } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Slider } from '../components/ui/slider';
import { Textarea } from '../components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { listingsAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

const CreateListing = () => {
  const navigate = useNavigate();
  const { isProvider } = useAuth();
  const [step, setStep] = useState(1);
  const [creating, setCreating] = useState(false);
  
  const [formData, setFormData] = useState({
    total_gb: 100,
    price_per_gb_monthly: 0.05,
    region: 'Global',
    bandwidth_cap_mbps: 100,
    description: ''
  });

  const handleSubmit = async () => {
    setCreating(true);
    try {
      await listingsAPI.create(formData);
      toast.success('Listing created successfully!');
      navigate('/provider/listings');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create listing');
    } finally {
      setCreating(false);
    }
  };

  const monthlyEarnings = formData.total_gb * formData.price_per_gb_monthly * 0.85;
  const regions = ['Global', 'North America', 'Europe', 'Asia', 'Oceania', 'South America'];

  if (!isProvider) {
    return (
      <div className="min-h-screen bg-vault-charcoal flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-400 mb-4">You must be a provider to create listings</p>
          <Button onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-vault-charcoal">
      <div className="max-w-2xl mx-auto p-6 pt-12">
        <Button
          variant="ghost"
          className="mb-6"
          onClick={() => navigate('/dashboard')}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="font-cabinet text-3xl font-bold text-white mb-2">
            Create Storage Listing
          </h1>
          <p className="text-zinc-400 mb-8">
            List your spare storage space and start earning passive income.
          </p>

          {/* Progress Steps */}
          <div className="flex items-center gap-4 mb-8">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  step > s ? 'bg-vault-green text-black' :
                  step === s ? 'bg-vault-green/20 text-vault-green border border-vault-green' :
                  'bg-vault-subtle text-zinc-500'
                }`}>
                  {step > s ? <Check className="w-4 h-4" /> : s}
                </div>
                {s < 3 && <div className={`w-12 h-0.5 ${step > s ? 'bg-vault-green' : 'bg-vault-subtle'}`} />}
              </div>
            ))}
          </div>

          <div className="solid-card rounded-xl p-6">
            {/* Step 1: Storage Amount */}
            {step === 1 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <h2 className="font-cabinet text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <HardDrive className="w-5 h-5 text-vault-green" />
                  Storage Amount
                </h2>
                <p className="text-zinc-400 text-sm mb-6">
                  Select how much storage you want to allocate for clients.
                </p>

                <div className="mb-6">
                  <div className="flex justify-between mb-2">
                    <Label className="text-zinc-300">Storage to List</Label>
                    <span className="font-mono text-vault-green text-xl">{formData.total_gb} GB</span>
                  </div>
                  <Slider
                    value={[formData.total_gb]}
                    onValueChange={([value]) => setFormData({ ...formData, total_gb: value })}
                    min={10}
                    max={1000}
                    step={10}
                    className="my-4"
                    data-testid="storage-slider"
                  />
                  <div className="flex justify-between text-xs text-zinc-500">
                    <span>10 GB</span>
                    <span>1000 GB</span>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-vault-subtle border border-white/5">
                  <div className="flex items-center gap-2 text-sm text-zinc-400">
                    <Info className="w-4 h-4" />
                    This storage will be reserved and locked once the listing goes live.
                  </div>
                </div>

                <Button 
                  className="w-full bg-vault-green text-black font-bold mt-6"
                  onClick={() => setStep(2)}
                  data-testid="next-step-btn"
                >
                  Continue
                </Button>
              </motion.div>
            )}

            {/* Step 2: Pricing */}
            {step === 2 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <h2 className="font-cabinet text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-vault-green" />
                  Set Your Price
                </h2>
                <p className="text-zinc-400 text-sm mb-6">
                  Set your monthly price per GB. Market average is $0.05/GB/month.
                </p>

                <div className="mb-6">
                  <div className="flex justify-between mb-2">
                    <Label className="text-zinc-300">Price per GB / Month</Label>
                    <span className="font-mono text-vault-green text-xl">
                      ${formData.price_per_gb_monthly.toFixed(2)}
                    </span>
                  </div>
                  <Slider
                    value={[formData.price_per_gb_monthly]}
                    onValueChange={([value]) => setFormData({ ...formData, price_per_gb_monthly: value })}
                    min={0.01}
                    max={0.50}
                    step={0.01}
                    className="my-4"
                    data-testid="price-slider"
                  />
                  <div className="flex justify-between text-xs text-zinc-500">
                    <span>$0.01</span>
                    <span>$0.50</span>
                  </div>
                </div>

                <div className="mb-6">
                  <Label className="text-zinc-300 mb-2 block">Region</Label>
                  <Select
                    value={formData.region}
                    onValueChange={(value) => setFormData({ ...formData, region: value })}
                  >
                    <SelectTrigger className="input-dark" data-testid="region-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {regions.map((region) => (
                        <SelectItem key={region} value={region}>{region}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="p-4 rounded-lg bg-vault-green/10 border border-vault-green/30 mb-6">
                  <p className="text-sm text-zinc-400 mb-1">Estimated Monthly Earnings</p>
                  <p className="font-cabinet text-2xl font-bold text-vault-green">
                    ${monthlyEarnings.toFixed(2)}
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    If all {formData.total_gb} GB is sold (85% goes to you, 15% platform fee)
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button 
                    variant="outline"
                    className="flex-1 border-white/10"
                    onClick={() => setStep(1)}
                  >
                    Back
                  </Button>
                  <Button 
                    className="flex-1 bg-vault-green text-black font-bold"
                    onClick={() => setStep(3)}
                  >
                    Continue
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Step 3: Details & Confirm */}
            {step === 3 && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
              >
                <h2 className="font-cabinet text-xl font-bold text-white mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-vault-green" />
                  Final Details
                </h2>
                <p className="text-zinc-400 text-sm mb-6">
                  Add additional details and review your listing.
                </p>

                <div className="space-y-4 mb-6">
                  <div>
                    <Label className="text-zinc-300 mb-2 block">Bandwidth Cap (Mbps)</Label>
                    <Input
                      type="number"
                      value={formData.bandwidth_cap_mbps}
                      onChange={(e) => setFormData({ ...formData, bandwidth_cap_mbps: parseInt(e.target.value) || 100 })}
                      className="input-dark"
                      min={1}
                      max={10000}
                      data-testid="bandwidth-input"
                    />
                    <p className="text-xs text-zinc-500 mt-1">
                      Maximum upload/download speed for clients
                    </p>
                  </div>

                  <div>
                    <Label className="text-zinc-300 mb-2 block">Description (Optional)</Label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="input-dark min-h-[100px]"
                      placeholder="Describe your storage setup, reliability, etc."
                      data-testid="description-input"
                    />
                  </div>
                </div>

                {/* Summary */}
                <div className="p-4 rounded-lg bg-vault-subtle border border-white/5 mb-6">
                  <h3 className="font-cabinet font-bold text-white mb-3">Listing Summary</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Storage</span>
                      <span className="text-white font-mono">{formData.total_gb} GB</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Price</span>
                      <span className="text-white font-mono">${formData.price_per_gb_monthly.toFixed(2)}/GB/mo</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Region</span>
                      <span className="text-white">{formData.region}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Bandwidth</span>
                      <span className="text-white font-mono">{formData.bandwidth_cap_mbps} Mbps</span>
                    </div>
                    <div className="border-t border-white/5 pt-2 mt-2">
                      <div className="flex justify-between">
                        <span className="text-vault-green font-medium">Potential Monthly Earnings</span>
                        <span className="text-vault-green font-mono font-bold">${monthlyEarnings.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button 
                    variant="outline"
                    className="flex-1 border-white/10"
                    onClick={() => setStep(2)}
                  >
                    Back
                  </Button>
                  <Button 
                    className="flex-1 bg-vault-green text-black font-bold"
                    onClick={handleSubmit}
                    disabled={creating}
                    data-testid="create-listing-btn"
                  >
                    {creating ? 'Creating...' : 'Create Listing'}
                  </Button>
                </div>
              </motion.div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default CreateListing;
