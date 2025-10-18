import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { User, Clock, Activity, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface AccessLog {
  id: string;
  access_granted: boolean;
  confidence_score: number;
  created_at: string;
}

const UserDashboard = () => {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [recentLogs, setRecentLogs] = useState<AccessLog[]>([]);

  useEffect(() => {
    if (user) {
      fetchProfile();
      fetchRecentLogs();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id)
        .single();

      if (error) throw error;
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const fetchRecentLogs = async () => {
    try {
      const { data, error } = await supabase
        .from('access')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setRecentLogs(data || []);
    } catch (error) {
      console.error('Error fetching logs:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-accent/5">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <User className="h-8 w-8 text-accent" />
            <div>
              <h1 className="text-xl font-bold">Work Dashboard</h1>
              <p className="text-sm text-muted-foreground">
                Welcome, {profile?.full_name}
              </p>
            </div>
          </div>
          <Button onClick={signOut} variant="outline">
            Sign Out
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Profile Card */}
        <Card className="mb-8 p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent/10">
                <User className="h-8 w-8 text-accent" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">{profile?.full_name}</h2>
                <p className="text-muted-foreground">{profile?.department}</p>
                <p className="text-sm text-muted-foreground">
                  Employee ID: {profile?.employee_id || 'N/A'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-success" />
              <span className="text-sm font-medium text-success">
                Authorized
              </span>
            </div>
          </div>
        </Card>

        {/* Stats */}
        <div className="mb-8 grid gap-6 sm:grid-cols-3">
          <Card className="p-6">
            <Clock className="mb-4 h-8 w-8 text-primary" />
            <p className="text-sm text-muted-foreground">Last Access</p>
            <p className="text-xl font-semibold">
              {recentLogs[0]
                ? format(new Date(recentLogs[0].created_at), 'MMM d, h:mm a')
                : 'No access yet'}
            </p>
          </Card>

          <Card className="p-6">
            <Activity className="mb-4 h-8 w-8 text-accent" />
            <p className="text-sm text-muted-foreground">Total Access</p>
            <p className="text-xl font-semibold">{recentLogs.length}</p>
          </Card>

          <Card className="p-6">
            <CheckCircle className="mb-4 h-8 w-8 text-success" />
            <p className="text-sm text-muted-foreground">Success Rate</p>
            <p className="text-xl font-semibold">
              {recentLogs.length > 0
                ? Math.round(
                    (recentLogs.filter((l) => l.access_granted).length /
                      recentLogs.length) *
                      100
                  )
                : 0}
              %
            </p>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="p-6">
          <h2 className="mb-4 text-xl font-semibold">Recent Access History</h2>
          <div className="space-y-4">
            {recentLogs.length > 0 ? (
              recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between border-b pb-4 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    {log.access_granted ? (
                      <CheckCircle className="h-5 w-5 text-success" />
                    ) : (
                      <Activity className="h-5 w-5 text-destructive" />
                    )}
                    <div>
                      <p className="font-medium">
                        {log.access_granted
                          ? 'Access Granted'
                          : 'Access Denied'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Confidence: {(log.confidence_score * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(log.created_at), 'MMM d, h:mm a')}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-center text-muted-foreground">
                No access history yet
              </p>
            )}
          </div>
        </Card>
      </main>
    </div>
  );
};

export default UserDashboard;