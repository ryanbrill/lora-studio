import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { DebugSettings } from '@/components/settings/debug-settings';

export default function SettingsPage() {
  // Check which API keys are configured
  const hasOpenAI = !!process.env.OPENAI_API_KEY;
  const hasGemini = !!process.env.GOOGLE_AI_API_KEY;
  const hasClaude = !!process.env.ANTHROPIC_API_KEY;

  return (
    <div className="min-h-screen">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 max-w-4xl">
        <div className="page-header">
          <h1>Settings</h1>
          <p className="text-muted-foreground mt-2">
            Configure API keys and preferences for LoRa Studio
          </p>
        </div>

        <div className="space-y-6">
          {/* AI Caption Settings */}
          <Card>
            <CardHeader>
              <CardTitle>AI Caption Generation</CardTitle>
              <CardDescription>
                Configure API keys for AI-powered image captioning
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <AlertDescription>
                  <strong>Note:</strong> API keys are configured via environment variables for security.
                  Add these to your <code className="bg-muted px-1 py-0.5 rounded">.env.local</code> file
                  in the project root.
                </AlertDescription>
              </Alert>

              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-sm mb-2">API Key Status</h3>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium text-sm">OpenAI (GPT-4 Vision)</p>
                        <p className="text-xs text-muted-foreground">
                          Variable: OPENAI_API_KEY
                        </p>
                      </div>
                      <div>
                        {hasOpenAI ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            ✓ Configured
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                            Not configured
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium text-sm">Google Gemini 2.0</p>
                        <p className="text-xs text-muted-foreground">
                          Variable: GOOGLE_AI_API_KEY
                        </p>
                      </div>
                      <div>
                        {hasGemini ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            ✓ Configured
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                            Not configured
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium text-sm">Anthropic Claude 3.5</p>
                        <p className="text-xs text-muted-foreground">
                          Variable: ANTHROPIC_API_KEY
                        </p>
                      </div>
                      <div>
                        {hasClaude ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                            ✓ Configured
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                            Not configured
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <Accordion type="multiple" className="w-full">
                  <AccordionItem value="how-to-configure">
                    <AccordionTrigger className="text-sm">How to Configure API Keys</AccordionTrigger>
                    <AccordionContent>
                      <div className="bg-muted p-4 rounded-lg space-y-3 text-sm">
                        <p>
                          1. Create a <code className="bg-background px-1 py-0.5 rounded">.env.local</code> file
                          in your project root if it doesn't exist
                        </p>
                        <p>2. Add your API keys:</p>
                        <pre className="bg-background p-3 rounded text-xs overflow-x-auto">
{`# OpenAI API Key (Required for AI captions)
OPENAI_API_KEY=sk-...

# Google AI API Key (Coming soon)
GOOGLE_AI_API_KEY=...

# Anthropic API Key (Coming soon)
ANTHROPIC_API_KEY=sk-ant-...`}
                        </pre>
                        <p>3. Restart your development server</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          <strong>Security Note:</strong> Never commit your <code>.env.local</code> file
                          to version control. API keys should be kept secret.
                        </p>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="get-api-keys">
                    <AccordionTrigger className="text-sm">Get API Keys</AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-2 text-sm">
                        <a
                          href="https://platform.openai.com/api-keys"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-3 border rounded-lg hover:bg-muted transition-colors"
                        >
                          <p className="font-medium">OpenAI API Keys →</p>
                          <p className="text-xs text-muted-foreground">
                            platform.openai.com/api-keys
                          </p>
                        </a>
                        <a
                          href="https://aistudio.google.com/apikey"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-3 border rounded-lg hover:bg-muted transition-colors"
                        >
                          <p className="font-medium">Google AI Studio →</p>
                          <p className="text-xs text-muted-foreground">
                            aistudio.google.com/apikey
                          </p>
                        </a>
                        <a
                          href="https://console.anthropic.com/settings/keys"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-3 border rounded-lg hover:bg-muted transition-colors"
                        >
                          <p className="font-medium">Anthropic Console →</p>
                          <p className="text-xs text-muted-foreground">
                            console.anthropic.com/settings/keys
                          </p>
                        </a>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </CardContent>
          </Card>

          {/* Debug Settings */}
          <DebugSettings />

          {/* About */}
          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                LoRa Studio helps you manage and prepare image datasets for LoRa model training.
                Version 1.0 with AI Caption Generation supporting OpenAI GPT-4o, Google Gemini 2.0, and Anthropic Claude 3.5 Sonnet.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
