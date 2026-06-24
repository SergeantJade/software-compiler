import { NextRequest, NextResponse } from 'next/server';
import { runCompilerPipeline } from '@/lib/compiler';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt, apiKey, modelName, maxRepairs } = body;

    if (!prompt) {
      return NextResponse.json({ error: 'Prompt is required.' }, { status: 400 });
    }

    // Fallback to server environment key if not provided by user
    const actualApiKey = apiKey || process.env.GEMINI_API_KEY;

    if (!actualApiKey) {
      return NextResponse.json(
        { error: 'API Key is missing. Please provide your Gemini API key in the settings panel.' },
        { status: 400 }
      );
    }

    const result = await runCompilerPipeline(
      prompt,
      actualApiKey,
      modelName || 'gemini-2.0-flash',
      maxRepairs || 3
    );

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        errors: [{ layer: 'CROSS_LAYER', type: 'SERVER_FATAL_ERROR', message: error.message, path: '' }],
        repairAttempts: 0,
        logs: [{
          stage: 'COMPLETE',
          status: 'FAILED',
          message: 'Server error: ' + error.message,
          timestamp: new Date().toISOString()
        }],
        latency: 0
      },
      { status: 500 }
    );
  }
}
