import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Search, Download, SortAsc, SortDesc } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useToast } from '@/hooks/use-toast';

interface ColumnSchema {
  name: string;
  type: 'text' | 'number' | 'date' | 'title';
  originalName: string;
}

interface DataTable {
  id: string;
  table_name: string;
  original_filename: string;
  columns_schema: ColumnSchema[];
  data: any[];
  created_at: string;
}

interface AdvancedTableViewProps {
  table: DataTable;
  onBack: () => void;
}

type SortConfig = {
  column: string;
  direction: 'asc' | 'desc';
} | null;

export const AdvancedTableView = ({ table, onBack }: AdvancedTableViewProps) => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);
  const [editingCell, setEditingCell] = useState<{ row: number; col: string } | null>(null);
  const [tableData, setTableData] = useState(table.data);

  const getColumnTypeIcon = (type: string) => {
    switch (type) {
      case 'number': return '🔢';
      case 'date': return '📅';
      case 'title': return '📝';
      default: return '📄';
    }
  };

  const getColumnTypeName = (type: string) => {
    switch (type) {
      case 'number': return 'מספר';
      case 'date': return 'תאריך';
      case 'title': return 'כותרת';
      default: return 'טקסט';
    }
  };

  const handleSort = (columnName: string) => {
    let direction: 'asc' | 'desc' = 'asc';
    
    if (sortConfig?.column === columnName && sortConfig.direction === 'asc') {
      direction = 'desc';
    }

    setSortConfig({ column: columnName, direction });

    const sorted = [...tableData].sort((a, b) => {
      const aVal = a[columnName];
      const bVal = b[columnName];

      if (aVal === bVal) return 0;
      
      if (direction === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

    setTableData(sorted);
  };

  const handleCellEdit = (rowIndex: number, columnName: string, value: string) => {
    const newData = [...tableData];
    newData[rowIndex][columnName] = value;
    setTableData(newData);
    setEditingCell(null);
  };

  const handleExportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(tableData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'נתונים');
    XLSX.writeFile(wb, `${table.table_name}_${new Date().toISOString().split('T')[0]}.xlsx`);
    
    toast({
      title: 'יוצא בהצלחה',
      description: 'הטבלה הורדה כקובץ Excel',
    });
  };

  const filteredData = tableData.filter(row => {
    if (!searchTerm) return true;
    return Object.values(row).some(val => 
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="icon"
                onClick={onBack}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <CardTitle>{table.table_name}</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {table.original_filename} • {filteredData.length} שורות
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportToExcel}
              >
                <Download className="h-4 w-4 ml-1" />
                ייצא ל-Excel
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="חיפוש בטבלה..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pr-10"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {table.columns_schema.map((col, idx) => (
              <Badge key={idx} variant="secondary">
                {getColumnTypeIcon(col.type)} {col.originalName || col.name} ({getColumnTypeName(col.type)})
              </Badge>
            ))}
          </div>

          <div className="border rounded-lg overflow-auto" style={{ maxHeight: 'calc(100vh - 400px)' }}>
            <Table>
              <TableHeader className="sticky top-0 bg-background z-10">
                <TableRow>
                  <TableHead className="w-12 text-center">#</TableHead>
                  {table.columns_schema.map((col, idx) => (
                    <TableHead 
                      key={idx}
                      className="cursor-pointer hover:bg-accent/50"
                      onClick={() => handleSort(col.name)}
                    >
                      <div className="flex items-center gap-2">
                        <span>{col.originalName || col.name}</span>
                        {sortConfig?.column === col.name && (
                          sortConfig.direction === 'asc' ? 
                            <SortAsc className="h-3 w-3" /> : 
                            <SortDesc className="h-3 w-3" />
                        )}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.map((row, rowIdx) => (
                  <TableRow key={rowIdx}>
                    <TableCell className="text-center text-muted-foreground">
                      {rowIdx + 1}
                    </TableCell>
                    {table.columns_schema.map((col, colIdx) => (
                      <TableCell 
                        key={colIdx}
                        onDoubleClick={() => setEditingCell({ row: rowIdx, col: col.name })}
                        className="cursor-pointer hover:bg-accent/30"
                      >
                        {editingCell?.row === rowIdx && editingCell?.col === col.name ? (
                          <Input
                            defaultValue={row[col.name]}
                            onBlur={(e) => handleCellEdit(rowIdx, col.name, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                handleCellEdit(rowIdx, col.name, e.currentTarget.value);
                              } else if (e.key === 'Escape') {
                                setEditingCell(null);
                              }
                            }}
                            autoFocus
                            className="h-8"
                          />
                        ) : (
                          row[col.name]
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredData.length === 0 && searchTerm && (
            <p className="text-center text-muted-foreground py-8">
              לא נמצאו תוצאות עבור "{searchTerm}"
            </p>
          )}

          <div className="flex justify-between items-center text-sm text-muted-foreground">
            <span>סה"כ {filteredData.length} שורות</span>
            <span>לחץ פעמיים על תא לעריכה</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
