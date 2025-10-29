import { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface QuickTaskAddProps {
  categoryId?: string;
  projectId: string;
  onTaskAdded?: (taskId: string) => void;
}

export const QuickTaskAdd = ({ categoryId, projectId, onTaskAdded }: QuickTaskAddProps) => {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isRequired, setIsRequired] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState(categoryId || '');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('order_index');
      if (error) throw error;
      return data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const targetCategoryId = selectedCategoryId || categoryId;
      if (!targetCategoryId) {
        throw new Error('יש לבחור קטגוריה');
      }

      // Get max order index for this category
      const { data: tasks } = await supabase
        .from('tasks')
        .select('order_index')
        .eq('category_id', targetCategoryId)
        .order('order_index', { ascending: false })
        .limit(1);

      const maxOrder = tasks?.[0]?.order_index || 0;

      // Create the task
      const { data: newTask, error: taskError } = await supabase
        .from('tasks')
        .insert({
          name: name.trim(),
          description: description.trim() || null,
          category_id: targetCategoryId,
          is_required: isRequired,
          order_index: maxOrder + 1,
        })
        .select()
        .single();

      if (taskError) throw taskError;

      // Add the task to the project
      const { error: projectTaskError } = await supabase
        .from('project_tasks')
        .insert({
          project_id: projectId,
          task_id: newTask.id,
          completed: false,
          status: 'pending',
        });

      if (projectTaskError) throw projectTaskError;

      return newTask;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
      toast({ title: 'משימה נוספה בהצלחה' });
      setIsAdding(false);
      setName('');
      setDescription('');
      setIsRequired(false);
      onTaskAdded?.(data.id);
    },
    onError: (error: Error) => {
      toast({ title: 'שגיאה', description: error.message, variant: 'destructive' });
    },
  });

  const handleSubmit = () => {
    if (!name.trim()) {
      toast({ title: 'שגיאה', description: 'נא להזין שם למשימה', variant: 'destructive' });
      return;
    }
    if (!categoryId && !selectedCategoryId) {
      toast({ title: 'שגיאה', description: 'נא לבחור קטגוריה', variant: 'destructive' });
      return;
    }
    createMutation.mutate();
  };

  if (!isAdding) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6"
        onClick={() => setIsAdding(true)}
        title="הוסף משימה מהירה"
      >
        <Plus className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <Card className="border-2 border-primary/50 mt-2">
      <CardContent className="p-3 space-y-2">
        <div className="space-y-2" dir="rtl">
          {!categoryId && (
            <Select value={selectedCategoryId} onValueChange={setSelectedCategoryId}>
              <SelectTrigger className="text-sm" dir="rtl">
                <SelectValue placeholder="בחר קטגוריה..." />
              </SelectTrigger>
              <SelectContent dir="rtl">
                {categories?.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: cat.color || '#6B7280' }}
                      />
                      {cat.display_name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Input
            placeholder="שם המשימה (חובה)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            autoFocus
            className="text-sm"
          />
          <Textarea
            placeholder="תיאור (אופציונלי)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="text-sm resize-none"
          />
          <div className="flex items-center gap-2">
            <Checkbox
              id={`required-${categoryId}`}
              checked={isRequired}
              onCheckedChange={(checked) => setIsRequired(checked as boolean)}
            />
            <Label htmlFor={`required-${categoryId}`} className="text-xs cursor-pointer">
              משימה חובה
            </Label>
          </div>
        </div>
        <div className="flex gap-1 justify-end">
          <Button
            size="sm"
            onClick={handleSubmit}
            disabled={createMutation.isPending}
          >
            <Check className="h-3.5 w-3.5 ml-1" />
            הוסף
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setIsAdding(false);
              setName('');
              setDescription('');
              setIsRequired(false);
            }}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
