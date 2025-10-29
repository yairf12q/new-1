import { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';

interface QuickCategoryAddProps {
  projectId?: string;
  onCategoryAdded?: (categoryId: string) => void;
}

export const QuickCategoryAdd = ({ projectId, onCategoryAdded }: QuickCategoryAddProps) => {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [color, setColor] = useState('#8B5CF6');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async () => {
      const { data: categories } = await supabase
        .from('categories')
        .select('order_index')
        .order('order_index', { ascending: false })
        .limit(1);

      const maxOrder = categories?.[0]?.order_index || 0;

      const { data, error } = await supabase
        .from('categories')
        .insert({
          name: name.trim() || displayName.toLowerCase().replace(/\s+/g, '_'),
          display_name: displayName.trim(),
          color,
          order_index: maxOrder + 1,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast({ title: 'קטגוריה נוספה בהצלחה' });
      setIsAdding(false);
      setName('');
      setDisplayName('');
      setColor('#8B5CF6');
      onCategoryAdded?.(data.id);
    },
    onError: (error: Error) => {
      toast({ title: 'שגיאה', description: error.message, variant: 'destructive' });
    },
  });

  const handleSubmit = () => {
    if (!displayName.trim()) {
      toast({ title: 'שגיאה', description: 'נא להזין שם לקטגוריה', variant: 'destructive' });
      return;
    }
    createMutation.mutate();
  };

  if (!isAdding) {
    return (
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8"
        onClick={() => setIsAdding(true)}
        title="הוסף קטגוריה חדשה"
      >
        <Plus className="h-4 w-4" />
      </Button>
    );
  }

  return (
    <Card className="border-2 border-primary/50">
      <CardContent className="p-3 space-y-2">
        <div className="space-y-2" dir="rtl">
          <Input
            placeholder="שם תצוגה (חובה)"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            autoFocus
            className="text-sm"
          />
          <Input
            placeholder="שם טכני (אופציונלי)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="text-sm"
          />
          <div className="flex gap-2 items-center">
            <Input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="w-16 h-8 p-1 cursor-pointer"
            />
            <span className="text-xs text-muted-foreground flex-1">{color}</span>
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
              setDisplayName('');
              setColor('#8B5CF6');
            }}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
