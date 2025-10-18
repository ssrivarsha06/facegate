import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Shield, Lock, Eye, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import heroImage from '@/assets/hero-security.jpg';

const Landing = () => {
  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div 
          className="absolute inset-0 opacity-20"
          style={{ 
            backgroundImage: `url(${heroImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center'
          }}
        />
        <div 
          className="absolute inset-0 bg-gradient-to-br from-background via-background/95 to-primary/20"
        />
        
        <div className="container relative mx-auto px-4 py-24">
          <div className="flex flex-col items-center text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2">
              <Shield className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-primary">AI-Enhanced Security</span>
            </div>
            
            <h1 className="mb-6 max-w-4xl text-5xl font-bold tracking-tight md:text-6xl lg:text-7xl">
              Next-Generation
              <span className="block bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Access Control System
              </span>
            </h1>
            
            <p className="mb-10 max-w-2xl text-lg text-muted-foreground md:text-xl">
              Secure your workspace with advanced facial recognition technology. 
              Real-time authentication, comprehensive logging, and seamless access management.
            </p>
            
            <div className="flex flex-wrap gap-4">
              <Link to="/auth/login">
                <Button size="lg" className="gap-2">
                  <Lock className="h-5 w-5" />
                  Employee Login
                </Button>
              </Link>
              <Link to="/auth/admin-login">
                <Button size="lg" variant="outline" className="gap-2">
                  <Shield className="h-5 w-5" />
                  Admin Portal
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-bold md:text-4xl">
              Powerful Features for Complete Security
            </h2>
            <p className="text-lg text-muted-foreground">
              Everything you need for modern access control
            </p>
          </div>
          
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Eye,
                title: 'Facial Recognition',
                description: 'Advanced AI-powered biometric authentication with high accuracy'
              },
              {
                icon: Shield,
                title: 'Secure Access',
                description: 'Multi-layer security with real-time threat detection'
              },
              {
                icon: Zap,
                title: 'Instant Verification',
                description: 'Fast authentication in under 2 seconds'
              },
              {
                icon: Lock,
                title: 'Comprehensive Logs',
                description: 'Detailed access history and analytics dashboard'
              }
            ].map((feature, index) => (
              <Card 
                key={index} 
                className="p-6 transition-all hover:shadow-lg"
                style={{ background: 'var(--gradient-card)' }}
              >
                <feature.icon className="mb-4 h-12 w-12 text-primary" />
                <h3 className="mb-2 text-xl font-semibold">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24">
        <div className="container mx-auto px-4">
          <Card 
            className="p-12 text-center"
            style={{ background: 'var(--gradient-hero)' }}
          >
            <h2 className="mb-4 text-3xl font-bold text-white md:text-4xl">
              Ready to Secure Your Facility?
            </h2>
            <p className="mb-8 text-lg text-white/90">
              Get started with our AI-enhanced access control system today
            </p>
            <Link to="/auth/admin-login">
              <Button size="lg" variant="secondary" className="gap-2">
                <Shield className="h-5 w-5" />
                Access Admin Portal
              </Button>
            </Link>
          </Card>
        </div>
      </section>
    </div>
  );
};

export default Landing;