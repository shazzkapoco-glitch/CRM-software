import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Settings, Moon, Sun, LayoutGrid, Sidebar } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const AppSettings = () => {
  const [open, setOpen] = useState(false);
  const { theme, toggleTheme, clientLayout, toggleClientLayout } = useTheme();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full justify-start gap-2 h-auto py-2 px-3 font-normal hover:bg-accent"
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Application Settings
          </DialogTitle>
          <DialogDescription>
            Customize your CRM experience with theme and layout preferences
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Theme Setting */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                Theme Mode
              </CardTitle>
              <CardDescription>
                Switch between light and dark mode
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <Label htmlFor="theme-toggle" className="text-sm font-medium">
                  Current: <span className="capitalize font-semibold text-primary">{theme}</span>
                </Label>
                <Button
                  id="theme-toggle"
                  variant={theme === 'dark' ? 'default' : 'outline'}
                  size="sm"
                  onClick={toggleTheme}
                  className="gap-2"
                >
                  {theme === 'light' ? (
                    <>
                      <Moon className="w-4 h-4" />
                      Switch to Dark
                    </>
                  ) : (
                    <>
                      <Sun className="w-4 h-4" />
                      Switch to Light
                    </>
                  )}
                </Button>
              </div>
              
              {/* Theme Preview */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  onClick={() => theme === 'dark' && toggleTheme()}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    theme === 'light'
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <div className="bg-white rounded p-2 mb-2">
                    <div className="h-2 w-full bg-gray-200 rounded mb-1"></div>
                    <div className="h-2 w-3/4 bg-gray-200 rounded"></div>
                  </div>
                  <p className="text-xs font-medium">Light Mode</p>
                </button>
                <button
                  onClick={() => theme === 'light' && toggleTheme()}
                  className={`p-3 rounded-lg border-2 transition-all ${
                    theme === 'dark'
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <div className="bg-gray-800 rounded p-2 mb-2">
                    <div className="h-2 w-full bg-gray-600 rounded mb-1"></div>
                    <div className="h-2 w-3/4 bg-gray-600 rounded"></div>
                  </div>
                  <p className="text-xs font-medium">Dark Mode</p>
                </button>
              </div>
            </CardContent>
          </Card>

          <Separator />

          {/* Client Bar Layout Setting */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                {clientLayout === 'horizontal' ? <LayoutGrid className="w-4 h-4" /> : <Sidebar className="w-4 h-4" />}
                Client Bar Layout
              </CardTitle>
              <CardDescription>
                Choose how clients are displayed
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <Label htmlFor="layout-toggle" className="text-sm font-medium">
                  Current: <span className="capitalize font-semibold text-primary">{clientLayout}</span>
                </Label>
                <Button
                  id="layout-toggle"
                  variant={clientLayout === 'sidebar' ? 'default' : 'outline'}
                  size="sm"
                  onClick={toggleClientLayout}
                  className="gap-2"
                >
                  {clientLayout === 'horizontal' ? (
                    <>
                      <Sidebar className="w-4 h-4" />
                      Switch to Sidebar
                    </>
                  ) : (
                    <>
                      <LayoutGrid className="w-4 h-4" />
                      Switch to Horizontal
                    </>
                  )}
                </Button>
              </div>

              {/* Layout Preview */}
              <div className="space-y-3">
                <button
                  onClick={() => clientLayout === 'sidebar' && toggleClientLayout()}
                  className={`w-full p-3 rounded-lg border-2 transition-all ${
                    clientLayout === 'horizontal'
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <div className="h-6 w-16 bg-primary/20 rounded"></div>
                      <div className="h-6 w-16 bg-primary/20 rounded"></div>
                      <div className="h-6 w-16 bg-primary/20 rounded"></div>
                    </div>
                    <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
                  </div>
                  <p className="text-xs font-medium mt-2">Horizontal Layout</p>
                  <p className="text-xs text-muted-foreground">Clients in top bar</p>
                </button>

                <button
                  onClick={() => clientLayout === 'horizontal' && toggleClientLayout()}
                  className={`w-full p-3 rounded-lg border-2 transition-all ${
                    clientLayout === 'sidebar'
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <div className="flex gap-2">
                    <div className="w-16 space-y-1">
                      <div className="h-4 bg-primary/20 rounded"></div>
                      <div className="h-4 bg-primary/20 rounded"></div>
                      <div className="h-4 bg-primary/20 rounded"></div>
                    </div>
                    <div className="flex-1 h-12 bg-gray-200 dark:bg-gray-700 rounded"></div>
                  </div>
                  <p className="text-xs font-medium mt-2">Sidebar Layout</p>
                  <p className="text-xs text-muted-foreground">Clients in left sidebar</p>
                </button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button onClick={() => setOpen(false)}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
