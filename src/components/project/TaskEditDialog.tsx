import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, X, Palette } from 'lucide-react';

interface TaskEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  taskId: string;
  taskName: string;
  taskTextColor?: string | null;
  onSave: (taskId: string, name: string, textColor: string | null) => void;
}

export const TaskEditDialog = ({
  open,
  onOpenChange,
  taskId,
  taskName,
  taskTextColor,
  onSave,
}: TaskEditDialogProps) => {
  const [name, setName] = useState(taskName);
  const [textColor, setTextColor] = useState(taskTextColor || '');

  // Update state when dialog opens or props change
  useEffect(() => {
    if (open) {
      setName(taskName);
      setTextColor(taskTextColor || '');
    }
  }, [open, taskName, taskTextColor]);

  const handleSave = () => {
    onSave(taskId, name, textColor || null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>ערוך משימה</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          <div>
            <Label htmlFor="task-name">שם המשימה</Label>
            <Input
              id="task-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="הזן שם"
            />
          </div>

          <div className="space-y-3 pt-4 border-t">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <Label>עיצוב טקסט</Label>
            </div>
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