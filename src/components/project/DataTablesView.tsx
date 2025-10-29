import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Database, Upload, Download, Trash2, FileSpreadsheet, ArrowRight, Plus, Edit } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { QuickCategoryAdd } from './QuickCategoryAdd';

interface DataTablesViewProps {
  projectId: string;
  onConvertToSpreadsheet?: (data: DataTable) => void;
  onOpenCategoryManagement?: () => void;
}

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

interface ConversionMapping {
  nameColumn: string;
  descriptionColumn: string;
  categoryColumn: string;
}

export const DataTablesView = ({ projectId, onConvertToSpreadsheet, onOpenCategoryManagement }: DataTablesViewProps) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [uploadingFile, setUploadingFile] = useState(false);
  const [conversionDialogOpen, setConversionDialogOpen] = useState(false);
  const [selectedTableForConversion, setSelectedTableForConversion] = useState<DataTable | null>(null);
  const [conversionMapping, setConversionMapping] = useState<ConversionMapping>({
    nameColumn: '',
    descriptionColumn: '',
    categoryColumn: '',
  });

  const { data: dataTables, isLoading } = useQuery({
    queryKey: ['project-data-tables', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('project_data_tables')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as unknown as DataTable[];
    },
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .order('order_index', { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const deleteTableMutation = useMutation({
    mutationFn: async (tableId: string) => {
      const { error } = await supabase
        .from('project_data_tables')
        .delete()
        .eq('id', tableId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-data-tables', projectId] });
      toast({
        title: 'נמחק בהצלחה',
        description: 'הטבלה נמחקה מהמערכת',
      });
    },
  });

  const detectColumnType = (values: any[], columnName: string): 'text' | 'number' | 'date' | 'title' => {
    const sample = values.slice(0, 10).filter(v => v !== null && v !== undefined && v !== '');
    
    if (sample.length === 0) return 'text';

    // Check for title/name columns
    const lowerName = columnName.toLowerCase();
    if (lowerName.includes('משימה') || lowerName.includes('כותרת') || 
        lowerName.includes('שם') || lowerName.includes('name') || 
        lowerName.includes('title') || lowerName.includes('task')) {
      return 'title';
    }

    // Check if all are numbers
    const allNumbers = sample.every(v => !isNaN(Number(v)) && v !== '');
    if (allNumbers) return 'number';

    // Check if all are dates
    const allDates = sample.every(v => {
      const parsed = Date.parse(v);
      return !isNaN(parsed);
    });
    if (allDates) return 'date';

    return 'text';
  };

  const parseFileContent = async (file: File): Promise<{ columns: ColumnSchema[], rows: any[] } | null> => {
    const fileType = file.name.split('.').pop()?.toLowerCase();

    try {
      if (fileType === 'csv') {
        return new Promise((resolve) => {
          Papa.parse(file, {
            header: true,
            complete: (results) => {
              const columnNames = Object.keys(results.data[0] || {});
              const columns: ColumnSchema[] = columnNames.map(name => {
                const values = results.data.map((row: any) => row[name]);
                return {
                  name,
                  originalName: name,
                  type: detectColumnType(values, name),
                };
              });
              resolve({ columns, rows: results.data });
            },
            error: () => resolve(null),
          });
        });
      } else if (fileType === 'xlsx' || fileType === 'xls') {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        
        // Get the range of the worksheet
        const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
        
        // Read headers from first row
        const headers: string[] = [];
        for (let col = range.s.c; col <= range.e.c; col++) {
          const cellAddress = XLSX.utils.encode_cell({ r: range.s.r, c: col });
          const cell = worksheet[cellAddress];
          const headerValue = cell ? String(cell.v || '').trim() : '';
          
          // Skip empty columns
          if (headerValue) {
            headers.push(headerValue);
          }
        }
        
        // Parse data using the filtered headers
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: headers });
        
        if (jsonData.length > 0 && headers.length > 0) {
          const columns: ColumnSchema[] = headers.map(name => {
            const values = jsonData.map((row: any) => row[name]);
            return {
              name,
              originalName: name,
              type: detectColumnType(values, name),
            };
          });
          return { columns, rows: jsonData };
        }
      } else if (fileType === 'docx') {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        const lines = result.value.split('\n').filter(line => line.trim());
        
        // Try to detect if first line is headers
        const hasHeaders = lines.length > 1;
        const headers = hasHeaders ? lines[0].split('\t') : ['עמודה 1'];
        const dataLines = hasHeaders ? lines.slice(1) : lines;
        
        const rows = dataLines.map(line => {
          const values = line.split('\t');
          const row: any = {};
          headers.forEach((header, index) => {
            row[header] = values[index] || '';
          });
          return row;
        });

        const columns: ColumnSchema[] = headers.map(name => {
          const values = rows.map((row: any) => row[name]);
          return {
            name,
            originalName: name,
            type: detectColumnType(values, name),
          };
        });

        return { columns, rows };
      }
    } catch (error) {
      console.error('Error parsing file:', error);
      return null;
    }

    return null;
  };

  const handleFileUpload = async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file || !user) return;

    setUploadingFile(true);

    try {
      const parsed = await parseFileContent(file);
      if (!parsed) {
        throw new Error('לא ניתן לפרסר את הקובץ');
      }

      const { columns, rows } = parsed;

      const { error } = await supabase
        .from('project_data_tables')
        .insert({
          project_id: projectId,
          table_name: file.name.replace(/\.[^/.]+$/, ''),
          original_filename: file.name,
          columns_schema: columns as any,
          data: rows as any,
          created_by: user.id,
        });

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['project-data-tables', projectId] });
      
      toast({
        title: 'הועלה בהצלחה',
        description: `הטבלה "${file.name}" נוספה למערכת`,
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: 'שגיאה',
        description: 'לא ניתן להעלות את הקובץ',
        variant: 'destructive',
      });
    } finally {
      setUploadingFile(false);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: handleFileUpload,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    },
    multiple: false,
  });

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

  const handleExportTable = (table: DataTable) => {
    const headers = table.columns_schema.map(col => col.name);
    const rows = table.data.map(row => 
      table.columns_schema.map(col => row[col.name] || '')
    );

    const csv = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
    
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${table.table_name}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();

    toast({
      title: 'יוצא בהצלחה',
      description: 'הטבלה הורדה כקובץ CSV',
    });
  };

  const handleConvertToTasks = async () => {
    if (!selectedTableForConversion || !user) return;

    const { nameColumn, descriptionColumn, categoryColumn } = conversionMapping;

    if (!nameColumn) {
      toast({
        title: 'שגיאה',
        description: 'יש לבחור עמודת שם משימה',
        variant: 'destructive',
      });
      return;
    }

    try {
      // Handle category creation based on column
      const tasksGroupedByCategory: { [key: string]: any[] } = {};
      
      if (categoryColumn && categoryColumn !== "none") {
        // Group tasks by category value
        selectedTableForConversion.data.forEach((row, index) => {
          const categoryValue = String(row[categoryColumn] || 'ללא קטגוריה').trim();
          if (!tasksGroupedByCategory[categoryValue]) {
            tasksGroupedByCategory[categoryValue] = [];
          }
          tasksGroupedByCategory[categoryValue].push({ row, index });
        });
      } else {
        // All tasks go to default category
        tasksGroupedByCategory['default'] = selectedTableForConversion.data.map((row, index) => ({ row, index }));
      }

      let totalTasksCreated = 0;

      // Create categories and tasks
      for (const [categoryValue, taskRows] of Object.entries(tasksGroupedByCategory)) {
        let categoryId: string;
        
        if (categoryValue === 'default') {
          // Use first category or create "imported" category
          if (categories && categories.length > 0) {
            categoryId = categories[0].id;
          } else {
            const { data: newCategory, error: catError } = await supabase
              .from('categories')
              .insert({
                name: 'imported',
                display_name: 'מיובא',
                order_index: 0,
              })
              .select()
              .single();
            
            if (catError) throw catError;
            categoryId = newCategory.id;
          }
        } else {
          // Check if category exists
          const existingCategory = categories?.find(c => 
            c.name === categoryValue || c.display_name === categoryValue
          );
          
          if (existingCategory) {
            categoryId = existingCategory.id;
          } else {
            // Create new category
            const { data: newCategory, error: catError } = await supabase
              .from('categories')
              .insert({
                name: categoryValue.toLowerCase().replace(/\s+/g, '_'),
                display_name: categoryValue,
                order_index: categories?.length || 0,
              })
              .select()
              .single();
            
            if (catError) throw catError;
            categoryId = newCategory.id;
          }
        }

        // Create tasks for this category
        const tasksToInsert = taskRows.map(({ row, index }) => ({
          category_id: categoryId,
          name: row[nameColumn] || `משימה ${index + 1}`,
          description: (descriptionColumn && descriptionColumn !== "none") ? row[descriptionColumn] : null,
          order_index: index,
          is_required: false,
        }));

        const { data: createdTasks, error: tasksError } = await supabase
          .from('tasks')
          .insert(tasksToInsert)
          .select();

        if (tasksError) throw tasksError;

        totalTasksCreated += createdTasks.length;

        // Create project_tasks
        const projectTasksToInsert = createdTasks.map(task => ({
          project_id: projectId,
          task_id: task.id,
          completed: false,
          status: 'pending',
        }));

        const { error: ptError } = await supabase
          .from('project_tasks')
          .insert(projectTasksToInsert);

        if (ptError) throw ptError;
      }

      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['project-tasks', projectId] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });

      toast({
        title: 'הומר בהצלחה',
        description: `${totalTasksCreated} משימות נוצרו מהטבלה`,
      });

      setConversionDialogOpen(false);
      setSelectedTableForConversion(null);
      setConversionMapping({ nameColumn: '', descriptionColumn: '', categoryColumn: '' });
    } catch (error) {
      console.error('Error converting to tasks:', error);
      toast({
        title: 'שגיאה',
        description: 'לא ניתן להמיר למשימות',
        variant: 'destructive',
      });
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">טוען טבלאות...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-row-reverse gap-2 items-center">
        <QuickCategoryAdd projectId={projectId} />
        <Button 
          variant="ghost" 
          size="sm" 
          className="h-8 px-2" 
          title="עריכה"
          onClick={onOpenCategoryManagement}
        >
          <Edit className="h-3.5 w-3.5" />
        </Button>
      </div>
      
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            ייבוא טבלאות ונתונים
          </CardTitle>
          <CardDescription>
            העלה קבצי Excel, CSV או Word והמערכת תזהה אוטומטית את סוג כל עמודה
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            {uploadingFile ? (
              <p className="text-sm">מעלה קובץ...</p>
            ) : isDragActive ? (
              <p className="text-sm">שחרר לייבוא...</p>
            ) : (
              <>
                <p className="text-sm mb-2">גרור קובץ לכאן או לחץ לבחירה</p>
                <p className="text-xs text-muted-foreground">
                  נתמך: Excel (.xlsx, .xls), CSV, Word (.docx)
                </p>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {dataTables && dataTables.length > 0 && (
        <div className="space-y-4">
          {dataTables.map((table) => (
            <Card key={table.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <FileSpreadsheet className="h-5 w-5" />
                      {table.table_name}
                    </CardTitle>
                    <CardDescription>
                      {table.original_filename} • {table.data.length} שורות • {table.columns_schema.length} עמודות
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    {onConvertToSpreadsheet && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onConvertToSpreadsheet(table)}
                      >
                        <FileSpreadsheet className="h-4 w-4 ml-1" />
                        המר לטבלה מתקדמת
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedTableForConversion(table);
                        setConversionDialogOpen(true);
                      }}
                    >
                      <ArrowRight className="h-4 w-4 ml-1" />
                      המר למשימות
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleExportTable(table)}
                    >
                      <Download className="h-4 w-4 ml-1" />
                      ייצא
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteTableMutation.mutate(table.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-4 flex flex-wrap gap-2">
                  {table.columns_schema.map((col, idx) => (
                    <Badge key={idx} variant="secondary">
                      {getColumnTypeIcon(col.type)} {col.name} ({getColumnTypeName(col.type)})
                    </Badge>
                  ))}
                </div>
                <div className="border rounded-lg overflow-auto max-h-96">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {table.columns_schema.map((col, idx) => (
                          <TableHead key={idx}>{col.name}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {table.data.slice(0, 10).map((row, rowIdx) => (
                        <TableRow key={rowIdx}>
                          {table.columns_schema.map((col, colIdx) => (
                            <TableCell key={colIdx}>{row[col.name]}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                {table.data.length > 10 && (
                  <p className="text-sm text-muted-foreground mt-2">
                    מציג 10 שורות מתוך {table.data.length}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={conversionDialogOpen} onOpenChange={setConversionDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>המרה למשימות</DialogTitle>
            <DialogDescription>
              בחר איזו עמודה תתאים לכל שדה במשימה
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedTableForConversion && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="name-column">עמודת שם משימה *</Label>
                  <Select
                    value={conversionMapping.nameColumn}
                    onValueChange={(value) =>
                      setConversionMapping({ ...conversionMapping, nameColumn: value })
                    }
                  >
                    <SelectTrigger id="name-column">
                      <SelectValue placeholder="בחר עמודה" />
                    </SelectTrigger>
                    <SelectContent>
                      {selectedTableForConversion.columns_schema.map((col) => (
                        <SelectItem key={col.name} value={col.name}>
                          {getColumnTypeIcon(col.type)} {col.originalName || col.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description-column">עמודת תיאור (אופציונלי)</Label>
                  <Select
                    value={conversionMapping.descriptionColumn}
                    onValueChange={(value) =>
                      setConversionMapping({ ...conversionMapping, descriptionColumn: value })
                    }
                  >
                    <SelectTrigger id="description-column">
                      <SelectValue placeholder="בחר עמודה או דלג" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">ללא</SelectItem>
                      {selectedTableForConversion.columns_schema.map((col) => (
                        <SelectItem key={col.name} value={col.name}>
                          {getColumnTypeIcon(col.type)} {col.originalName || col.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                 <div className="space-y-2">
                   <Label htmlFor="category-column">עמודת קטגוריה (אופציונלי)</Label>
                   <Select
                     value={conversionMapping.categoryColumn}
                     onValueChange={(value) =>
                       setConversionMapping({ ...conversionMapping, categoryColumn: value })
                     }
                   >
                     <SelectTrigger id="category-column">
                       <SelectValue placeholder="בחר עמודה או דלג" />
                     </SelectTrigger>
                     <SelectContent>
                       <SelectItem value="none">ללא - השתמש בקטגוריה ראשית</SelectItem>
                       {selectedTableForConversion.columns_schema.map((col) => (
                         <SelectItem key={col.name} value={col.name}>
                           {getColumnTypeIcon(col.type)} {col.originalName || col.name}
                         </SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                   <p className="text-xs text-muted-foreground">
                     כל ערך שונה בעמודה זו ייצור קטגוריה נפרדת
                   </p>
                 </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setConversionDialogOpen(false)}>
                    ביטול
                  </Button>
                  <Button onClick={handleConvertToTasks}>
                    <Plus className="h-4 w-4 ml-1" />
                    צור משימות
                  </Button>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};