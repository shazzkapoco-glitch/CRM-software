import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Sparkles } from 'lucide-react';
import { AISettingsPanel } from './AISettingsPanel';

export function AISettings() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 h-auto py-2 px-3 font-normal hover:bg-accent"
        >
          <Sparkles className="w-4 h-4" />
          <span>AI Settings</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>AI Assistant Configuration</DialogTitle>
          <DialogDescription>
            Configure your AI provider preferences and API keys
          </DialogDescription>
        </DialogHeader>
        <AISettingsPanel />
      </DialogContent>
    </Dialog>
  );
}
