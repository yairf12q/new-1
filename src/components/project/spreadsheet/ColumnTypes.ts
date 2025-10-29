export type ColumnType = 'text' | 'checkbox' | 'toggle' | 'status' | 'category' | 'priority' | 'date' | 'number';

export interface CustomColumn {
  id: string;
  name: string;
  type: ColumnType;
  visible: boolean;
  order: number;
  options?: string[]; // For status, toggle etc
}

export const DEFAULT_COLUMNS: CustomColumn[] = [
  { id: 'drag', name: '', type: 'text', visible: true, order: 0 },
  { id: 'completed', name: '✓', type: 'checkbox', visible: true, order: 1 },
  { id: 'category', name: 'קטגוריה', type: 'category', visible: true, order: 2 },
  { id: 'name', name: 'משימה', type: 'text', visible: true, order: 3 },
  { id: 'description', name: 'תיאור', type: 'text', visible: true, order: 4 },
  { id: 'status', name: 'סטטוס', type: 'status', visible: true, order: 5, options: ['pending', 'in_progress', 'completed', 'blocked'] },
  { id: 'priority', name: 'עדיפות', type: 'priority', visible: true, order: 6, options: ['low', 'medium', 'high', 'urgent'] },
  { id: 'is_required', name: 'חובה', type: 'checkbox', visible: true, order: 7 },
  { id: 'notes', name: 'הערות', type: 'text', visible: true, order: 8 },
];

export const getColumnTypeLabel = (type: ColumnType): string => {
  switch (type) {
    case 'text': return 'טקסט';
    case 'checkbox': return 'סימון ✓/✗';
    case 'toggle': return 'מתג צבעוני';
    case 'status': return 'שלבי פעילות';
    case 'category': return 'קטגוריה';
    case 'priority': return 'עדיפות';
    case 'date': return 'תאריך';
    case 'number': return 'מספר';
    default: return type;
  }
};
