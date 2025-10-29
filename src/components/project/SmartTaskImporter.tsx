import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Upload, Loader2, CheckCircle2, FileText, Plus, Grid2x2, Grid3x3, LayoutGrid, List, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface SmartTaskImporterProps {
  projectId: string;
  onImportComplete: () => void;
}

interface ExtractedCategory {
  name: string;
  display_name: string;
  color: string;
}

interface ExtractedTask {
  name: string;
  description?: string;
  priority: string;
  category_name: string;
  estimated_hours?: number;
  is_required?: boolean;
  order_index?: number;
}

export const SmartTaskImporter = ({ projectId, onImportComplete }: SmartTaskImporterProps) => {
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [useAI, setUseAI] = useState(true);
  const [analysisResult, setAnalysisResult] = useState<{
    categories: ExtractedCategory[];
    tasks: ExtractedTask[];
  } | null>(null);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [selectedTasks, setSelectedTasks] = useState<Set<number>>(new Set());
  const [viewMode, setViewMode] = useState<'list' | 'grid-2' | 'grid-3' | 'grid-4'>('list');
  
  // Manual creation states
  const [newCategory, setNewCategory] = useState({ name: '', display_name: '', color: '#3B82F6' });
  const [newTask, setNewTask] = useState<Partial<ExtractedTask>>({
    name: '',
    description: '',
    priority: 'medium',
    category_name: '',
    estimated_hours: 0,
    is_required: false
  });

  const addManualCategory = () => {
    if (!newCategory.name || !newCategory.display_name) {
      toast({
        title: "שגיאה",
        description: "אנא מלא את כל השדות הנדרשים",
        variant: "destructive",
      });
      return;
    }

    const result = analysisResult || { categories: [], tasks: [] };
    result.categories.push({ ...newCategory });
    setAnalysisResult({ ...result });
    setSelectedCategories(new Set([...selectedCategories, newCategory.name]));
    setNewCategory({ name: '', display_name: '', color: '#3B82F6' });
    
    toast({
      title: "קטגוריה נוספה",
      description: `${newCategory.display_name} נוספה בהצלחה`,
    });
  };

  const addManualTask = () => {
    if (!newTask.name || !newTask.category_name) {
      toast({
        title: "שגיאה",
        description: "אנא מלא שם משימה וקטגוריה",
        variant: "destructive",
      });
      return;
    }

    const result = analysisResult || { categories: [], tasks: [] };
    result.tasks.push(newTask as ExtractedTask);
    setAnalysisResult({ ...result });
    setSelectedTasks(new Set([...selectedTasks, result.tasks.length - 1]));
    setNewTask({
      name: '',
      description: '',
      priority: 'medium',
      category_name: '',
      estimated_hours: 0,
      is_required: false
    });
    
    toast({
      title: "משימה נוספה",
      description: `${newTask.name} נוספה בהצלחה`,
    });
  };

  const removeCategory = (categoryName: string) => {
    if (!analysisResult) return;
    const filtered = analysisResult.categories.filter(c => c.name !== categoryName);
    setAnalysisResult({ ...analysisResult, categories: filtered });
    const newSelected = new Set(selectedCategories);
    newSelected.delete(categoryName);
    setSelectedCategories(newSelected);
  };

  const removeTask = (taskIndex: number) => {
    if (!analysisResult) return;
    const filtered = analysisResult.tasks.filter((_, idx) => idx !== taskIndex);
    setAnalysisResult({ ...analysisResult, tasks: filtered });
    const newSelected = new Set(selectedTasks);
    newSelected.delete(taskIndex);
    setSelectedTasks(newSelected);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const validTypes = [
      'application/json',
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    ];

    if (!validTypes.includes(file.type) && !file.name.match(/\.(json|csv|xlsx|xls|docx|doc)$/i)) {
      toast({
        title: "סוג קובץ לא נתמך",
        description: "אנא בחר קובץ JSON, CSV, Excel או Word",
        variant: "destructive",
      });
      return;
    }

    setSelectedFile(file);
    setAnalysisResult(null);
  };

  const parseFileToTasksManually = async (file: File): Promise<{ categories: ExtractedCategory[], tasks: ExtractedTask[] } | null> => {
    const fileType = file.name.split('.').pop()?.toLowerCase();
    const Papa = (await import('papaparse')).default;

    try {
      if (fileType === 'json') {
        const text = await file.text();
        const parsed = JSON.parse(text);
        return parsed;
      } else if (fileType === 'csv') {
        return new Promise((resolve) => {
          Papa.parse(file, {
            header: true,
            complete: (results: any) => {
              const rows = results.data as any[];
              const categories = new Set<string>();
              const tasks: ExtractedTask[] = [];

              rows.forEach((row: any, index: number) => {
                const taskName = row['משימה'] || row['task'] || row['name'] || row[Object.keys(row)[0]];
                const category = row['קטגוריה'] || row['category'] || 'כללי';
                const description = row['תיאור'] || row['description'] || '';
                const priority = row['עדיפות'] || row['priority'] || 'medium';

                if (taskName) {
                  categories.add(category);
                  tasks.push({
                    name: taskName,
                    description,
                    category_name: category,
                    priority: priority as any,
                    order_index: index,
                  });
                }
              });

              const categoriesArray: ExtractedCategory[] = Array.from(categories).map(cat => ({
                name: cat.toLowerCase().replace(/\s+/g, '_'),
                display_name: cat,
                color: cat === 'כללי' ? '#6B7280' : '#3B82F6',
              }));

              resolve({ categories: categoriesArray, tasks });
            },
            error: () => resolve(null),
          });
        });
      } else if (fileType === 'xlsx' || fileType === 'xls') {
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);

        const categories = new Set<string>();
        const tasks: ExtractedTask[] = [];

        jsonData.forEach((row: any, index) => {
          const taskName = row['משימה'] || row['task'] || row['name'] || row[Object.keys(row)[0]];
          const category = row['קטגוריה'] || row['category'] || 'כללי';
          const description = row['תיאור'] || row['description'] || '';
          const priority = row['עדיפות'] || row['priority'] || 'medium';

          if (taskName) {
            categories.add(category);
            tasks.push({
              name: taskName,
              description,
              category_name: category,
              priority: priority as any,
              order_index: index,
            });
          }
        });

        const categoriesArray: ExtractedCategory[] = Array.from(categories).map(cat => ({
          name: cat.toLowerCase().replace(/\s+/g, '_'),
          display_name: cat,
          color: cat === 'כללי' ? '#6B7280' : '#3B82F6',
        }));

        return { categories: categoriesArray, tasks };
      } else if (fileType === 'docx') {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        const lines = result.value.split('\n').filter(line => line.trim());

        const tasks: ExtractedTask[] = [];
        const categories = new Set<string>();
        let currentCategory = 'כללי';

        lines.forEach((line, index) => {
          const trimmed = line.trim();
          
          if (trimmed.length > 0) {
            if (trimmed === trimmed.toUpperCase() && trimmed.length > 3) {
              currentCategory = trimmed;
              categories.add(currentCategory);
            } else if (/^\d+[\.\)]/.test(trimmed)) {
              const taskName = trimmed.replace(/^\d+[\.\)]\s*/, '');
              categories.add(currentCategory);
              tasks.push({
                name: taskName,
                description: '',
                category_name: currentCategory,
                priority: 'medium',
                order_index: index,
              });
            } else if (trimmed.startsWith('-') || trimmed.startsWith('•')) {
              const taskName = trimmed.replace(/^[-•]\s*/, '');
              categories.add(currentCategory);
              tasks.push({
                name: taskName,
                description: '',
                category_name: currentCategory,
                priority: 'medium',
                order_index: index,
              });
            } else if (trimmed.length > 5) {
              categories.add(currentCategory);
              tasks.push({
                name: trimmed,
                description: '',
                category_name: currentCategory,
                priority: 'medium',
                order_index: index,
              });
            }
          }
        });

        const categoriesArray: ExtractedCategory[] = Array.from(categories).map(cat => ({
          name: cat.toLowerCase().replace(/\s+/g, '_'),
          display_name: cat,
          color: cat === 'כללי' ? '#6B7280' : '#3B82F6',
        }));

        return { categories: categoriesArray, tasks };
      }
    } catch (error) {
      console.error('Error parsing file manually:', error);
      return null;
    }

    return null;
  };

  const parseFileContent = async (file: File): Promise<string> => {
    // For Word documents, use mammoth to extract text
    if (file.name.match(/\.(docx)$/i)) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = async (e) => {
          try {
            const arrayBuffer = e.target?.result as ArrayBuffer;
            const result = await mammoth.extractRawText({ arrayBuffer });
            console.log('Extracted text from Word:', result.value);
            resolve(result.value);
          } catch (error) {
            console.error('Error parsing Word file:', error);
            reject(error);
          }
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsArrayBuffer(file);
      });
    }
    
    // For .doc files (old format), read as text (limited support)
    if (file.name.match(/\.(doc)$/i)) {
      toast({
        title: "פורמט ישן",
        description: "קבצי .doc ישנים עשויים שלא להיקרא נכון. אנא שמור כ-.docx",
        variant: "default",
      });
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const content = e.target?.result;
          resolve(typeof content === 'string' ? content : '');
        };
        reader.readAsText(file);
      });
    }

    // For other file types
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = async (e) => {
        try {
          const content = e.target?.result;
          
          if (file.name.endsWith('.json')) {
            resolve(typeof content === 'string' ? content : JSON.stringify(content));
          } else if (file.name.endsWith('.csv')) {
            resolve(typeof content === 'string' ? content : '');
          } else if (file.name.match(/\.(xlsx|xls)$/i)) {
            const data = new Uint8Array(content as ArrayBuffer);
            const workbook = XLSX.read(data, { type: 'array' });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const jsonData = XLSX.utils.sheet_to_json(firstSheet);
            resolve(JSON.stringify(jsonData, null, 2));
          } else {
            reject(new Error('Unsupported file type'));
          }
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => reject(new Error('Failed to read file'));

      if (file.name.match(/\.(xlsx|xls)$/i)) {
        reader.readAsArrayBuffer(file);
      } else {
        reader.readAsText(file);
      }
    });
  };

  const analyzeFile = async () => {
    if (!selectedFile) return;

    setIsAnalyzing(true);
    try {
      const fileContent = await parseFileContent(selectedFile);
      
      console.log('File content length:', fileContent.length);
      console.log('File content preview:', fileContent.substring(0, 500));
      
      if (useAI) {
        // ניתוח עם AI - תומך בכל הפורמטים
        const { data, error } = await supabase.functions.invoke('analyze-tasks-file', {
          body: { 
            fileContent,
            fileType: selectedFile.type,
            fileName: selectedFile.name
          }
        });

        if (error) throw error;

        // אם אין קטגוריות אבל יש משימות, צור קטגוריות מהמשימות
        if (data.categories.length === 0 && data.tasks.length > 0) {
          const uniqueCategories = new Set(data.tasks.map(t => t.category_name));
          data.categories = Array.from(uniqueCategories).map(catName => ({
            name: catName,
            display_name: catName === 'general' ? 'כללי' : catName,
            color: catName === 'general' ? '#6B7280' : '#3B82F6'
          }));
        }

        setAnalysisResult(data);
        // בחר הכל כברירת מחדל
        setSelectedCategories(new Set(data.categories.map(c => c.name)));
        setSelectedTasks(new Set(data.tasks.map((_, idx) => idx)));
        
        toast({
          title: "ניתוח הושלם בהצלחה",
          description: `זוהו ${data.categories.length} קטגוריות ו-${data.tasks.length} משימות`,
        });
      } else {
        // Parse directly from file content (all formats)
        try {
          const parsed = await parseFileToTasksManually(selectedFile);
          
          if (!parsed) {
            throw new Error('לא ניתן לפרסר את הקובץ');
          }

          const result = {
            categories: parsed.categories || [],
            tasks: parsed.tasks || []
          };
          
          setAnalysisResult(result);
          setSelectedCategories(new Set(result.categories.map(c => c.name)));
          setSelectedTasks(new Set(result.tasks.map((_, idx) => idx)));
          
          toast({
            title: "ייבוא הושלם",
            description: `נמצאו ${result.categories.length} קטגוריות ו-${result.tasks.length} משימות`,
          });
        } catch (error) {
          console.error('Error parsing file:', error);
          toast({
            title: "שגיאה",
            description: error instanceof Error ? error.message : "לא ניתן לפרסר את הקובץ",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      console.error('Error analyzing file:', error);
      toast({
        title: "שגיאה בניתוח הקובץ",
        description: error.message || "אנא נסה שוב",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const importTasks = async () => {
    if (!analysisResult) return;

    setIsAnalyzing(true);
    try {
      // סנן רק קטגוריות ומשימות שנבחרו
      const selectedCats = analysisResult.categories.filter(c => selectedCategories.has(c.name));
      const selectedTasksList = analysisResult.tasks.filter((_, idx) => selectedTasks.has(idx));
      
      // Create categories
      const categoryMap = new Map<string, string>();
      
      for (const cat of selectedCats) {
        // Check if category exists
        const { data: existingCat } = await supabase
          .from('categories')
          .select('id, name')
          .eq('name', cat.name)
          .maybeSingle();

        if (existingCat) {
          categoryMap.set(cat.name, existingCat.id);
        } else {
          // Create new category
          const { data: newCat, error: catError } = await supabase
            .from('categories')
            .insert({
              name: cat.name,
              display_name: cat.display_name,
              color: cat.color,
              order_index: analysisResult.categories.indexOf(cat)
            })
            .select('id')
            .single();

          if (catError) throw catError;
          categoryMap.set(cat.name, newCat.id);
        }
      }

      // Create tasks
      for (const task of selectedTasksList) {
        const categoryId = categoryMap.get(task.category_name);
        if (!categoryId) continue;

        // Create task in tasks table
        const { data: newTask, error: taskError } = await supabase
          .from('tasks')
          .insert({
            name: task.name,
            description: task.description,
            priority: task.priority,
            category_id: categoryId,
            estimated_hours: task.estimated_hours,
            is_required: task.is_required ?? false,
            order_index: analysisResult.tasks.indexOf(task)
          })
          .select('id')
          .single();

        if (taskError) throw taskError;

        // Add task to project
        const { error: projectTaskError } = await supabase
          .from('project_tasks')
          .insert({
            project_id: projectId,
            task_id: newTask.id,
            completed: false,
            progress: 0
          });

        if (projectTaskError) throw projectTaskError;
      }

      toast({
        title: "ייבוא הושלם בהצלחה",
        description: `${selectedTasksList.length} משימות יובאו לפרויקט`,
      });

      setSelectedFile(null);
      setAnalysisResult(null);
      onImportComplete();
    } catch (error) {
      console.error('Error importing tasks:', error);
      toast({
        title: "שגיאה בייבוא משימות",
        description: error.message || "אנא נסה שוב",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getGridClass = () => {
    switch (viewMode) {
      case 'grid-2': return 'grid grid-cols-2 gap-2';
      case 'grid-3': return 'grid grid-cols-3 gap-2';
      case 'grid-4': return 'grid grid-cols-4 gap-2';
      default: return 'space-y-2';
    }
  };

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <FileText className="h-5 w-5" />
        ייבוא ויצירת משימות
      </h3>
      
      <Tabs defaultValue="import" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="import">ייבוא מקובץ</TabsTrigger>
          <TabsTrigger value="manual">יצירה ידנית</TabsTrigger>
        </TabsList>
        
        <TabsContent value="import" className="space-y-4">
        <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-lg">
          <input
            type="checkbox"
            id="useAI"
            checked={useAI}
            onChange={(e) => setUseAI(e.target.checked)}
            className="h-4 w-4"
          />
          <label htmlFor="useAI" className="text-sm cursor-pointer">
            השתמש בניתוח חכם עם AI (מומלץ)
          </label>
        </div>
        
        <div className="flex items-center gap-4">
          <label className="flex-1">
            <input
              type="file"
              accept=".json,.csv,.xlsx,.xls,.docx,.doc"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => document.querySelector<HTMLInputElement>('input[type="file"]')?.click()}
            >
              <Upload className="ml-2 h-4 w-4" />
              {selectedFile ? selectedFile.name : 'בחר קובץ'}
            </Button>
          </label>

          <Button
            onClick={analyzeFile}
            disabled={!selectedFile || isAnalyzing}
            className="min-w-[120px]"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                {useAI ? 'מנתח...' : 'קורא...'}
              </>
            ) : (
              useAI ? 'נתח קובץ' : 'קרא קובץ'
            )}
          </Button>
        </div>

        </TabsContent>
        
        <TabsContent value="manual" className="space-y-4">
          <div className="space-y-4">
            <div className="border rounded-lg p-4 space-y-3">
              <h4 className="font-semibold">הוסף קטגוריה חדשה</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Input
                  placeholder="שם באנגלית (planning)"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                />
                <Input
                  placeholder="שם להצגה (תכנון)"
                  value={newCategory.display_name}
                  onChange={(e) => setNewCategory({ ...newCategory, display_name: e.target.value })}
                />
                <div className="flex gap-2">
                  <Input
                    type="color"
                    value={newCategory.color}
                    onChange={(e) => setNewCategory({ ...newCategory, color: e.target.value })}
                    className="w-20"
                  />
                  <Button onClick={addManualCategory} className="flex-1">
                    <Plus className="ml-2 h-4 w-4" />
                    הוסף
                  </Button>
                </div>
              </div>
            </div>

            <div className="border rounded-lg p-4 space-y-3">
              <h4 className="font-semibold">הוסף משימה חדשה</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                  placeholder="שם המשימה"
                  value={newTask.name}
                  onChange={(e) => setNewTask({ ...newTask, name: e.target.value })}
                />
                <Select
                  value={newTask.category_name}
                  onValueChange={(value) => setNewTask({ ...newTask, category_name: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="בחר קטגוריה" />
                  </SelectTrigger>
                  <SelectContent>
                    {analysisResult?.categories.map((cat) => (
                      <SelectItem key={cat.name} value={cat.name}>
                        {cat.display_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Textarea
                  placeholder="תיאור (אופציונלי)"
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="md:col-span-2"
                />
                <Select
                  value={newTask.priority}
                  onValueChange={(value: 'low' | 'medium' | 'high') => setNewTask({ ...newTask, priority: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">נמוכה</SelectItem>
                    <SelectItem value="medium">בינונית</SelectItem>
                    <SelectItem value="high">גבוהה</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  placeholder="שעות משוערות"
                  value={newTask.estimated_hours || ''}
                  onChange={(e) => setNewTask({ ...newTask, estimated_hours: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_required"
                  checked={newTask.is_required}
                  onChange={(e) => setNewTask({ ...newTask, is_required: e.target.checked })}
                  className="h-4 w-4"
                />
                <label htmlFor="is_required" className="text-sm">משימה נדרשת</label>
              </div>
              <Button onClick={addManualTask} className="w-full">
                <Plus className="ml-2 h-4 w-4" />
                הוסף משימה
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {analysisResult && (
        <div className="space-y-4 border-t pt-4 mt-4">
          <div className="bg-muted/50 p-4 rounded-lg space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold mb-2">סיכום:</h4>
                <div className="space-y-2 text-sm">
                  <p>✓ {analysisResult.categories.length} קטגוריות</p>
                  <p>✓ {analysisResult.tasks.length} משימות</p>
                </div>
              </div>
              <div className="flex gap-1">
                <Button
                  variant={viewMode === 'list' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  title="תצוגת רשימה"
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'grid-2' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid-2')}
                  title="רשת 2x2"
                >
                  <Grid2x2 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'grid-3' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid-3')}
                  title="רשת 3x3"
                >
                  <Grid3x3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === 'grid-4' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setViewMode('grid-4')}
                  title="רשת 4x4"
                >
                  <LayoutGrid className="h-4 w-4" />
                </Button>
              </div>
            </div>
              
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium">קטגוריות לייבוא:</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (selectedCategories.size === analysisResult.categories.length) {
                      setSelectedCategories(new Set());
                    } else {
                      setSelectedCategories(new Set(analysisResult.categories.map(c => c.name)));
                    }
                  }}
                >
                  {selectedCategories.size === analysisResult.categories.length ? 'בטל הכל' : 'בחר הכל'}
                </Button>
              </div>
              <div className={getGridClass()}>
                {analysisResult.categories.map((cat, idx) => (
                  <div
                    key={idx}
                    className="relative group"
                  >
                    <label
                      className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs cursor-pointer hover:opacity-80 transition-opacity"
                      style={{ 
                        backgroundColor: selectedCategories.has(cat.name) ? cat.color : '#e0e0e0',
                        color: selectedCategories.has(cat.name) ? '#fff' : '#666',
                        opacity: selectedCategories.has(cat.name) ? 1 : 0.5
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedCategories.has(cat.name)}
                        onChange={(e) => {
                          const newSelected = new Set(selectedCategories);
                          if (e.target.checked) {
                            newSelected.add(cat.name);
                          } else {
                            newSelected.delete(cat.name);
                          }
                          setSelectedCategories(newSelected);
                        }}
                        className="h-3 w-3"
                      />
                      <span className="flex-1">{cat.display_name}</span>
                    </label>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-1 left-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeCategory(cat.name)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="font-medium">משימות לייבוא:</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (selectedTasks.size === analysisResult.tasks.length) {
                      setSelectedTasks(new Set());
                    } else {
                      setSelectedTasks(new Set(analysisResult.tasks.map((_, idx) => idx)));
                    }
                  }}
                >
                  {selectedTasks.size === analysisResult.tasks.length ? 'בטל הכל' : 'בחר הכל'}
                </Button>
              </div>
              <div className={`max-h-96 overflow-y-auto border rounded-lg p-2 ${getGridClass()}`}>
                {analysisResult.tasks.map((task, idx) => (
                  <div key={idx} className="relative group">
                    <label
                      className={`flex items-start gap-3 p-3 rounded border cursor-pointer transition-all ${
                        selectedTasks.has(idx) ? 'bg-primary/5 border-primary/20' : 'bg-background hover:bg-muted/30'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedTasks.has(idx)}
                        onChange={(e) => {
                          const newSelected = new Set(selectedTasks);
                          if (e.target.checked) {
                            newSelected.add(idx);
                          } else {
                            newSelected.delete(idx);
                          }
                          setSelectedTasks(newSelected);
                        }}
                        className="h-4 w-4 mt-1 flex-shrink-0"
                      />
                      <div className="flex-1 text-sm min-w-0">
                        <div className="font-medium truncate">{task.name}</div>
                        {task.description && viewMode === 'list' && (
                          <div className="text-muted-foreground text-xs mt-1 line-clamp-2">{task.description}</div>
                        )}
                        <div className="flex items-center gap-1 mt-2 text-xs flex-wrap">
                          <span className="px-2 py-0.5 rounded bg-primary/10 text-primary truncate">
                            {task.category_name}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-muted whitespace-nowrap">
                            {task.priority === 'high' ? '🔴' : task.priority === 'medium' ? '🟡' : '🟢'}
                          </span>
                          {task.estimated_hours && viewMode === 'list' && (
                            <span className="text-muted-foreground whitespace-nowrap">
                              {task.estimated_hours}h
                            </span>
                          )}
                        </div>
                      </div>
                    </label>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-1 left-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => removeTask(idx)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                נבחרו {selectedTasks.size} מתוך {analysisResult.tasks.length} משימות
              </p>
            </div>

            <Button
              onClick={importTasks}
              disabled={isAnalyzing || selectedTasks.size === 0}
              className="w-full"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                  מייבא...
                </>
              ) : (
                <>
                  <CheckCircle2 className="ml-2 h-4 w-4" />
                  ייבא {selectedTasks.size} משימות לפרויקט
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};
