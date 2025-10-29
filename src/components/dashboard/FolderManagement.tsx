import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { FolderPlus, Trash2, Edit, Plus, LayoutGrid, Grid2x2, Grid3x3, List } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Folder } from 'lucide-react';

interface FolderType {
  id: string;
  name: string;
  color: string | null;
  order_index: number;
  created_by: string;
}

type ViewMode = 'list' | 'grid-2' | 'grid-3' | 'grid-4';

export const FolderManagement = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState('#8B5CF6');
  const [viewMode, setViewMode] = useState<ViewMode>('grid-3');

  const { data: folders } = useQuery({
    queryKey: ['project-folders'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('project_folders')
        .select('*')
        .order('order_index', { ascending: true });

      if (error) throw error;
      return data as FolderType[];
    },
  });

  const createFolder = useMutation({
    mutationFn: async (folderData: { name: string; color: string }) => {
      const { data, error } = await (supabase as any)
        .from('project_folders')
        .insert([{
          name: folderData.name,
          color: folderData.color,
          created_by: user?.id,
          order_index: (folders?.length || 0) + 1,
        }])
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-folders'] });
      setIsCreateOpen(false);
      setEditingFolderId(null);
      setNewFolderName('');
      setNewFolderColor('#8B5CF6');
      toast({
        title: 'תיקייה נוצרה בהצלחה',
        description: 'התיקייה החדשה נוספה למערכת',
      });
    },
    onError: () => {
      toast({
        title: 'שגיאה',
        description: 'לא הצלחנו ליצור את התיקייה',
        variant: 'destructive',
      });
    },
  });

  const updateFolder = useMutation({
    mutationFn: async ({ id, name, color }: { id: string; name: string; color: string }) => {
      const { error } = await (supabase as any)
        .from('project_folders')
        .update({ name, color })
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-folders'] });
      setIsCreateOpen(false);
      setEditingFolderId(null);
      setNewFolderName('');
      setNewFolderColor('#8B5CF6');
      toast({
        title: 'תיקייה עודכנה בהצלחה',
      });
    },
    onError: () => {
      toast({
        title: 'שגיאה',
        description: 'לא הצלחנו לעדכן את התיקייה',
        variant: 'destructive',
      });
    },
  });

  const deleteFolder = useMutation({
    mutationFn: async (folderId: string) => {
      // First, remove folder_id from all projects in this folder
      await (supabase as any)
        .from('projects')
        .update({ folder_id: null })
        .eq('folder_id', folderId);

      const { error } = await (supabase as any)
        .from('project_folders')
        .delete()
        .eq('id', folderId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-folders'] });
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({
        title: 'תיקייה נמחקה',
        description: 'התיקייה והפרויקטים שבה הועברו לכלל הפרויקטים',
      });
    },
  });

  const handleSaveFolder = () => {
    if (!newFolderName.trim()) {
      toast({
        title: 'שגיאה',
        description: 'נא להזין שם לתיקייה',
        variant: 'destructive',
      });
      return;
    }

    if (editingFolderId) {
      updateFolder.mutate({ 
        id: editingFolderId, 
        name: newFolderName, 
        color: newFolderColor 
      });
    } else {
      createFolder.mutate({ name: newFolderName, color: newFolderColor });
    }
  };

  const getGridClass = (mode: ViewMode) => {
    switch (mode) {
      case 'list':
        return 'flex flex-col gap-4';
      case 'grid-2':
        return 'grid gap-6 md:grid-cols-2';
      case 'grid-3':
        return 'grid gap-6 md:grid-cols-2 lg:grid-cols-3';
      case 'grid-4':
        return 'grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
      default:
        return 'grid gap-6 md:grid-cols-2 lg:grid-cols-3';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" dir="rtl">
      <div className="flex flex-row-reverse items-center justify-end flex-wrap gap-4">
        <div className="flex flex-row-reverse items-center gap-2 flex-wrap">
          <Button onClick={() => navigate('/project/new')} variant="gradient" className="shadow-lg">
            <Plus className="mr-2 h-4 w-4" />
            פרויקט חדש
          </Button>
          <Dialog open={isCreateOpen} onOpenChange={(open) => {
            setIsCreateOpen(open);
            if (!open) {
              setEditingFolderId(null);
              setNewFolderName('');
              setNewFolderColor('#8B5CF6');
            }
          }}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <FolderPlus className="mr-2 h-4 w-4" />
                תיקייה חדשה
              </Button>
            </DialogTrigger>
          <DialogContent dir="rtl">
            <DialogHeader className="text-right">
              <DialogTitle>{editingFolderId ? 'עריכת תיקייה' : 'יצירת תיקייה חדשה'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label htmlFor="folder-name">שם התיקייה</Label>
                <Input
                  id="folder-name"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="הזן שם לתיקייה..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="folder-color">צבע התיקייה</Label>
                <div className="flex flex-row-reverse items-center gap-2">
                  <Input
                    id="folder-color"
                    type="color"
                    value={newFolderColor}
                    onChange={(e) => setNewFolderColor(e.target.value)}
                    className="w-20 h-10 cursor-pointer"
                  />
                  <span className="text-sm text-muted-foreground">{newFolderColor}</span>
                </div>
              </div>
              <Button
                onClick={handleSaveFolder}
                disabled={createFolder.isPending || updateFolder.isPending}
                className="w-full"
              >
                {(createFolder.isPending || updateFolder.isPending) 
                  ? 'שומר...' 
                  : editingFolderId 
                    ? 'עדכן תיקייה' 
                    : 'צור תיקייה'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      </div>

      {/* View Mode Selector */}
      <div className="flex flex-row-reverse justify-end gap-1 border rounded-md p-1 bg-card w-fit">
        <Button
          variant={viewMode === 'list' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setViewMode('list')}
          className="h-8 w-8 p-0"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          variant={viewMode === 'grid-2' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setViewMode('grid-2')}
          className="h-8 w-8 p-0"
        >
          <Grid2x2 className="h-4 w-4" />
        </Button>
        <Button
          variant={viewMode === 'grid-3' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setViewMode('grid-3')}
          className="h-8 w-8 p-0"
        >
          <Grid3x3 className="h-4 w-4" />
        </Button>
        <Button
          variant={viewMode === 'grid-4' ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setViewMode('grid-4')}
          className="h-8 w-8 p-0"
        >
          <LayoutGrid className="h-4 w-4" />
        </Button>
      </div>

      {/* Folders Grid */}
      {folders && folders.length > 0 ? (
        <div className={getGridClass(viewMode)}>
          {folders.map((folder, index) => (
            <Card
              key={folder.id}
              className="hover:shadow-xl hover:scale-[1.02] transition-all duration-300 group hover-lift overflow-hidden relative cursor-pointer"
              style={{ animationDelay: `${index * 0.05}s` }}
              onClick={() => navigate('/', { state: { folderId: folder.id } })}
            >
              <div 
                className="absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity"
                style={{ background: `linear-gradient(135deg, ${folder.color || '#8B5CF6'}, ${folder.color || '#8B5CF6'}DD)` }}
              />
              <CardHeader className="relative z-10">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <div 
                      className="h-10 w-10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform"
                      style={{ backgroundColor: `${folder.color || '#8B5CF6'}20` }}
                    >
                      <Folder 
                        className="h-5 w-5" 
                        style={{ color: folder.color || '#8B5CF6' }}
                      />
                    </div>
                    <span className="group-hover:gradient-text transition-all">{folder.name}</span>
                  </CardTitle>
                  <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingFolderId(folder.id);
                        setNewFolderName(folder.name);
                        setNewFolderColor(folder.color || '#8B5CF6');
                        setIsCreateOpen(true);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm('האם אתה בטוח שברצונך למחוק את התיקייה?')) {
                          deleteFolder.mutate(folder.id);
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="relative z-10">
                <CardDescription className="text-sm text-muted-foreground">
                  תיקייה לניהול פרויקטים
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="text-center py-12">
          <CardContent>
            <p className="text-muted-foreground">אין תיקיות עדיין. צור תיקייה חדשה להתחיל.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
