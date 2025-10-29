import { CustomColumn, ColumnType } from './ColumnTypes';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { PriorityBadge } from '../PriorityBadge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export const getCellValue = (
  task: any,
  projectTask: any,
  column: CustomColumn
): any => {
  switch (column.id) {
    case 'completed':
      return projectTask?.completed || false;
    case 'category':
      return task.category_id;
    case 'name':
      return task.name;
    case 'description':
      return task.description || '';
    case 'status':
      return projectTask?.status || 'pending';
    case 'priority':
      return task.priority || 'medium';
    case 'is_required':
      return task.is_required;
    case 'notes':
      return projectTask?.notes || '';
    default:
      // Custom columns - would need to be stored separately
      return '';
  }
};

export const renderCellContent = (
  value: any,
  column: CustomColumn,
  task: any,
  category: any,
  onCellClick?: () => void
) => {
  const commonProps = {
    className: "cursor-pointer hover:bg-accent/30 transition-colors p-2 rounded",
    onClick: onCellClick,
  };

  switch (column.type) {
    case 'checkbox':
      return (
        <div className="flex justify-center">
          <Checkbox checked={value} disabled />
        </div>
      );

    case 'toggle':
      return (
        <Badge variant={value === column.options?.[1] ? 'default' : 'secondary'}>
          {value || column.options?.[0] || '-'}
        </Badge>
      );

    case 'status':
      const statusColors: Record<string, string> = {
        pending: 'bg-yellow-500/10 text-yellow-700',
        in_progress: 'bg-blue-500/10 text-blue-700',
        completed: 'bg-green-500/10 text-green-700',
        blocked: 'bg-red-500/10 text-red-700',
      };
      return (
        <Badge className={statusColors[value] || ''} variant="outline">
          {value}
        </Badge>
      );

    case 'category':
      if (!category) return <span className="text-muted-foreground">-</span>;
      return (
        <div className="flex items-center gap-2">
          {category.color && (
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: category.color }}
            />
          )}
          <span>{category.display_name}</span>
        </div>
      );

    case 'priority':
      return <PriorityBadge priority={value as any} />;

    case 'number':
      return <span>{value || 0}</span>;

    case 'date':
      return <span>{value ? new Date(value).toLocaleDateString('he-IL') : '-'}</span>;

    default:
      return (
        <div {...commonProps}>
          <span className="text-sm">{value || '-'}</span>
        </div>
      );
  }
};
