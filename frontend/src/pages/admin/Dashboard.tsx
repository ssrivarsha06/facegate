import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Shield, Activity, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Link } from 'react-router-dom';

const AdminDashboard = () => {
  const { signOut } = useAuth();
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    todayAccess: 0,
    successRate: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Total users
      const { count: totalUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // Active users
      const { count: activeUsers } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      // Today's access logs
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const { data: logs } = await supabase
        .from('access')
        .select('access_granted')
        .gte('created_at', today.toISOString());

      const todayAccess = logs?.length || 0;
      const successful = logs?.filter(log => log.access_granted).length || 0;
      const successRate = todayAccess > 0 ? (successful / todayAccess) * 100 : 0;

      setStats({
        totalUsers: totalUsers || 0,
        activeUsers: activeUsers || 0,
        todayAccess,
        successRate: Math.round(successRate),
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-primary/5">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <Shield className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          </div>
          <Button onClick={signOut} variant="outline">
            Sign Out
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Stats Grid */}
        <div className="mb-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Users</p>
                <p className="text-3xl font-bold">{stats.totalUsers}</p>
              </div>
              <Users className="h-10 w-10 text-primary" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Users</p>
                <p className="text-3xl font-bold">{stats.activeUsers}</p>
              </div>
              <Shield className="h-10 w-10 text-success" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Today's Access</p>
                <p className="text-3xl font-bold">{stats.todayAccess}</p>
              </div>
              <Activity className="h-10 w-10 text-accent" />
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Success Rate</p>
                <p className="text-3xl font-bold">{stats.successRate}%</p>
              </div>
              <Activity className="h-10 w-10 text-success" />
            </div>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="mb-4 text-xl font-semibold">Quick Actions</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Link to="/admin/users/new">
              <Card className="cursor-pointer p-6 transition-all hover:shadow-lg">
                <Plus className="mb-4 h-8 w-8 text-primary" />
                <h3 className="mb-2 font-semibold">Add New User</h3>
                <p className="text-sm text-muted-foreground">
                  Enroll a new employee with facial recognition
                </p>
              </Card>
            </Link>

            <Link to="/admin/users">
              <Card className="cursor-pointer p-6 transition-all hover:shadow-lg">
                <Users className="mb-4 h-8 w-8 text-accent" />
                <h3 className="mb-2 font-semibold">Manage Users</h3>
                <p className="text-sm text-muted-foreground">
                  View and edit user profiles and permissions
                </p>
              </Card>
            </Link>

            <Link to="/admin/logs">
              <Card className="cursor-pointer p-6 transition-all hover:shadow-lg">
                <Activity className="mb-4 h-8 w-8 text-success" />
                <h3 className="mb-2 font-semibold">Access Logs</h3>
                <p className="text-sm text-muted-foreground">
                  View detailed access history and analytics
                </p>
              </Card>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;