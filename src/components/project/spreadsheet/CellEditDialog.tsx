import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Save, X, Palette } from 'lucide-react';
import { ColumnType } from './ColumnTypes';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CellEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  columnName: string;
  columnType: ColumnType;
  currentValue: any;
  currentBgColor?: string | null;
  currentTextColor?: string | null;
  options?: string[];
  categories?: any[];
  onSave: (value: any, bgColor?: string | null, textColor?: string | null) => void;
}

export const CellEditDialog = ({
  open,
  onOpenChange,
  columnName,
  columnType,
  currentValue,
  currentBgColor,
  currentTextColor,
  options,
  categories,
  onSave,
}: CellEditDialogProps) => {
  const [value, setValue] = useState(currentValue);
  const [date, setDate] = useState<Date | undefined>(
    currentValue ? new Date(currentValue) : undefined
  );
  const [bgColor, setBgColor] = useState(currentBgColor || '');
  const [textColor, setTextColor] = useState(currentTextColor || '');

  const handleSave = () => {
    if (columnType === 'date') {
      onSave(date ? date.toISOString() : null, bgColor || null, textColor || null);
    } else {
      onSave(value, bgColor || null, textColor || null);
    }
    onOpenChange(false);
  };

  const renderEditor = () => {
    switch (columnType) {
      case 'checkbox':
        return (
          <div className="flex items-center gap-2">
            <Checkbox
              checked={value}
              onCheckedChange={setValue}
              id="checkbox-value"
            />
            <Label htmlFor="checkbox-value">מסומן</Label>
          </div>
        );

      case 'toggle':
        return (
          <Select value={value || options?.[0]} onValueChange={setValue}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options?.map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'status':
        return (
          <Select value={value} onValueChange={setValue}>
            <SelectTrigger>
              <SelectValue placeholder="בחר סטטוס" />
            </SelectTrigger>
            <SelectContent>
              {options?.map((opt) => (
                <SelectItem key={opt} value={opt}>
                  {opt}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'category':
        return (
          <Select value={value} onValueChange={setValue}>
            <SelectTrigger>
              <SelectValue placeholder="בחר קטגוריה" />
            </SelectTrigger>
            <SelectContent>
              {categories?.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  <div className="flex items-center gap-2">
                    {cat.color && (
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                    )}
                    {cat.display_name}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'priority':
        return (
          <Select value={value || 'medium'} onValueChange={setValue}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">נמוכה</SelectItem>
              <SelectItem value="medium">בינונית</SelectItem>
              <SelectItem value="high">גבוהה</SelectItem>
              <SelectItem value="urgent">דחוף</SelectItem>
            </SelectContent>
          </Select>
        );

      case 'date':
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="ml-2 h-4 w-4" />
                {date ? format(date, "PPP") : <span>בחר תאריך</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                initialFocus
                className="pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        );

      case 'number':
        return (
          <Input
            type="number"
            value={value || ''}
            onChange={(e) => setValue(e.target.value ? Number(e.target.value) : null)}
            placeholder="הזן מספר"
          />
        );

      default:
        return columnName.includes('תיאור') || columnName.includes('הערות') ? (
          <Textarea
            value={value || ''}
            onChange={(e) => setValue(e.target.value)}
            placeholder={`הזן ${columnName}`}
            rows={4}
          />
        ) : (
          <Input
            value={value || ''}
            onChange={(e) => setValue(e.target.value)}
            placeholder={`הזן ${columnName}`}
          />
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>ערוך {columnName}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 pt-4">
          {renderEditor()}

          {/* Color pickers */}
          <div className="space-y-3 pt-4 border-t">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              <Label>עיצוב תא</Label>
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Label htmlFor="bg-color" className="min-w-[100px]">צבע רקע:</Label>
                <Input
                  id="bg-color"
                  type="color"
                  value={bgColor || '#ffffff'}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="w-20 h-10"
                />
                {bgColor && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setBgColor('')}
                  >
                    נקה
                  </Button>
                )}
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
