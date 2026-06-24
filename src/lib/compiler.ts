import { GoogleGenerativeAI } from '@google/generative-ai';
import { validateAppConfig, AppConfig, ValidationError } from './schemas';
import {
  INTENT_EXTRACTION_SYSTEM_PROMPT,
  SYSTEM_DESIGN_SYSTEM_PROMPT,
  SCHEMA_GENERATION_SYSTEM_PROMPT,
  REPAIR_ENGINE_SYSTEM_PROMPT,
} from './prompts';

function cleanJsonString(raw: string): string {
  let text = raw.trim();
  const markdownRegex = /```(?:json)?\s*([\s\S]*?)\s*```/i;
  const match = text.match(markdownRegex);
  if (match && match[1]) {
    text = match[1].trim();
  }
  return text;
}

export interface CompilationStepLog {
  stage: 'INTENT' | 'DESIGN' | 'SCHEMA' | 'VALIDATION' | 'REPAIR' | 'COMPLETE';
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'REPAIRING';
  message: string;
  timestamp: string;
  output?: any;
}

export interface CompilationResult {
  success: boolean;
  metadata?: any;
  systemDesign?: any;
  config?: AppConfig;
  errors: ValidationError[];
  repairAttempts: number;
  logs: CompilationStepLog[];
  latency: number; // in ms
}

