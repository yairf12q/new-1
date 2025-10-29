import React, { useState } from "react";
import { Settings, Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";

interface Theme {
  id: string;
  name: string;
  preview: {
    background: string;
    icons: string;
    borders: string;
    headings: string;
  };
  cssVars: {
    light: Record<string, string>;
    dark: Record<string, string>;
  };
}

const themes: Theme[] = [
  {
    id: "cream-elegant",
    name: "שמנת אלגנטי",
    preview: {
      background: "#FFF8DC",
      icons: "#1a2332",
      borders: "#FFFFFF",
      headings: "#D4AF37",
    },
    cssVars: {
      light: {
        "--background": "44 100% 93%",
        "--foreground": "214 32% 15%",
        "--card": "0 0% 100%",
        "--card-foreground": "214 32% 15%",
        "--popover": "0 0% 100%",
        "--popover-foreground": "214 32% 15%",
        "--primary": "45 73% 52%",
        "--primary-foreground": "0 0% 100%",
        "--secondary": "44 40% 85%",
        "--secondary-foreground": "214 32% 15%",
        "--muted": "44 20% 90%",
        "--muted-foreground": "214 20% 40%",
        "--accent": "45 73% 52%",
        "--accent-foreground": "0 0% 100%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "0 0% 100%",
        "--input": "0 0% 100%",
        "--ring": "45 73% 52%",
      },
      dark: {
        "--background": "44 100% 93%",
        "--foreground": "214 32% 15%",
        "--card": "0 0% 100%",
        "--card-foreground": "214 32% 15%",
        "--popover": "0 0% 100%",
        "--popover-foreground": "214 32% 15%",
        "--primary": "45 73% 52%",
        "--primary-foreground": "0 0% 100%",
        "--secondary": "44 40% 85%",
        "--secondary-foreground": "214 32% 15%",
        "--muted": "44 20% 90%",
        "--muted-foreground": "214 20% 40%",
        "--accent": "45 73% 52%",
        "--accent-foreground": "0 0% 100%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "0 0% 100%",
        "--input": "0 0% 100%",
        "--ring": "45 73% 52%",
      },
    },
  },
  {
    id: "ocean-blue",
    name: "אוקיינוס כחול",
    preview: {
      background: "#E8F4F8",
      icons: "#0A4D68",
      borders: "#B8D4E0",
      headings: "#05445E",
    },
    cssVars: {
      light: {
        "--background": "195 43% 94%",
        "--foreground": "198 82% 23%",
        "--card": "0 0% 100%",
        "--card-foreground": "198 82% 23%",
        "--popover": "0 0% 100%",
        "--popover-foreground": "198 82% 23%",
        "--primary": "198 94% 20%",
        "--primary-foreground": "0 0% 100%",
        "--secondary": "195 30% 80%",
        "--secondary-foreground": "198 82% 23%",
        "--muted": "195 20% 88%",
        "--muted-foreground": "198 40% 40%",
        "--accent": "195 70% 50%",
        "--accent-foreground": "0 0% 100%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "195 30% 80%",
        "--input": "195 30% 80%",
        "--ring": "198 94% 20%",
      },
      dark: {
        "--background": "198 82% 15%",
        "--foreground": "195 43% 94%",
        "--card": "198 70% 20%",
        "--card-foreground": "195 43% 94%",
        "--popover": "198 70% 20%",
        "--popover-foreground": "195 43% 94%",
        "--primary": "195 70% 50%",
        "--primary-foreground": "198 82% 15%",
        "--secondary": "198 50% 30%",
        "--secondary-foreground": "195 43% 94%",
        "--muted": "198 40% 25%",
        "--muted-foreground": "195 20% 70%",
        "--accent": "195 70% 50%",
        "--accent-foreground": "198 82% 15%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "198 40% 30%",
        "--input": "198 40% 30%",
        "--ring": "195 70% 50%",
      },
    },
  },
  {
    id: "forest-green",
    name: "יער ירוק",
    preview: {
      background: "#F0F4F0",
      icons: "#2D5016",
      borders: "#C8DBC0",
      headings: "#4A7C59",
    },
    cssVars: {
      light: {
        "--background": "120 20% 95%",
        "--foreground": "100 60% 20%",
        "--card": "0 0% 100%",
        "--card-foreground": "100 60% 20%",
        "--popover": "0 0% 100%",
        "--popover-foreground": "100 60% 20%",
        "--primary": "140 45% 40%",
        "--primary-foreground": "0 0% 100%",
        "--secondary": "120 30% 85%",
        "--secondary-foreground": "100 60% 20%",
        "--muted": "120 15% 88%",
        "--muted-foreground": "100 30% 40%",
        "--accent": "140 45% 40%",
        "--accent-foreground": "0 0% 100%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "120 30% 85%",
        "--input": "120 30% 85%",
        "--ring": "140 45% 40%",
      },
      dark: {
        "--background": "100 60% 12%",
        "--foreground": "120 20% 95%",
        "--card": "100 50% 18%",
        "--card-foreground": "120 20% 95%",
        "--popover": "100 50% 18%",
        "--popover-foreground": "120 20% 95%",
        "--primary": "140 45% 50%",
        "--primary-foreground": "100 60% 12%",
        "--secondary": "100 40% 25%",
        "--secondary-foreground": "120 20% 95%",
        "--muted": "100 30% 22%",
        "--muted-foreground": "120 15% 70%",
        "--accent": "140 45% 50%",
        "--accent-foreground": "100 60% 12%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "100 30% 28%",
        "--input": "100 30% 28%",
        "--ring": "140 45% 50%",
      },
    },
  },
  {
    id: "sunset-orange",
    name: "שקיעה כתומה",
    preview: {
      background: "#FFF5E6",
      icons: "#8B4513",
      borders: "#FFE4B5",
      headings: "#FF8C42",
    },
    cssVars: {
      light: {
        "--background": "36 100% 95%",
        "--foreground": "25 60% 30%",
        "--card": "0 0% 100%",
        "--card-foreground": "25 60% 30%",
        "--popover": "0 0% 100%",
        "--popover-foreground": "25 60% 30%",
        "--primary": "22 100% 63%",
        "--primary-foreground": "0 0% 100%",
        "--secondary": "36 60% 85%",
        "--secondary-foreground": "25 60% 30%",
        "--muted": "36 40% 90%",
        "--muted-foreground": "25 40% 45%",
        "--accent": "22 100% 63%",
        "--accent-foreground": "0 0% 100%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "36 60% 85%",
        "--input": "36 60% 85%",
        "--ring": "22 100% 63%",
      },
      dark: {
        "--background": "25 60% 15%",
        "--foreground": "36 100% 95%",
        "--card": "25 50% 22%",
        "--card-foreground": "36 100% 95%",
        "--popover": "25 50% 22%",
        "--popover-foreground": "36 100% 95%",
        "--primary": "22 100% 63%",
        "--primary-foreground": "25 60% 15%",
        "--secondary": "25 40% 30%",
        "--secondary-foreground": "36 100% 95%",
        "--muted": "25 30% 25%",
        "--muted-foreground": "36 40% 75%",
        "--accent": "22 100% 63%",
        "--accent-foreground": "25 60% 15%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "25 30% 32%",
        "--input": "25 30% 32%",
        "--ring": "22 100% 63%",
      },
    },
  },
  {
    id: "lavender-dream",
    name: "חלום לבנדר",
    preview: {
      background: "#F5F0FF",
      icons: "#4A154B",
      borders: "#E6D5F5",
      headings: "#8B5CF6",
    },
    cssVars: {
      light: {
        "--background": "270 100% 97%",
        "--foreground": "300 70% 19%",
        "--card": "0 0% 100%",
        "--card-foreground": "300 70% 19%",
        "--popover": "0 0% 100%",
        "--popover-foreground": "300 70% 19%",
        "--primary": "258 90% 66%",
        "--primary-foreground": "0 0% 100%",
        "--secondary": "270 60% 88%",
        "--secondary-foreground": "300 70% 19%",
        "--muted": "270 40% 93%",
        "--muted-foreground": "300 35% 45%",
        "--accent": "258 90% 66%",
        "--accent-foreground": "0 0% 100%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "270 60% 88%",
        "--input": "270 60% 88%",
        "--ring": "258 90% 66%",
      },
      dark: {
        "--background": "300 70% 12%",
        "--foreground": "270 100% 97%",
        "--card": "300 60% 18%",
        "--card-foreground": "270 100% 97%",
        "--popover": "300 60% 18%",
        "--popover-foreground": "270 100% 97%",
        "--primary": "258 90% 66%",
        "--primary-foreground": "300 70% 12%",
        "--secondary": "300 45% 25%",
        "--secondary-foreground": "270 100% 97%",
        "--muted": "300 35% 22%",
        "--muted-foreground": "270 40% 75%",
        "--accent": "258 90% 66%",
        "--accent-foreground": "300 70% 12%",
        "--destructive": "0 84% 60%",
        "--destructive-foreground": "0 0% 100%",
        "--border": "300 30% 28%",
        "--input": "300 30% 28%",
        "--ring": "258 90% 66%",
      },
    },
  },
];

export const ThemeSettingsFab = () => {
  const [open, setOpen] = useState(false);
  const [currentThemeId, setCurrentThemeId] = useState<string>(() => {
    return localStorage.getItem('selected-theme') || 'cream-elegant';
  });

  const applyTheme = (theme: Theme) => {
    const root = document.documentElement;
    const isDark = root.classList.contains("dark");
    const vars = isDark ? theme.cssVars.dark : theme.cssVars.light;

    Object.entries(vars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });

    // Save to localStorage
    localStorage.setItem('selected-theme', theme.id);
    setCurrentThemeId(theme.id);
    setOpen(false);
  };

  // Apply saved theme on mount
  React.useEffect(() => {
    const savedThemeId = localStorage.getItem('selected-theme');
    if (savedThemeId) {
      const savedTheme = themes.find(t => t.id === savedThemeId);
      if (savedTheme) {
        const root = document.documentElement;
        const isDark = root.classList.contains("dark");
        const vars = isDark ? savedTheme.cssVars.dark : savedTheme.cssVars.light;
        
        Object.entries(vars).forEach(([key, value]) => {
          root.style.setProperty(key, value);
        });
      }
    }
  }, []);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          size="icon"
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg hover:shadow-xl transition-all z-50"
          aria-label="הגדרות נושא"
        >
          <Settings className="h-6 w-6" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[400px] sm:w-[540px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            ערכות נושא
          </SheetTitle>
          <SheetDescription>
            בחר ערכת נושא להתאמה אישית של המראה של המערכת
          </SheetDescription>
        </SheetHeader>
        
        <ScrollArea className="h-[calc(100vh-120px)] mt-6">
          <div className="space-y-4 pr-4">
            {themes.map((theme) => (
              <button
                key={theme.id}
                onClick={() => applyTheme(theme)}
                className={`w-full text-right border rounded-lg p-4 hover:shadow-md transition-all group ${
                  currentThemeId === theme.id ? 'ring-2 ring-primary bg-primary/5' : ''
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold text-lg">{theme.name}</h3>
                  {currentThemeId === theme.id && (
                    <span className="text-xs bg-primary text-primary-foreground px-2 py-1 rounded">פעיל</span>
                  )}
                </div>
                
                <div className="grid grid-cols-4 gap-2">
                  <div className="space-y-1">
                    <div
                      className="h-16 rounded border-2"
                      style={{ backgroundColor: theme.preview.background }}
                    />
                    <p className="text-xs text-muted-foreground">רקע</p>
                  </div>
                  
                  <div className="space-y-1">
                    <div
                      className="h-16 rounded border-2 flex items-center justify-center"
                      style={{ 
                        backgroundColor: theme.preview.background,
                        borderColor: theme.preview.borders 
                      }}
                    >
                      <Settings className="h-8 w-8" style={{ color: theme.preview.icons }} />
                    </div>
                    <p className="text-xs text-muted-foreground">אייקונים</p>
                  </div>
                  
                  <div className="space-y-1">
                    <div
                      className="h-16 rounded border-4"
                      style={{ 
                        backgroundColor: theme.preview.background,
                        borderColor: theme.preview.borders 
                      }}
                    />
                    <p className="text-xs text-muted-foreground">מסגרות</p>
                  </div>
                  
                  <div className="space-y-1">
                    <div
                      className="h-16 rounded border-2 flex items-center justify-center px-2"
                      style={{ 
                        backgroundColor: theme.preview.background,
                        borderColor: theme.preview.borders 
                      }}
                    >
                      <span 
                        className="text-sm font-bold"
                        style={{ color: theme.preview.headings }}
                      >
                        כותרת
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">כותרות</p>
                  </div>
                </div>
                
                <div className="mt-3 text-sm text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                  לחץ להחלה
                </div>
              </button>
            ))}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};
