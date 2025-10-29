import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNavigate } from 'react-router-dom';
import { Building2, MapPin, Calendar, Plus, FolderOpen, Folder, Trash2, Search, Filter, LayoutGrid, Grid2x2, Grid3x3, List } from 'lucide-react';
import { format } from 'date-fns';
import { he } from 'date-fns/locale';
import { EmptyState } from '@/components/ui/empty-state';
import { CardSkeleton } from '@/components/ui/loading-skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FolderManagement } from './FolderManagement';
import { useToast } from '@/hooks/use-toast';
import { DndContext, DragEndEvent, DragOverlay, useDraggable, useDroppable, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useThemeNames } from '@/hooks/useThemeNames';

interface Project {
  id: string;
  client_name: string;
  address: string | null;
  gush: string | null;
  parcel: string | null;
  plot: string | null;
  priority: number | null;
  created_at: string;
  folder_id: string | null;
}

interface ProjectFolder {
  id: string;
  name: string;
  color: string | null;
  order_index: number;
}

type ViewMode = 'list' | 'grid-2' | 'grid-3' | 'grid-4';

interface ProjectsListProps {
  selectedFolderId?: string | null;
  onClearFolder?: () => void;
}

export const ProjectsList = ({ selectedFolderId, onClearFolder }: ProjectsListProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedTab, setSelectedTab] = useState('no-folder');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'name'>('date');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid-3');
  const [isDragging, setIsDragging] = useState(false);
  const { names } = useThemeNames();

  // Handle selectedFolderId from props
  useEffect(() => {
    if (selectedFolderId) {
      setSelectedTab(selectedFolderId);
    }
  }, [selectedFolderId]);

  // Configure sensors - drag only starts after 300ms hold
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        delay: 300,
        tolerance: 5,
      },
    })
  );

  const { data: projects, isLoading } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('projects')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: folders } = useQuery({
    queryKey: ['project-folders'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('project_folders')
        .select('*')
        .order('order_index', { ascending: true });

      if (error) throw error;
      return data as ProjectFolder[];
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const moveToFolder = useMutation({
    mutationFn: async ({ projectId, folderId }: { projectId: string; folderId: string | null }) => {
      const { error } = await (supabase as any)
        .from('projects')
        .update({ folder_id: folderId })
        .eq('id', projectId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({
        title: 'הפרויקט הועבר בהצלחה',
      });
    },
  });

  const deleteProject = useMutation({
    mutationFn: async (projectId: string) => {
      const { error } = await (supabase as any)
        .from('projects')
        .delete()
        .eq('id', projectId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast({
        title: 'הפרויקט נמחק בהצלחה',
      });
    },
  });

  if (isLoading) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <CardSkeleton count={6} />
      </div>
    );
  }

  if (!projects || projects.length === 0) {
    return (
      <EmptyState
        icon={Building2}
        title="אין פרויקטים עדיין"
        description="התחל ביצירת הפרויקט הראשון שלך וצא לדרך"
        action={{
          label: 'צור פרויקט חדש',
          onClick: () => navigate('/project/new'),
        }}
      />
    );
  }

  const DraggableProjectCard = ({ project, index }: { project: Project; index: number }) => {
    const { attributes, listeners, setNodeRef, isDragging: cardIsDragging } = useDraggable({
      id: project.id,
      data: { project },
    });

    const handleCardClick = (e: React.MouseEvent) => {
      // Don't navigate if currently dragging
      if (isDragging) {
        e.preventDefault();
        return;
      }
      // Don't navigate if clicking on dropdown menu or buttons
      const target = e.target as HTMLElement;
      if (target.closest('button') || target.closest('[role="menu"]')) {
        return;
      }
      navigate(`/project/${project.id}`);
    };

    return (
      <div ref={setNodeRef} {...listeners} {...attributes} className={cardIsDragging ? 'opacity-50' : ''}>
        <Card
          className="hover:shadow-xl hover:scale-[1.02] transition-all duration-300 group hover-lift overflow-hidden relative cursor-pointer"
          style={{ animationDelay: `${index * 0.05}s` }}
          onClick={handleCardClick}
        >
          <div 
            className="absolute inset-0 bg-gradient-primary opacity-0 group-hover:opacity-5 transition-opacity"
          />
          <CardHeader className="relative z-10">
            <div className="flex items-center justify-between">
              <CardTitle 
                className="flex items-center gap-2 text-lg"
              >
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <Building2 className="h-5 w-5 text-primary" />
                </div>
                <span className="group-hover:gradient-text transition-all">{project.client_name}</span>
              </CardTitle>
              <div className="flex gap-1">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                      <FolderOpen className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>העבר לתיקייה</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => moveToFolder.mutate({ projectId: project.id, folderId: null })}>
                      ללא תיקייה
                    </DropdownMenuItem>
                    {folders?.map((folder) => (
                      <DropdownMenuItem
                        key={folder.id}
                        onClick={() => moveToFolder.mutate({ projectId: project.id, folderId: folder.id })}
                      >
                        <div className="flex items-center gap-2">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: folder.color || '#6B7280' }}
                          />
                          {folder.name}
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm('האם אתה בטוח שברצונך למחוק את הפרויקט?')) {
                      deleteProject.mutate(project.id);
                    }
                  }}
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
            {project.address && (
              <CardDescription className="flex items-center gap-1 mt-2">
                <MapPin className="h-3 w-3" />
                {project.address}
              </CardDescription>
            )}
          </CardHeader>
          <CardContent className="space-y-3 relative z-10">
            {(project.gush || project.parcel || project.plot) && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                {project.gush && (
                  <span className="px-2 py-1 bg-muted rounded-md">גוש: {project.gush}</span>
                )}
                {project.parcel && (
                  <span className="px-2 py-1 bg-muted rounded-md">חלקה: {project.parcel}</span>
                )}
                {project.plot && (
                  <span className="px-2 py-1 bg-muted rounded-md">מגרש: {project.plot}</span>
                )}
              </div>
            )}
            <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
              <Calendar className="h-3 w-3" />
              <span>נוצר: {format(new Date(project.created_at), 'dd/MM/yyyy', { locale: he })}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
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

  const DroppableFolder = ({ 
    folderId, 
    folderProjects, 
    folderColor 
  }: { 
    folderId: string | null; 
    folderProjects: Project[];
    folderColor?: string;
  }) => {
    const { setNodeRef, isOver } = useDroppable({
      id: folderId || 'no-folder',
      data: { folderId },
    });

    return (
      <div 
        ref={setNodeRef} 
        className={`min-h-[200px] p-4 rounded-lg border-2 border-dashed transition-colors ${
          isOver ? 'border-primary bg-primary/5' : 'border-muted'
        }`}
        style={isOver && folderColor ? { borderColor: folderColor, backgroundColor: `${folderColor}10` } : {}}
      >
        <div className={getGridClass(viewMode)}>
          {folderProjects.map((project, index) => (
            <DraggableProjectCard key={project.id} project={project} index={index} />
          ))}
        </div>
      </div>
    );
  };

  const handleDragStart = () => {
    setIsDragging(true);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setIsDragging(false);

    if (!over || active.id === over.id) return;

    const projectId = active.id as string;
    const targetFolderId = over.id === 'no-folder' ? null : (over.id as string);
    
    moveToFolder.mutate({ projectId, folderId: targetFolderId });
  };

  // Filter and sort projects
  const filteredAndSortedProjects = projects
    ?.filter((project) => {
      const matchesSearch = 
        project.client_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.gush?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.parcel?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        project.plot?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'name') {
        return a.client_name.localeCompare(b.client_name, 'he');
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }) || [];

  const projectsWithoutFolder = filteredAndSortedProjects.filter(p => !p.folder_id);

  return (
    <DndContext 
      sensors={sensors}
      onDragEnd={handleDragEnd} 
      onDragStart={(e) => {
        setActiveId(e.active.id as string);
        handleDragStart();
      }}
    >
      <div className="space-y-6 animate-fade-in" dir="rtl">
        {selectedFolderId && onClearFolder && (
          <div className="bg-primary/10 border border-primary/20 rounded-lg p-4 flex items-center justify-between">
            <p className="text-sm font-medium">מציג פרויקטים מתיקייה: {folders?.find(f => f.id === selectedFolderId)?.name}</p>
            <Button variant="outline" size="sm" onClick={onClearFolder}>
              הצג את כל הפרויקטים
            </Button>
          </div>
        )}
        
        <div className="flex flex-row-reverse items-center justify-end flex-wrap gap-4">
          <div className="flex flex-row-reverse items-center gap-2 flex-wrap">
            <FolderManagement />
          </div>
        </div>

        {/* Search, Filter and View Mode Bar */}
        <div className="flex flex-row-reverse items-center gap-3 bg-card p-4 rounded-lg shadow-sm flex-wrap">
          <div className="flex-1 relative min-w-[200px]">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="חיפוש פרויקטים..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pr-10"
              dir="rtl"
            />
          </div>
          <Select value={sortBy} onValueChange={(value: 'date' | 'name') => setSortBy(value)}>
            <SelectTrigger className="w-[180px]" dir="rtl">
              <Filter className="h-4 w-4 ml-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent dir="rtl">
              <SelectItem value="date">לפי תאריך</SelectItem>
              <SelectItem value="name">לפי שם</SelectItem>
            </SelectContent>
          </Select>
          
          {/* View Mode Selector */}
          <div className="flex flex-row-reverse gap-1 border rounded-md p-1 bg-card">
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
        </div>

        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
          <TabsList className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${(folders?.length || 0) + 1}, minmax(0, 1fr))` }}>
            <TabsTrigger value="no-folder" className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              ללא תיקייה ({projectsWithoutFolder.length})
            </TabsTrigger>
            {folders?.map((folder) => {
              const folderProjectsCount = filteredAndSortedProjects.filter(p => p.folder_id === folder.id).length;
              return (
                <TabsTrigger key={folder.id} value={folder.id} className="flex items-center gap-2">
                  <Folder className="h-4 w-4" style={{ color: folder.color || '#6B7280' }} />
                  {folder.name} ({folderProjectsCount})
                </TabsTrigger>
              );
            })}
          </TabsList>

          <TabsContent value="no-folder" className="mt-6">
            {projectsWithoutFolder.length === 0 ? (
              <EmptyState
                icon={FolderOpen}
                title="אין פרויקטים ללא תיקייה"
                description="כל הפרויקטים מאורגנים בתיקיות"
              />
            ) : (
              <DroppableFolder 
                folderId={null} 
                folderProjects={projectsWithoutFolder}
              />
            )}
          </TabsContent>

          {folders?.map((folder) => {
            const folderProjects = filteredAndSortedProjects.filter(p => p.folder_id === folder.id);
            return (
              <TabsContent key={folder.id} value={folder.id} className="mt-6">
                {folderProjects.length === 0 ? (
                  <EmptyState
                    icon={FolderOpen}
                    title="אין פרויקטים בתיקייה זו"
                    description="גרור פרויקטים לכאן או צור פרויקט חדש"
                  />
                ) : (
                  <DroppableFolder 
                    folderId={folder.id} 
                    folderProjects={folderProjects}
                    folderColor={folder.color || undefined}
                  />
                )}
              </TabsContent>
            );
          })}
        </Tabs>

        <DragOverlay>
          {activeId && (
            <Card className="opacity-90 shadow-2xl rotate-3">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  {filteredAndSortedProjects.find(p => p.id === activeId)?.client_name}
                </CardTitle>
              </CardHeader>
            </Card>
          )}
        </DragOverlay>
      </div>
    </DndContext>
  );
};