export async function runCompilerPipeline(
  userPrompt: string,
  apiKey: string,
  modelName: string = 'gemini-2.0-flash',
  maxRepairs: number = 3
): Promise<CompilationResult> {
  const startTime = Date.now();
  const logs: CompilationStepLog[] = [];
  let repairAttempts = 0;

  const logStep = (
    stage: CompilationStepLog['stage'],
    status: CompilationStepLog['status'],
    message: string,
    output?: any
  ) => {
    logs.push({
      stage,
      status,
      message,
      timestamp: new Date().toISOString(),
      output,
    });
  };

  try {
    if (!apiKey) {
      throw new Error('API Key is required to call Gemini API.');
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: modelName,
      generationConfig: { responseMimeType: 'application/json' },
    });

    // ----------------------------------------------------
    // STAGE 1: Intent Extraction
    // ----------------------------------------------------
    logStep('INTENT', 'PENDING', 'Extracting high-level user intent...');
    const stage1Response = await model.generateContent([
      { text: INTENT_EXTRACTION_SYSTEM_PROMPT },
      { text: `User Prompt: "${userPrompt}"` },
    ]);
    const stage1Text = stage1Response.response.text();
    let metadata: any;
    try {
      metadata = JSON.parse(cleanJsonString(stage1Text));
      logStep('INTENT', 'SUCCESS', 'Extracted intent successfully.', metadata);
    } catch (e: any) {
      logStep('INTENT', 'FAILED', 'Failed to parse Intent Extraction JSON: ' + e.message, stage1Text);
      throw new Error('Intent Extraction phase failed: Invalid JSON returned.');
    }

    // ----------------------------------------------------
    // STAGE 2: System Design Layer
    // ----------------------------------------------------
    logStep('DESIGN', 'PENDING', 'Designing application architecture based on intent...');
    const stage2Response = await model.generateContent([
      { text: SYSTEM_DESIGN_SYSTEM_PROMPT },
      { text: `Application Intent: ${JSON.stringify(metadata, null, 2)}` },
    ]);
    const stage2Text = stage2Response.response.text();
    let systemDesign: any;
    try {
      systemDesign = JSON.parse(cleanJsonString(stage2Text));
      logStep('DESIGN', 'SUCCESS', 'Designed system architecture successfully.', systemDesign);
    } catch (e: any) {
      logStep('DESIGN', 'FAILED', 'Failed to parse System Design JSON: ' + e.message, stage2Text);
      throw new Error('System Design phase failed: Invalid JSON returned.');
    }

    // ----------------------------------------------------
    // STAGE 3: Schema Generation
    // ----------------------------------------------------
    logStep('SCHEMA', 'PENDING', 'Generating detailed configuration schemas (UI, API, DB, Auth)...');
    const stage3Response = await model.generateContent([
      { text: SCHEMA_GENERATION_SYSTEM_PROMPT },
      { text: `System Architecture: ${JSON.stringify(systemDesign, null, 2)}` },
    ]);
    const stage3Text = stage3Response.response.text();
    let fullConfig: any;
    try {
      const generatedSchema = JSON.parse(cleanJsonString(stage3Text));
      // Construct complete config
      fullConfig = {
        metadata,
        database: generatedSchema.database,
        api: generatedSchema.api,
        ui: generatedSchema.ui,
        auth: generatedSchema.auth,
      };
      logStep('SCHEMA', 'SUCCESS', 'Generated initial schemas successfully.', fullConfig);
    } catch (e: any) {
      logStep('SCHEMA', 'FAILED', 'Failed to parse Schema Generation JSON: ' + e.message, stage3Text);
      throw new Error('Schema Generation phase failed: Invalid JSON returned.');
    }

    // ----------------------------------------------------
    // STAGE 4 & 5: Validation & Repair Loop
    // ----------------------------------------------------
    logStep('VALIDATION', 'PENDING', 'Running structural and cross-layer validation checks...');
    let validation = validateAppConfig(fullConfig);

    if (validation.valid) {
      logStep('VALIDATION', 'SUCCESS', 'Validation passed on first attempt!');
      return {
        success: true,
        metadata,
        systemDesign,
        config: fullConfig as AppConfig,
        errors: [],
        repairAttempts: 0,
        logs,
        latency: Date.now() - startTime,
      };
    }

    logStep('VALIDATION', 'FAILED', `Validation failed with ${validation.errors.length} error(s). Booting Repair Engine...`, validation.errors);

    // Run repair engine
    while (repairAttempts < maxRepairs && !validation.valid) {
      repairAttempts++;
      logStep('REPAIR', 'REPAIRING', `Repair Attempt #${repairAttempts} in progress...`);

      const repairPrompt = `
User Prompt: "${userPrompt}"
Current Schema JSON:
${JSON.stringify(fullConfig, null, 2)}

Validation Errors to Fix:
${JSON.stringify(validation.errors, null, 2)}
      `;

      try {
        const repairResponse = await model.generateContent([
          { text: REPAIR_ENGINE_SYSTEM_PROMPT },
          { text: repairPrompt },
        ]);
        const repairedText = repairResponse.response.text();
        const repairedConfig = JSON.parse(cleanJsonString(repairedText));

        fullConfig = repairedConfig;
        logStep('REPAIR', 'SUCCESS', `Attempt #${repairAttempts} completed. Re-running validation...`, fullConfig);

        validation = validateAppConfig(fullConfig);
        if (validation.valid) {
          logStep('VALIDATION', 'SUCCESS', `Validation passed after ${repairAttempts} repair(s)!`);
          return {
            success: true,
            metadata,
            systemDesign,
            config: fullConfig as AppConfig,
            errors: [],
            repairAttempts,
            logs,
            latency: Date.now() - startTime,
          };
        } else {
          logStep('VALIDATION', 'FAILED', `Attempt #${repairAttempts} validation failed. Errors remaining: ${validation.errors.length}`, validation.errors);
        }
      } catch (err: any) {
        logStep('REPAIR', 'FAILED', `Repair Attempt #${repairAttempts} crashed: ${err.message}`);
      }
    }

    // If we reach here, we failed to fully compile/repair
    logStep('COMPLETE', 'FAILED', `Compilation failed after ${repairAttempts} repair attempt(s).`);
    return {
      success: false,
      metadata,
      systemDesign,
      config: fullConfig,
      errors: validation.errors,
      repairAttempts,
      logs,
      latency: Date.now() - startTime,
    };
  } catch (error: any) {
    logStep('COMPLETE', 'FAILED', `Pipeline compilation halted with fatal error: ${error.message}`);
    return {
      success: false,
      errors: [
        {
          layer: 'CROSS_LAYER',
          type: 'FATAL_COMPILER_ERROR',
          message: error.message,
          path: '',
        },
      ],
      repairAttempts,
      logs,
      latency: Date.now() - startTime,
    };
  }
}
