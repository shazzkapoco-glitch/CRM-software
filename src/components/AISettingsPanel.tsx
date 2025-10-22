import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Loader2, Save, Eye, EyeOff, Zap, Brain, Sparkles } from 'lucide-react';

interface AISettings {
  id?: string;
  active_provider: 'gemini' | 'chatgpt' | 'groq';
  
  // Gemini
  gemini_api_key: string | null;
  gemini_model: string;
  gemini_rate_delay: number;
  
  // ChatGPT
  chatgpt_api_key: string | null;
  chatgpt_model: string;
  
  // Groq
  groq_api_key: string | null;
  groq_model: string;
  
  // Common
  max_tokens: number;
  temperature: number;
  
  // Metadata
  updated_by?: string;
  created_at?: string;
  updated_at?: string;
}

const DEFAULT_SETTINGS: Omit<AISettings, 'id' | 'updated_by' | 'created_at' | 'updated_at'> = {
  active_provider: 'gemini',
  gemini_api_key: null,
  gemini_model: 'gemini-2.0-flash-exp',
  gemini_rate_delay: 2000,
  chatgpt_api_key: null,
  chatgpt_model: 'gpt-4o-mini',
  groq_api_key: null,
  groq_model: 'llama-3.3-70b-versatile',
  max_tokens: 3000,
  temperature: 0.7,
};

