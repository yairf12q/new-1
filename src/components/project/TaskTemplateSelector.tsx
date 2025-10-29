import { useState } from 'react';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FileUp, Plus, Trash2, CheckCircle2, Circle, Grid2x2, Grid3x3, LayoutGrid, List } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface TaskTemplateOption {
  id: string;
  name: string;
  description: string;
}

const PREDEFINED_TEMPLATES: TaskTemplateOption[] = [
  { id: 'none', name: 'פרויקט ריק', description: 'התחל עם פרויקט ריק ללא משימות' },
  { id: 'permit', name: 'משימות להיתר', description: 'רשימת משימות סטנדרטית לקבלת היתר בנייה' },
  { id: 'taba', name: 'משימות לשינוי תבע', description: 'רשימת משימות לתהליך שינוי בתבע' },
  { id: 'execution', name: 'משימות לביצוע', description: 'רשימת משימות למעקב ביצוע עבודות' },
  { id: 'custom', name: 'רשימה מותאמת אישית', description: 'צור רשימה חדשה או ייבא מקובץ' },
];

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
}

interface TaskTemplateState {
  templateType: string;
  customTemplateName: string;
  importedTasks: any[];
  categories?: ExtractedCategory[];
  tasks?: ExtractedTask[];
  selectedCategories?: Set<string>;
  selectedTasks?: Set<number>;
}

interface TaskTemplateSelectorProps {
  value: TaskTemplateState;
  onChange: (value: TaskTemplateState) => void;
}

