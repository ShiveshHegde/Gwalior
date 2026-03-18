import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Shield, Lock, HardDrive, Zap, Globe, DollarSign, ChevronRight, Check } from 'lucide-react';
import { Button } from '../components/ui/button';

const Landing = () => {
  const navigate = useNavigate();
  const [hoveredFeature, setHoveredFeature] = useState(null);

  const features = [
    {
      icon: <Lock className="w-6 h-6" />,
      title: 'Zero-Knowledge Encryption',
      description: 'AES-256 encryption happens on your device. Providers never see your data.'
    },
    {
      icon: <HardDrive className="w-6 h-6" />,
      title: 'Peer-to-Peer Storage',
      description: 'Buy storage directly from people with spare drive space. No middleman.'
    },
    {
      icon: <DollarSign className="w-6 h-6" />,
      title: 'Earn from Idle Storage',
      description: 'List your unused drive space and earn passive income every month.'
    },
    {
      icon: <Shield className="w-6 h-6" />,
      title: 'Kernel-Level Security',
      description: 'Provider-side vault files are locked at the OS level. Even they cannot access them.'
    },
    {
      icon: <Zap className="w-6 h-6" />,
      title: 'Lightning Fast',
      description: 'Direct P2P connections mean no server bottlenecks. Your data flows directly.'
    },
    {
      icon: <Globe className="w-6 h-6" />,
      title: 'Global Marketplace',
      description: 'Find providers worldwide. Choose by price, uptime, and location.'
    }
  ];

  const pricingTiers = [
    {
      name: 'Free',
      price: '$0',
      description: 'Get started with basic storage',
      features: ['Up to 50GB storage', '5 share links', 'Basic support', 'Single provider'],
      cta: 'Start Free',
      highlighted: false
    },
    {
      name: 'Pro',
      price: '$9.99',
      period: '/month',
      description: 'For professionals who need more',
      features: ['Unlimited storage', 'Unlimited share links', 'Multi-provider redundancy', 'Priority support', 'Version history'],
      cta: 'Go Pro',
      highlighted: true
    },
    {
      name: 'Enterprise',
      price: 'Custom',
      description: 'For organizations with custom needs',
      features: ['Custom SLA', 'Dedicated account manager', 'Data residency options', 'API access', 'Audit logs'],
      cta: 'Contact Sales',
      highlighted: false
    }
  ];

  return (
    <div className="min-h-screen bg-vault-charcoal text-white">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-vault-charcoal/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
            <div className="w-8 h-8 bg-vault-green rounded-lg flex items-center justify-center">
              <Lock className="w-4 h-4 text-black" />
            </div>
            <span className="font-cabinet font-bold text-xl">VaultPeer</span>
          </Link>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-zinc-400 hover:text-white transition-colors text-sm">Features</a>
            <a href="#pricing" className="text-zinc-400 hover:text-white transition-colors text-sm">Pricing</a>
            <Link to="/marketplace" className="text-zinc-400 hover:text-white transition-colors text-sm">Marketplace</Link>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" onClick={() => navigate('/login')} data-testid="login-btn">
              Log In
            </Button>
            <Button 
              className="bg-vault-green text-black font-bold hover:shadow-vault transition-all"
              onClick={() => navigate('/register')}
              data-testid="get-started-btn"
            >
              Get Started
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-24 px-6 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-50" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-vault-green/5 rounded-full blur-3xl" />
        
        <div className="max-w-7xl mx-auto relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-4xl mx-auto"
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-vault-green/30 bg-vault-green/10 mb-8">
              <div className="w-2 h-2 bg-vault-green rounded-full animate-pulse" />
              <span className="text-vault-green text-sm font-mono">Decentralized Storage Network</span>
            </div>
            
            <h1 className="font-cabinet text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Your spare drive.
              <br />
              <span className="text-vault-green">Someone else's safe.</span>
            </h1>
            
            <p className="text-base md:text-lg text-zinc-400 max-w-2xl mx-auto mb-10 font-mono">
              VaultPeer is a peer-to-peer marketplace where people with extra hard drive space 
              sell it to others who need secure, private, encrypted cloud storage.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button 
                size="lg"
                className="bg-vault-green text-black font-bold text-lg px-8 hover:shadow-vault-lg transition-all"
                onClick={() => navigate('/register')}
                data-testid="hero-get-started-btn"
              >
                Start Storing Securely
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
              <Button 
                size="lg"
                variant="outline"
                className="border-white/20 text-white hover:bg-white/5"
                onClick={() => navigate('/register?role=provider')}
                data-testid="hero-become-provider-btn"
              >
                Become a Provider
              </Button>
            </div>
            
            <div className="mt-12 flex items-center justify-center gap-8 text-sm text-zinc-500">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-vault-green" />
                <span>AES-256 Encryption</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-vault-green" />
                <span>Zero Knowledge</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-vault-green" />
                <span>P2P Network</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-cabinet text-3xl sm:text-4xl font-bold mb-4">
              Built for Privacy, Designed for Everyone
            </h2>
            <p className="text-zinc-400 max-w-2xl mx-auto">
              VaultPeer combines military-grade encryption with a simple marketplace experience.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className={`solid-card rounded-xl p-6 cursor-pointer transition-all duration-300 ${
                  hoveredFeature === index ? 'border-vault-green/50' : ''
                }`}
                onMouseEnter={() => setHoveredFeature(index)}
                onMouseLeave={() => setHoveredFeature(null)}
                data-testid={`feature-card-${index}`}
              >
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 transition-colors ${
                  hoveredFeature === index ? 'bg-vault-green text-black' : 'bg-vault-subtle text-vault-green'
                }`}>
                  {feature.icon}
                </div>
                <h3 className="font-cabinet font-bold text-lg mb-2">{feature.title}</h3>
                <p className="text-zinc-400 text-sm">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 px-6 bg-vault-paper border-t border-b border-white/5">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-cabinet text-3xl sm:text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-zinc-400">Simple for both providers and clients</p>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-12">
            {/* Provider Flow */}
            <div className="space-y-6">
              <h3 className="font-cabinet text-xl font-bold text-vault-green mb-6">For Providers</h3>
              {[
                { step: '01', title: 'List Your Storage', desc: 'Select how much space to sell and set your price' },
                { step: '02', title: 'Vault is Created', desc: 'An encrypted container is created and locked on your drive' },
                { step: '03', title: 'Earn Monthly', desc: 'Get paid automatically when clients purchase your storage' }
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-4"
                >
                  <div className="w-12 h-12 rounded-lg bg-vault-green/10 border border-vault-green/30 flex items-center justify-center font-mono text-vault-green shrink-0">
                    {item.step}
                  </div>
                  <div>
                    <h4 className="font-cabinet font-bold mb-1">{item.title}</h4>
                    <p className="text-zinc-400 text-sm">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Client Flow */}
            <div className="space-y-6">
              <h3 className="font-cabinet text-xl font-bold text-vault-indigo mb-6">For Clients</h3>
              {[
                { step: '01', title: 'Browse Marketplace', desc: 'Find providers by price, location, and uptime score' },
                { step: '02', title: 'Purchase Storage', desc: 'Pay with card via Stripe. Keys are generated instantly' },
                { step: '03', title: 'Upload Encrypted', desc: 'Your files are encrypted locally before upload' }
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="flex gap-4"
                >
                  <div className="w-12 h-12 rounded-lg bg-vault-indigo/10 border border-vault-indigo/30 flex items-center justify-center font-mono text-vault-indigo shrink-0">
                    {item.step}
                  </div>
                  <div>
                    <h4 className="font-cabinet font-bold mb-1">{item.title}</h4>
                    <p className="text-zinc-400 text-sm">{item.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-cabinet text-3xl sm:text-4xl font-bold mb-4">Simple, Transparent Pricing</h2>
            <p className="text-zinc-400">Pay only for what you use. Providers set their own prices.</p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-6">
            {pricingTiers.map((tier, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className={`rounded-xl p-6 ${
                  tier.highlighted 
                    ? 'bg-vault-green/10 border-2 border-vault-green' 
                    : 'solid-card'
                }`}
                data-testid={`pricing-tier-${tier.name.toLowerCase()}`}
              >
                {tier.highlighted && (
                  <div className="inline-block px-3 py-1 rounded-full bg-vault-green text-black text-xs font-bold mb-4">
                    Most Popular
                  </div>
                )}
                <h3 className="font-cabinet text-xl font-bold mb-2">{tier.name}</h3>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="font-cabinet text-4xl font-bold">{tier.price}</span>
                  {tier.period && <span className="text-zinc-400">{tier.period}</span>}
                </div>
                <p className="text-zinc-400 text-sm mb-6">{tier.description}</p>
                <ul className="space-y-3 mb-6">
                  {tier.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2 text-sm">
                      <Check className={`w-4 h-4 ${tier.highlighted ? 'text-vault-green' : 'text-zinc-500'}`} />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Button 
                  className={`w-full ${
                    tier.highlighted 
                      ? 'bg-vault-green text-black hover:shadow-vault' 
                      : 'bg-white/5 hover:bg-white/10'
                  }`}
                >
                  {tier.cta}
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6 border-t border-white/5">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="font-cabinet text-3xl sm:text-4xl font-bold mb-6">
              Ready to Take Control of Your Storage?
            </h2>
            <p className="text-zinc-400 mb-8 max-w-2xl mx-auto">
              Join thousands of users who trust VaultPeer for secure, private, 
              decentralized storage. Start for free today.
            </p>
            <Button 
              size="lg"
              className="bg-vault-green text-black font-bold text-lg px-8 hover:shadow-vault-lg"
              onClick={() => navigate('/register')}
              data-testid="cta-get-started-btn"
            >
              Get Started Free
              <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-vault-green rounded flex items-center justify-center">
              <Lock className="w-3 h-3 text-black" />
            </div>
            <span className="font-cabinet font-bold">VaultPeer</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-zinc-500">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#" className="hover:text-white transition-colors">Documentation</a>
          </div>
          <p className="text-zinc-500 text-sm">© 2024 VaultPeer. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
