import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Plus } from 'lucide-react';
import { ProjectsList } from '@/components/dashboard/ProjectsList';
import { FolderManagement } from '@/components/dashboard/FolderManagement';
import { ThemeSettingsFab } from '@/components/ui/theme-settings-fab';
import { UserMenuFab } from '@/components/ui/user-menu-fab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useThemeNames } from '@/hooks/useThemeNames';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const Dashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('projects');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const { names } = useThemeNames();

  // Check if we have a folderId in location state
  useEffect(() => {
    if (location.state?.folderId) {
      setSelectedFolderId(location.state.folderId);
      setActiveTab('projects');
      // Clear the state so back button works correctly
      navigate('/', { replace: true, state: {} });
    }
  }, [location.state, navigate]);

  // Fetch data for counts
  const { data: projects } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select('*');
      if (error) throw error;
      return data;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: folders } = useQuery({
    queryKey: ['project-folders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('project_folders')
        .select('*');
      if (error) throw error;
      return data;
    },
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary border-t-transparent shadow-glow"></div>
          <p className="text-sm text-muted-foreground animate-pulse">טוען...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-subtle" dir="rtl">
      <ThemeSettingsFab />
      <UserMenuFab />
      
      <header className="border-b bg-card/80 backdrop-blur-md shadow-md sticky top-0 z-30">
        <div className="container mx-auto px-4 py-4" dir="rtl">
          <div className="animate-fade-in text-right">
            <h1 className="text-3xl font-bold gradient-text">{names.dashboardTitle}</h1>
            <p className="text-sm text-muted-foreground mt-1">ניהול שלבי עבודה אדריכליים מתקדם</p>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 animate-fade-in">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-md mx-auto mb-6">
            <TabsTrigger value="projects" className="text-base">
              פרויקטים ({projects?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="folders" className="text-base">
              תיקיות ({folders?.length || 0})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="projects" className="mt-0">
            <ProjectsList 
              selectedFolderId={selectedFolderId} 
              onClearFolder={() => setSelectedFolderId(null)}
            />
          </TabsContent>
          
          <TabsContent value="folders" className="mt-0">
            <FolderManagement />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Dashboard;