export const TaskTemplateSelector = ({ value, onChange }: TaskTemplateSelectorProps) => {
  const { toast } = useToast();
  const [isImporting, setIsImporting] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'grid-2' | 'grid-3' | 'grid-4'>('list');
  const [activeTab, setActiveTab] = useState('import');
  
  const [newCategory, setNewCategory] = useState<ExtractedCategory>({ 
    name: '', 
    display_name: '', 
    color: '#3B82F6' 
  });
  
  const [newTask, setNewTask] = useState<ExtractedTask>({
    name: '',
    description: '',
    priority: 'medium',
    category_name: '',
    estimated_hours: 0,
    is_required: false
  });

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      let tasks: ExtractedTask[] = [];
      let categories: ExtractedCategory[] = [];

      const lowerName = file.name.toLowerCase();

      if (lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls')) {
        const XLSX = await import('xlsx');
        const data = await file.arrayBuffer();
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.SheetNames[0];
        const sheet = workbook.Sheets[firstSheet];
        const rows: any[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        
        const uniqueCategories = new Set<string>();
        
        tasks = rows.map((row, index) => {
          const categoryName = row.category || row.קטגוריה || 'כללי';
          uniqueCategories.add(categoryName);
          
          return {
            name: row.name || row.שם || row.title || `משימה ${index + 1}`,
            description: row.description || row.תיאור || row.desc || '',
            priority: row.priority || row.עדיפות || 'medium',
            category_name: categoryName,
            estimated_hours: parseInt(row.estimated_hours || row.שעות || '0') || 0,
            is_required: row.is_required === true || row.חובה === 'כן'
          };
        });

        categories = Array.from(uniqueCategories).map((catName, index) => ({
          name: catName.toLowerCase().replace(/\s+/g, '_'),
          display_name: catName,
          color: `hsl(${(index * 360) / uniqueCategories.size}, 70%, 50%)`
        }));
      } else if (lowerName.endsWith('.csv')) {
        const lines = text.split('\n').filter(line => line.trim());
        const headers = lines[0].split(',').map(h => h.trim());
        const uniqueCategories = new Set<string>();
        
        tasks = lines.slice(1).map((line, index) => {
          const values = line.split(',').map(v => v.trim());
          const task: any = {};
          headers.forEach((header, i) => {
            task[header] = values[i] || '';
          });
          
          const categoryName = task.category || task.קטגוריה || 'כללי';
          uniqueCategories.add(categoryName);
          
          return {
            name: task.name || task.שם || `משימה ${index + 1}`,
            description: task.description || task.תיאור || '',
            priority: task.priority || task.עדיפות || 'medium',
            category_name: categoryName,
            estimated_hours: parseInt(task.estimated_hours || task.שעות || '0') || 0,
            is_required: task.is_required === 'true' || task.חובה === 'כן'
          };
        });

        categories = Array.from(uniqueCategories).map((catName, index) => ({
          name: catName.toLowerCase().replace(/\s+/g, '_'),
          display_name: catName,
          color: `hsl(${(index * 360) / uniqueCategories.size}, 70%, 50%)`
        }));
      } else if (lowerName.endsWith('.json')) {
        const parsed = JSON.parse(text);
        tasks = parsed.tasks || parsed;
        categories = parsed.categories || [];
      } else if (lowerName.endsWith('.txt')) {
        tasks = text
          .split('\n')
          .map(l => l.replace(/^[\uFEFF\u200B]+/, ''))
          .filter(line => line.trim())
          .map((line, index) => ({
            name: line.trim(),
            description: '',
            priority: 'medium',
            category_name: 'כללי',
            estimated_hours: 0,
            is_required: false
          }));
        
        categories = [{ name: 'general', display_name: 'כללי', color: '#3B82F6' }];
      }

      const selectedCats = new Set(categories.map(c => c.name));
      const selectedTasksSet = new Set(tasks.map((_, idx) => idx));

      onChange({
        ...value,
        importedTasks: tasks,
        categories,
        tasks,
        selectedCategories: selectedCats,
        selectedTasks: selectedTasksSet
      });

      toast({
        title: 'הקובץ יובא בהצלחה',
        description: `נמצאו ${categories.length} קטגוריות ו-${tasks.length} משימות`,
      });
    } catch (error: any) {
      toast({
        title: 'שגיאה בייבוא הקובץ',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
    }
  };

  const addManualCategory = () => {
    if (!newCategory.name || !newCategory.display_name) {
      toast({
        title: "שגיאה",
        description: "אנא מלא את כל השדות הנדרשים",
        variant: "destructive",
      });
      return;
    }

    const categories = value.categories || [];
    const selectedCats = value.selectedCategories || new Set();
    
    categories.push({ ...newCategory });
    selectedCats.add(newCategory.name);
    
    onChange({
      ...value,
      categories,
      selectedCategories: selectedCats
    });
    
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

    const tasks = value.tasks || [];
    const selectedTasksSet = value.selectedTasks || new Set();
    
    tasks.push({ ...newTask });
    selectedTasksSet.add(tasks.length - 1);
    
    onChange({
      ...value,
      tasks,
      importedTasks: tasks,
      selectedTasks: selectedTasksSet
    });
    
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

  const toggleCategory = (categoryName: string) => {
    const selectedCats = new Set(value.selectedCategories || []);
    if (selectedCats.has(categoryName)) {
      selectedCats.delete(categoryName);
    } else {
      selectedCats.add(categoryName);
    }
    onChange({ ...value, selectedCategories: selectedCats });
  };

  const toggleTask = (taskIndex: number) => {
    const selectedTasksSet = new Set(value.selectedTasks || []);
    if (selectedTasksSet.has(taskIndex)) {
      selectedTasksSet.delete(taskIndex);
    } else {
      selectedTasksSet.add(taskIndex);
    }
    onChange({ ...value, selectedTasks: selectedTasksSet });
  };

  const removeCategory = (categoryName: string) => {
    const categories = (value.categories || []).filter(c => c.name !== categoryName);
    const selectedCats = new Set(value.selectedCategories || []);
    selectedCats.delete(categoryName);
    onChange({ ...value, categories, selectedCategories: selectedCats });
  };

  const removeTask = (taskIndex: number) => {
    const tasks = (value.tasks || []).filter((_, idx) => idx !== taskIndex);
    const selectedTasksSet = new Set(value.selectedTasks || []);
    selectedTasksSet.delete(taskIndex);
    onChange({ ...value, tasks, importedTasks: tasks, selectedTasks: selectedTasksSet });
  };

  const getGridClass = (mode: 'list' | 'grid-2' | 'grid-3' | 'grid-4') => {
    switch (mode) {
      case 'list': return 'grid-cols-1';
      case 'grid-2': return 'grid gap-4 md:grid-cols-2';
      case 'grid-3': return 'grid gap-4 md:grid-cols-2 lg:grid-cols-3';
      case 'grid-4': return 'grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>בחר תבנית משימות</CardTitle>
        <CardDescription>
          בחר תבנית קיימת או צור רשימת משימות חדשה
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <RadioGroup
          value={value.templateType}
          onValueChange={(val) => onChange({ ...value, templateType: val })}
        >
          {PREDEFINED_TEMPLATES.map((template) => (
            <div key={template.id} className="flex items-start space-x-2 space-x-reverse">
              <RadioGroupItem value={template.id} id={template.id} />
              <Label htmlFor={template.id} className="flex-1 cursor-pointer">
                <div className="font-medium">{template.name}</div>
                <div className="text-sm text-muted-foreground">{template.description}</div>
              </Label>
            </div>
          ))}
        </RadioGroup>

        {value.templateType === 'custom' && (
          <div className="space-y-4 pt-4 border-t">
            <div className="space-y-2">
              <Label htmlFor="customTemplateName">שם הרשימה המותאמת</Label>
              <Input
                id="customTemplateName"
                value={value.customTemplateName}
                onChange={(e) => onChange({ ...value, customTemplateName: e.target.value })}
                placeholder="לדוגמה: משימות לפרויקט מיוחד"
              />
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="import">יבוא מקובץ</TabsTrigger>
                <TabsTrigger value="manual">הוספה ידנית</TabsTrigger>
              </TabsList>

              <TabsContent value="import" className="space-y-4">
                <div className="space-y-2">
                  <Label>ייבוא משימות מקובץ</Label>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() => document.getElementById('file-import')?.click()}
                      disabled={isImporting}
                    >
                      <FileUp className="ml-2 h-4 w-4" />
                      {isImporting ? 'מייבא...' : 'ייבא מקובץ (Excel, CSV, TXT, JSON)'}
                    </Button>
                    <input
                      id="file-import"
                      type="file"
                      accept=".csv,.txt,.json,.xlsx,.xls"
                      onChange={handleFileImport}
                      className="hidden"
                    />
                  </div>
                </div>

                {value.categories && value.categories.length > 0 && (
                  <div className="space-y-4 mt-6">
                    {/* View Mode Selector */}
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-medium">משימות וקטגוריות שיובאו</h3>
                      <div className="flex gap-1 border rounded-md p-1">
                        <Button
                          variant={viewMode === 'list' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setViewMode('list')}
                          className="h-8 w-8 p-0"
                        >
                          <List className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={viewMode === 'grid-2' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setViewMode('grid-2')}
                          className="h-8 w-8 p-0"
                        >
                          <Grid2x2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={viewMode === 'grid-3' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setViewMode('grid-3')}
                          className="h-8 w-8 p-0"
                        >
                          <Grid3x3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant={viewMode === 'grid-4' ? 'default' : 'ghost'}
                          size="sm"
                          onClick={() => setViewMode('grid-4')}
                          className="h-8 w-8 p-0"
                        >
                          <LayoutGrid className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Categories */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium">קטגוריות ({value.categories.length})</h4>
                      <div className={getGridClass(viewMode)}>
                        {value.categories.map((category) => (
                          <Card key={category.name} className="p-3">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-1">
                                <Checkbox
                                  checked={value.selectedCategories?.has(category.name)}
                                  onCheckedChange={() => toggleCategory(category.name)}
                                />
                                <div
                                  className="w-3 h-3 rounded-full"
                                  style={{ backgroundColor: category.color }}
                                />
                                <span className="text-sm font-medium">{category.display_name}</span>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => removeCategory(category.name)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>

                    {/* Tasks */}
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium">משימות ({value.tasks?.length || 0})</h4>
                      <div className={getGridClass(viewMode)}>
                        {value.tasks?.map((task, index) => (
                          <Card key={index} className="p-3">
                            <div className="space-y-2">
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 flex-1">
                                  <Checkbox
                                    checked={value.selectedTasks?.has(index)}
                                    onCheckedChange={() => toggleTask(index)}
                                    className="mt-0.5"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{task.name}</p>
                                    {task.description && (
                                      <p className="text-xs text-muted-foreground line-clamp-2">
                                        {task.description}
                                      </p>
                                    )}
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0 flex-shrink-0"
                                  onClick={() => removeTask(index)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant="outline" className="text-xs">
                                  {task.category_name}
                                </Badge>
                                <Badge variant="secondary" className="text-xs">
                                  {task.priority === 'high' ? 'גבוהה' : task.priority === 'low' ? 'נמוכה' : 'בינונית'}
                                </Badge>
                                {task.estimated_hours && task.estimated_hours > 0 && (
                                  <Badge variant="outline" className="text-xs">
                                    {task.estimated_hours} שעות
                                  </Badge>
                                )}
                                {task.is_required && (
                                  <Badge variant="destructive" className="text-xs">
                                    חובה
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="manual" className="space-y-6">
                {/* Add Category */}
                <Card className="p-4">
                  <h4 className="text-sm font-medium mb-3">הוסף קטגוריה חדשה</h4>
                  <div className="space-y-3">
                    <Input
                      placeholder="שם פנימי (אנגלית)"
                      value={newCategory.name}
                      onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                    />
                    <Input
                      placeholder="שם תצוגה (עברית)"
                      value={newCategory.display_name}
                      onChange={(e) => setNewCategory({ ...newCategory, display_name: e.target.value })}
                    />
                    <div className="flex items-center gap-2">
                      <Input
                        type="color"
                        value={newCategory.color}
                        onChange={(e) => setNewCategory({ ...newCategory, color: e.target.value })}
                        className="w-20 h-10"
                      />
                      <span className="text-sm text-muted-foreground">{newCategory.color}</span>
                    </div>
                    <Button onClick={addManualCategory} className="w-full">
                      <Plus className="ml-2 h-4 w-4" />
                      הוסף קטגוריה
                    </Button>
                  </div>
                </Card>

                {/* Add Task */}
                <Card className="p-4">
                  <h4 className="text-sm font-medium mb-3">הוסף משימה חדשה</h4>
                  <div className="space-y-3">
                    <Input
                      placeholder="שם המשימה"
                      value={newTask.name}
                      onChange={(e) => setNewTask({ ...newTask, name: e.target.value })}
                    />
                    <Textarea
                      placeholder="תיאור המשימה (אופציונלי)"
                      value={newTask.description}
                      onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                      rows={3}
                    />
                    <Select
                      value={newTask.category_name}
                      onValueChange={(val) => setNewTask({ ...newTask, category_name: val })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="בחר קטגוריה" />
                      </SelectTrigger>
                      <SelectContent>
                        {value.categories?.map((cat) => (
                          <SelectItem key={cat.name} value={cat.name}>
                            {cat.display_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select
                      value={newTask.priority}
                      onValueChange={(val) => setNewTask({ ...newTask, priority: val })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">עדיפות נמוכה</SelectItem>
                        <SelectItem value="medium">עדיפות בינונית</SelectItem>
                        <SelectItem value="high">עדיפות גבוהה</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      placeholder="שעות משוערות"
                      value={newTask.estimated_hours}
                      onChange={(e) => setNewTask({ ...newTask, estimated_hours: parseInt(e.target.value) || 0 })}
                    />
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={newTask.is_required}
                        onCheckedChange={(checked) => setNewTask({ ...newTask, is_required: checked as boolean })}
                      />
                      <Label>משימה חובה</Label>
                    </div>
                    <Button onClick={addManualTask} className="w-full">
                      <Plus className="ml-2 h-4 w-4" />
                      הוסף משימה
                    </Button>
                  </div>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
