import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Settings2, GripVertical } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export interface TabConfig {
  id: string;
  label: string;
  icon?: React.ReactNode;
  visible: boolean;
}

interface TabsManagerProps {
  tabs: TabConfig[];
  onUpdate: (tabs: TabConfig[]) => void;
}

interface SortableTabItemProps {
  tab: TabConfig;
  onToggle: (id: string) => void;
}

const SortableTabItem = ({ tab, onToggle }: SortableTabItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tab.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 p-3 bg-card border rounded-lg hover:bg-accent/50 transition-colors"
    >
      <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing">
        <GripVertical className="h-5 w-5 text-muted-foreground" />
      </div>
      <Checkbox
        checked={tab.visible}
        onCheckedChange={() => onToggle(tab.id)}
        id={`tab-${tab.id}`}
      />
      <label
        htmlFor={`tab-${tab.id}`}
        className="flex items-center gap-2 flex-1 cursor-pointer"
      >
        {tab.icon}
        <span className="font-medium">{tab.label}</span>
      </label>
    </div>
  );
};

export const TabsManager = ({ tabs, onUpdate }: TabsManagerProps) => {
  const [open, setOpen] = useState(false);
  const [localTabs, setLocalTabs] = useState(tabs);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setLocalTabs((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleToggle = (id: string) => {
    setLocalTabs((prev) =>
      prev.map((tab) =>
        tab.id === id ? { ...tab, visible: !tab.visible } : tab
      )
    );
  };

  const handleSave = () => {
    onUpdate(localTabs);
    setOpen(false);
  };

  const handleReset = () => {
    setLocalTabs(tabs);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          title="נהל טאבים"
        >
          <Settings2 className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle>ניהול טאבים</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            גרור לשינוי סדר, סמן/בטל סימון להצגה/הסתרה
          </p>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={localTabs.map((t) => t.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {localTabs.map((tab) => (
                  <SortableTabItem
                    key={tab.id}
                    tab={tab}
                    onToggle={handleToggle}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <div className="flex gap-2 justify-end pt-4 border-t">
            <Button variant="outline" size="sm" onClick={handleReset}>
              איפוס
            </Button>
            <Button size="sm" onClick={handleSave}>
              שמור שינויים
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
