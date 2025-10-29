import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Settings2, GripVertical, Trash2 } from 'lucide-react';
import { CustomColumn, getColumnTypeLabel } from './ColumnTypes';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface ColumnManagementDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  columns: CustomColumn[];
  onUpdate: (columns: CustomColumn[]) => void;
}

interface SortableColumnItemProps {
  column: CustomColumn;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  isDefault: boolean;
}

const SortableColumnItem = ({ column, onToggle, onDelete, isDefault }: SortableColumnItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 p-3 bg-card border rounded-lg hover:bg-accent/30 transition-colors"
    >
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>

      <Checkbox
        checked={column.visible}
        onCheckedChange={() => onToggle(column.id)}
        id={`col-${column.id}`}
      />

      <label
        htmlFor={`col-${column.id}`}
        className="flex-1 cursor-pointer text-sm font-medium"
      >
        {column.name || column.id}
      </label>

      <span className="text-xs text-muted-foreground px-2 py-1 bg-muted rounded">
        {getColumnTypeLabel(column.type)}
      </span>

      {!isDefault && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onDelete(column.id)}
          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
};

export const ColumnManagementDialog = ({
  open,
  onOpenChange,
  columns,
  onUpdate,
}: ColumnManagementDialogProps) => {
  const [localColumns, setLocalColumns] = useState<CustomColumn[]>(columns);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setLocalColumns((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        const reordered = arrayMove(items, oldIndex, newIndex);
        
        // Update order property
        return reordered.map((col, index) => ({
          ...col,
          order: index,
        }));
      });
    }
  };

  const handleToggle = (id: string) => {
    setLocalColumns((cols) =>
      cols.map((col) =>
        col.id === id ? { ...col, visible: !col.visible } : col
      )
    );
  };

  const handleDelete = (id: string) => {
    setLocalColumns((cols) => cols.filter((col) => col.id !== id));
  };

  const handleSave = () => {
    onUpdate(localColumns);
    onOpenChange(false);
  };

  const defaultColumnIds = ['drag', 'completed', 'category', 'name', 'description', 'status', 'priority', 'is_required', 'notes'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden" dir="rtl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            ניהול עמודות
          </DialogTitle>
          <DialogDescription>
            גרור לשינוי סדר, סמן/בטל סימון להצגה/הסתרה, ומחק עמודות מותאמות אישית
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 overflow-y-auto max-h-[60vh] py-2">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={localColumns.map((c) => c.id)}
              strategy={verticalListSortingStrategy}
            >
              {localColumns.map((column) => (
                <SortableColumnItem
                  key={column.id}
                  column={column}
                  onToggle={handleToggle}
                  onDelete={handleDelete}
                  isDefault={defaultColumnIds.includes(column.id)}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <p className="text-sm text-muted-foreground">
            {localColumns.filter(c => c.visible).length} מתוך {localColumns.length} עמודות מוצגות
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              ביטול
            </Button>
            <Button onClick={handleSave}>
              שמור שינויים
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
