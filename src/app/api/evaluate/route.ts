import { NextRequest, NextResponse } from 'next/server';
import { evaluateSystem } from '@/lib/evaluator';

export const maxDuration = 300; // Allow serverless function to run up to 5 minutes (Vercel)

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { apiKey, modelName } = body;

    const actualApiKey = apiKey || process.env.GEMINI_API_KEY;

    if (!actualApiKey) {
      return NextResponse.json(
        { error: 'API Key is missing. Please provide your Gemini API key in the settings panel.' },
        { status: 400 }
      );
    }

    const report = await evaluateSystem(actualApiKey, modelName || 'gemini-2.0-flash');
    return NextResponse.json(report);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
