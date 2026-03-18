import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Eye, EyeOff, User, Mail, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back to VaultPeer!');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-vault-charcoal flex items-center justify-center p-6">
      <div className="absolute inset-0 grid-bg opacity-30" />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-vault-green rounded-lg flex items-center justify-center">
              <Lock className="w-5 h-5 text-black" />
            </div>
            <span className="font-cabinet font-bold text-2xl text-white">VaultPeer</span>
          </Link>
          <h1 className="font-cabinet text-2xl font-bold text-white mb-2">Welcome Back</h1>
          <p className="text-zinc-400 text-sm">Sign in to access your secure vault</p>
        </div>

        <form onSubmit={handleSubmit} className="solid-card rounded-xl p-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-zinc-300">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="pl-10 input-dark"
                required
                data-testid="login-email-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-zinc-300">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10 input-dark"
                required
                data-testid="login-password-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full bg-vault-green text-black font-bold hover:shadow-vault"
            disabled={loading}
            data-testid="login-submit-btn"
          >
            {loading ? 'Signing In...' : 'Sign In'}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>

          <p className="text-center text-zinc-400 text-sm">
            Don't have an account?{' '}
            <Link to="/register" className="text-vault-green hover:underline">
              Create one
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
};

export const Register = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register } = useAuth();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: searchParams.get('role') || 'client'
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await register(formData);
      toast.success('Account created! Welcome to VaultPeer');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-vault-charcoal flex items-center justify-center p-6">
      <div className="absolute inset-0 grid-bg opacity-30" />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md relative"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-vault-green rounded-lg flex items-center justify-center">
              <Lock className="w-5 h-5 text-black" />
            </div>
            <span className="font-cabinet font-bold text-2xl text-white">VaultPeer</span>
          </Link>
          <h1 className="font-cabinet text-2xl font-bold text-white mb-2">Create Your Vault</h1>
          <p className="text-zinc-400 text-sm">Join the decentralized storage revolution</p>
        </div>

        <form onSubmit={handleSubmit} className="solid-card rounded-xl p-6 space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-zinc-300">Full Name</Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <Input
                id="name"
                type="text"
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="pl-10 input-dark"
                required
                data-testid="register-name-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-zinc-300">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="pl-10 input-dark"
                required
                data-testid="register-email-input"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-zinc-300">Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Min. 6 characters"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="pl-10 pr-10 input-dark"
                required
                data-testid="register-password-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <Label className="text-zinc-300">I want to</Label>
            <RadioGroup 
              value={formData.role} 
              onValueChange={(value) => setFormData({ ...formData, role: value })}
              className="grid grid-cols-3 gap-3"
            >
              <div className={`flex items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${
                formData.role === 'client' ? 'border-vault-green bg-vault-green/10' : 'border-white/10 hover:border-white/20'
              }`}>
                <RadioGroupItem value="client" id="client" className="sr-only" />
                <Label htmlFor="client" className="cursor-pointer text-sm font-medium">
                  Buy Storage
                </Label>
              </div>
              <div className={`flex items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${
                formData.role === 'provider' ? 'border-vault-green bg-vault-green/10' : 'border-white/10 hover:border-white/20'
              }`}>
                <RadioGroupItem value="provider" id="provider" className="sr-only" />
                <Label htmlFor="provider" className="cursor-pointer text-sm font-medium">
                  Sell Storage
                </Label>
              </div>
              <div className={`flex items-center justify-center p-3 rounded-lg border cursor-pointer transition-all ${
                formData.role === 'both' ? 'border-vault-green bg-vault-green/10' : 'border-white/10 hover:border-white/20'
              }`}>
                <RadioGroupItem value="both" id="both" className="sr-only" />
                <Label htmlFor="both" className="cursor-pointer text-sm font-medium">
                  Both
                </Label>
              </div>
            </RadioGroup>
          </div>

          <Button 
            type="submit" 
            className="w-full bg-vault-green text-black font-bold hover:shadow-vault"
            disabled={loading}
            data-testid="register-submit-btn"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>

          <p className="text-center text-zinc-400 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-vault-green hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
};
