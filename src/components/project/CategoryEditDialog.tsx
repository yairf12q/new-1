import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, X, Palette } from 'lucide-react';

interface CategoryEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categoryId: string;
  categoryName: string;
  categoryColor?: string | null;
  categoryTextColor?: string | null;
  onSave: (categoryId: string, name: string, textColor: string | null) => void;
}

export const CategoryEditDialog = ({
  open,
  onOpenChange,
  categoryId,
  categoryName,
  categoryColor,
  categoryTextColor,
  onSave,
}: CategoryEditDialogProps) => {
  const [name, setName] = useState(categoryName);
  const [textColor, setTextColor] = useState(categoryTextColor || '');

  // Update state when dialog opens or props change
  useEffect(() => {
    if (open) {
      setName(categoryName);
      setTextColor(categoryTextColor || '');
    }
  }, [open, categoryName, categoryTextColor]);

  const handleSave = () => {
    onSave(categoryId, name, textColor || null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>ערוך קטגוריה</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          <div>
            <Label htmlFor="category-name">שם הקטגוריה</Label>
            <Input
              id="category-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="הזן שם"
            />
          </div>

          <div className="space-y-3 pt-4 border-t">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <Label>עיצוב</Label>
            </div>
            <div className="space-y-2">
              {categoryColor && (
                <div className="flex items-center gap-2">
                  <Label htmlFor="bg-color" className="min-w-[100px]">צבע רקע:</Label>
                  <div
                    className="w-10 h-10 rounded border"
                    style={{ backgroundColor: categoryColor }}
                  />
                  <span className="text-xs text-muted-foreground">(לא ניתן לעריכה כאן)</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Label htmlFor="text-color" className="min-w-[100px]">צבע טקסט:</Label>
                <Input
                  id="text-color"
                  type="color"
                  value={textColor || '#000000'}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="w-20 h-10"
                />
                {textColor && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setTextColor('')}
                  >
                    נקה
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4 ml-1" />
              ביטול
            </Button>
            <Button onClick={handleSave}>
              <Save className="h-4 w-4 ml-1" />
              שמור
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};