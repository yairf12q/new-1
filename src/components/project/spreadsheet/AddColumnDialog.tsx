import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus } from 'lucide-react';
import { ColumnType, CustomColumn, getColumnTypeLabel } from './ColumnTypes';
import { Textarea } from '@/components/ui/textarea';

interface AddColumnDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (column: Omit<CustomColumn, 'id' | 'order'>) => void;
}

export const AddColumnDialog = ({ open, onOpenChange, onAdd }: AddColumnDialogProps) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<ColumnType>('text');
  const [options, setOptions] = useState('');

  const handleSubmit = () => {
    if (!name.trim()) return;

    const optionsArray = options
      ? options.split('\n').map(o => o.trim()).filter(Boolean)
      : undefined;

    onAdd({
      name: name.trim(),
      type,
      visible: true,
      options: optionsArray,
    });

    setName('');
    setType('text');
    setOptions('');
    onOpenChange(false);
  };

  const showOptionsField = type === 'toggle' || type === 'status';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>הוסף עמודה חדשה</DialogTitle>
          <DialogDescription>
            בחר סוג עמודה והגדר את התכונות שלה
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label htmlFor="column-name">שם העמודה</Label>
            <Input
              id="column-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="לדוגמה: מיקום, תקציב, אחראי..."
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="column-type">סוג העמודה</Label>
            <Select value={type} onValueChange={(v) => setType(v as ColumnType)}>
              <SelectTrigger id="column-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="text">📝 {getColumnTypeLabel('text')}</SelectItem>
                <SelectItem value="checkbox">☑️ {getColumnTypeLabel('checkbox')}</SelectItem>
                <SelectItem value="toggle">🔘 {getColumnTypeLabel('toggle')}</SelectItem>
                <SelectItem value="status">📊 {getColumnTypeLabel('status')}</SelectItem>
                <SelectItem value="number">🔢 {getColumnTypeLabel('number')}</SelectItem>
                <SelectItem value="date">📅 {getColumnTypeLabel('date')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {showOptionsField && (
            <div className="space-y-2">
              <Label htmlFor="options">אפשרויות (שורה אחת לכל אפשרות)</Label>
              <Textarea
                id="options"
                value={options}
                onChange={(e) => setOptions(e.target.value)}
                placeholder={type === 'status' ? "בתכנון\nבביצוע\nהושלם\nמושהה" : "כן\nלא"}
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                {type === 'toggle' && 'האפשרות הראשונה תהיה מצב "כבוי", השנייה "דלוק"'}
                {type === 'status' && 'הגדר את השלבים האפשריים עבור עמודה זו'}
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              ביטול
            </Button>
            <Button onClick={handleSubmit} disabled={!name.trim()}>
              <Plus className="h-4 w-4 ml-1" />
              הוסף עמודה
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
