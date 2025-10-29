import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Check } from 'lucide-react';

interface QuickColorPickerProps {
  categoryId: string;
  currentColor: string | null;
  currentTextColor: string | null;
}

export const QuickColorPicker = ({ 
  categoryId, 
  currentColor, 
  currentTextColor 
}: QuickColorPickerProps) => {
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState(currentColor || '#3b82f6');
  const [textColor, setTextColor] = useState(currentTextColor || '');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateColorsMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('categories')
        .update({
          color: color,
          text_color: textColor || null,
        })
        .eq('id', categoryId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast({
        title: 'הצבעים עודכנו',
        description: 'הצבעים של הקטגוריה שונו בהצלחה',
      });
      setOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: 'שגיאה',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="w-3 h-3 rounded-full cursor-pointer hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all"
          style={{ backgroundColor: currentColor || '#ccc' }}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
        />
      </PopoverTrigger>
      <PopoverContent className="w-80" dir="rtl" align="start">
        <div className="space-y-4">
          <h4 className="font-medium text-sm">עריכת צבעים</h4>
          
          <div className="space-y-2">
            <Label htmlFor="circle-color">צבע עיגול</Label>
            <div className="flex gap-2">
              <Input
                id="circle-color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-16 h-10"
              />
              <Input
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="#3b82f6"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title-color">צבע כותרת (אופציונלי)</Label>
            <div className="flex gap-2">
              <Input
                id="title-color"
                type="color"
                value={textColor || '#000000'}
                onChange={(e) => setTextColor(e.target.value)}
                className="w-16 h-10"
              />
              <Input
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                placeholder="ברירת מחדל"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
            >
              ביטול
            </Button>
            <Button
              size="sm"
              onClick={() => updateColorsMutation.mutate()}
              disabled={updateColorsMutation.isPending}
            >
              <Check className="h-4 w-4 ml-1" />
              שמור
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