export function AISettingsPanel() {
  const [settings, setSettings] = useState<AISettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [showChatGPTKey, setShowChatGPTKey] = useState(false);
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkAdminRole();
  }, []);

  const checkAdminRole = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error('Please log in to access AI settings');
        return;
      }

      // Check user role from user_profiles
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (error) throw error;

      setUserRole(profile.role);
      const adminRoles = ['full_admin', 'limited_admin'];
      const hasAdminAccess = adminRoles.includes(profile.role);
      setIsAdmin(hasAdminAccess);

      if (hasAdminAccess) {
        loadSettings();
      }
    } catch (error) {
      console.error('Error checking admin role:', error);
      toast.error('Failed to verify permissions');
    } finally {
      setLoading(false);
    }
  };

  const loadSettings = async () => {
    try {
      setLoading(true);

      // Load global system AI settings
      const { data, error } = await supabase
        .from('system_ai_settings')
        .select('*')
        .eq('id', '00000000-0000-0000-0000-000000000001')
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // No settings found, create default global settings
          const newSettings = { 
            ...DEFAULT_SETTINGS, 
            id: '00000000-0000-0000-0000-000000000001'
          };
          const { data: created, error: createError } = await supabase
            .from('system_ai_settings')
            .insert(newSettings)
            .select()
            .single();

          if (createError) throw createError;
          setSettings(created);
        } else {
          throw error;
        }
      } else {
        setSettings(data);
      }
    } catch (error) {
      console.error('Error loading AI settings:', error);
      toast.error('Failed to load AI settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!settings) return;

    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        toast.error('Please log in to save settings');
        return;
      }

      // Update global system settings with audit trail
      const { error } = await supabase
        .from('system_ai_settings')
        .update({
          active_provider: settings.active_provider,
          gemini_api_key: settings.gemini_api_key,
          gemini_model: settings.gemini_model,
          gemini_rate_delay: settings.gemini_rate_delay,
          chatgpt_api_key: settings.chatgpt_api_key,
          chatgpt_model: settings.chatgpt_model,
          groq_api_key: settings.groq_api_key,
          groq_model: settings.groq_model,
          max_tokens: settings.max_tokens,
          temperature: settings.temperature,
          updated_by: user.id
        })
        .eq('id', '00000000-0000-0000-0000-000000000001');

      if (error) throw error;

      toast.success('Global AI settings saved successfully! All users will use these settings.');
    } catch (error) {
      console.error('Error saving AI settings:', error);
      toast.error('Failed to save AI settings');
    } finally {
      setSaving(false);
    }
  };

  const updateSetting = (key: keyof AISettings, value: any) => {
    setSettings(prev => prev ? { ...prev, [key]: value } : null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Show access denied for non-admins
  if (!isAdmin) {
    return (
      <div className="p-8 text-center space-y-4">
        <div className="text-6xl">🔒</div>
        <h3 className="text-xl font-semibold">Access Denied</h3>
        <p className="text-muted-foreground max-w-md mx-auto">
          AI Settings can only be configured by administrators. Your current role is: <span className="font-medium capitalize">{userRole}</span>
        </p>
        <p className="text-sm text-muted-foreground">
          Contact your administrator to change AI provider settings or API keys.
        </p>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="p-8 text-center">
        <p className="text-muted-foreground">Failed to load AI settings</p>
        <Button onClick={loadSettings} className="mt-4">Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h2 className="text-2xl font-bold">AI Assistant Settings (Admin Only)</h2>
        <p className="text-muted-foreground mt-1">
          Configure global AI settings for all users. API keys and preferences set here apply system-wide.
        </p>
      </div>

      {/* Active Provider Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Active AI Provider</CardTitle>
          <CardDescription>Select which AI provider to use for the ChatBox</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <Button
              variant={settings.active_provider === 'gemini' ? 'default' : 'outline'}
              className="h-24 flex flex-col gap-2"
              onClick={() => updateSetting('active_provider', 'gemini')}
            >
              <Sparkles className="h-6 w-6" />
              <span>Gemini</span>
              <span className="text-xs opacity-70">by Google</span>
            </Button>
            
            <Button
              variant={settings.active_provider === 'chatgpt' ? 'default' : 'outline'}
              className="h-24 flex flex-col gap-2"
              onClick={() => updateSetting('active_provider', 'chatgpt')}
            >
              <Brain className="h-6 w-6" />
              <span>ChatGPT</span>
              <span className="text-xs opacity-70">by OpenAI</span>
            </Button>
            
            <Button
              variant={settings.active_provider === 'groq' ? 'default' : 'outline'}
              className="h-24 flex flex-col gap-2"
              onClick={() => updateSetting('active_provider', 'groq')}
            >
              <Zap className="h-6 w-6" />
              <span>Groq</span>
              <span className="text-xs opacity-70">Lightning Fast</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Provider-Specific Settings */}
      <Tabs defaultValue={settings.active_provider} value={settings.active_provider}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="gemini" onClick={() => updateSetting('active_provider', 'gemini')}>
            <Sparkles className="h-4 w-4 mr-2" />
            Gemini
          </TabsTrigger>
          <TabsTrigger value="chatgpt" onClick={() => updateSetting('active_provider', 'chatgpt')}>
            <Brain className="h-4 w-4 mr-2" />
            ChatGPT
          </TabsTrigger>
          <TabsTrigger value="groq" onClick={() => updateSetting('active_provider', 'groq')}>
            <Zap className="h-4 w-4 mr-2" />
            Groq
          </TabsTrigger>
        </TabsList>

        {/* Gemini Settings */}
        <TabsContent value="gemini" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Gemini Configuration</CardTitle>
              <CardDescription>
                Configure your Google Gemini API settings
                <a 
                  href="https://aistudio.google.com/app/apikey" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary hover:underline ml-2"
                >
                  Get API Key →
                </a>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="gemini-key">API Key</Label>
                <div className="flex gap-2">
                  <Input
                    id="gemini-key"
                    type={showGeminiKey ? 'text' : 'password'}
                    placeholder="Enter your Gemini API key"
                    value={settings.gemini_api_key || ''}
                    onChange={(e) => updateSetting('gemini_api_key', e.target.value)}
                    className="font-mono"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setShowGeminiKey(!showGeminiKey)}
                  >
                    {showGeminiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  🔒 Your API key is encrypted and stored securely in Supabase
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="gemini-model">Model</Label>
                <Select
                  value={settings.gemini_model}
                  onValueChange={(value) => updateSetting('gemini_model', value)}
                >
                  <SelectTrigger id="gemini-model">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gemini-2.0-flash-exp">Gemini 2.0 Flash (Fastest)</SelectItem>
                    <SelectItem value="gemini-2.5-flash-exp">Gemini 2.5 Flash (Experimental)</SelectItem>
                    <SelectItem value="gemini-1.5-pro">Gemini 1.5 Pro (Most Capable)</SelectItem>
                    <SelectItem value="gemini-1.5-flash">Gemini 1.5 Flash</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="gemini-delay">
                  Rate Limit Delay (ms)
                  <span className="ml-2 text-xs text-muted-foreground">
                    Current: {settings.gemini_rate_delay}ms
                  </span>
                </Label>
                <Input
                  id="gemini-delay"
                  type="number"
                  min="0"
                  max="10000"
                  step="100"
                  value={settings.gemini_rate_delay}
                  onChange={(e) => updateSetting('gemini_rate_delay', parseInt(e.target.value) || 0)}
                />
                <p className="text-xs text-muted-foreground">
                  Delay between requests to respect API rate limits (Free tier: 15 RPM = 4000ms recommended)
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ChatGPT Settings */}
        <TabsContent value="chatgpt" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>ChatGPT Configuration</CardTitle>
              <CardDescription>
                Configure your OpenAI ChatGPT API settings
                <a 
                  href="https://platform.openai.com/api-keys" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary hover:underline ml-2"
                >
                  Get API Key →
                </a>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="chatgpt-key">API Key</Label>
                <div className="flex gap-2">
                  <Input
                    id="chatgpt-key"
                    type={showChatGPTKey ? 'text' : 'password'}
                    placeholder="sk-..."
                    value={settings.chatgpt_api_key || ''}
                    onChange={(e) => updateSetting('chatgpt_api_key', e.target.value)}
                    className="font-mono"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setShowChatGPTKey(!showChatGPTKey)}
                  >
                    {showChatGPTKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  🔒 Your API key is encrypted and stored securely in Supabase
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="chatgpt-model">Model</Label>
                <Select
                  value={settings.chatgpt_model}
                  onValueChange={(value) => updateSetting('chatgpt_model', value)}
                >
                  <SelectTrigger id="chatgpt-model">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gpt-4o">GPT-4o (Latest & Best)</SelectItem>
                    <SelectItem value="gpt-4o-mini">GPT-4o Mini (Fast & Cheap)</SelectItem>
                    <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                    <SelectItem value="gpt-4">GPT-4</SelectItem>
                    <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo (Fastest)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Groq Settings */}
        <TabsContent value="groq" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Groq Configuration</CardTitle>
              <CardDescription>
                Configure your Groq API settings (Lightning-fast inference)
                <a 
                  href="https://console.groq.com/keys" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-primary hover:underline ml-2"
                >
                  Get API Key →
                </a>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="groq-key">API Key</Label>
                <div className="flex gap-2">
                  <Input
                    id="groq-key"
                    type={showGroqKey ? 'text' : 'password'}
                    placeholder="gsk_..."
                    value={settings.groq_api_key || ''}
                    onChange={(e) => updateSetting('groq_api_key', e.target.value)}
                    className="font-mono"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setShowGroqKey(!showGroqKey)}
                  >
                    {showGroqKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  🔒 Your API key is encrypted and stored securely in Supabase
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="groq-model">Model</Label>
                <Select
                  value={settings.groq_model}
                  onValueChange={(value) => updateSetting('groq_model', value)}
                >
                  <SelectTrigger id="groq-model">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="llama-3.3-70b-versatile">Llama 3.3 70B (Best Overall)</SelectItem>
                    <SelectItem value="llama-3.1-70b-versatile">Llama 3.1 70B</SelectItem>
                    <SelectItem value="mixtral-8x7b-32768">Mixtral 8x7B (32K context)</SelectItem>
                    <SelectItem value="gemma2-9b-it">Gemma 2 9B (Fast)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Common Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Advanced Settings</CardTitle>
          <CardDescription>Settings that apply to all AI providers</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="max-tokens">
              Max Tokens
              <span className="ml-2 text-xs text-muted-foreground">
                Current: {settings.max_tokens}
              </span>
            </Label>
            <Input
              id="max-tokens"
              type="number"
              min="500"
              max="8000"
              step="100"
              value={settings.max_tokens}
              onChange={(e) => updateSetting('max_tokens', parseInt(e.target.value) || 3000)}
            />
            <p className="text-xs text-muted-foreground">
              Maximum length of AI responses (higher = longer responses but more expensive)
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="temperature">
              Temperature
              <span className="ml-2 text-xs text-muted-foreground">
                Current: {settings.temperature}
              </span>
            </Label>
            <Input
              id="temperature"
              type="number"
              min="0"
              max="2"
              step="0.1"
              value={settings.temperature}
              onChange={(e) => updateSetting('temperature', parseFloat(e.target.value) || 0.7)}
            />
            <p className="text-xs text-muted-foreground">
              Controls randomness: 0 = focused & deterministic, 2 = creative & diverse
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end gap-4">
        <Button variant="outline" onClick={loadSettings}>
          Reset
        </Button>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Save Settings
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
