'use client';

import React, { useState, useEffect } from 'react';
import AppRuntime from '@/components/runtime';
import { 
  Cpu, 
  Settings, 
  Terminal, 
  Compass, 
  Code, 
  Play, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  RefreshCw,
  Search,
  Key,
  Database,
  ShieldAlert,
  BarChart3,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import { CompilationResult, CompilationStepLog } from '@/lib/compiler';
import { EvalReport, EvalResult, EVALUATION_DATASET } from '@/lib/evaluator';
import { mockCrmSchema, mockBooksSchema, mockExpenseSchema } from '@/lib/mockSchemas';

export default function Home() {
  // --- Workspace & Sandbox State ---
  const [activeMode, setActiveMode] = useState<'sandbox' | 'evaluator'>('sandbox');
  const [demoMode, setDemoMode] = useState<boolean>(true);
  
  // --- Prompt & Input State ---
  const [prompt, setPrompt] = useState<string>('');
  const [apiKey, setApiKey] = useState<string>('');
  const [modelName, setModelName] = useState<string>('gemini-2.0-flash');
  const [maxRepairs, setMaxRepairs] = useState<number>(3);
  const [isCompiling, setIsCompiling] = useState<boolean>(false);
  const [compilationProgress, setCompilationProgress] = useState<CompilationStepLog[]>([]);

  // --- Output State ---
  const [compileResult, setCompileResult] = useState<CompilationResult | null>(null);
  const [schemaTab, setSchemaTab] = useState<'ui' | 'api' | 'db' | 'auth' | 'logs'>('ui');

  // --- Evaluator State ---
  const [evalReport, setEvalReport] = useState<EvalReport | null>(null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [evalProgress, setEvalProgress] = useState<{ current: number; total: number; latestResult?: EvalResult } | null>(null);

  // Load API Key from session storage on mount
  useEffect(() => {
    const savedKey = sessionStorage.getItem('gemini_api_key');
    if (savedKey) setApiKey(savedKey);
  }, []);

  const saveApiKey = (key: string) => {
    setApiKey(key);
    sessionStorage.setItem('gemini_api_key', key);
  };

  // --- Trigger Compiler ---
  const handleCompile = async (overridePrompt?: string) => {
    const targetPrompt = overridePrompt || prompt;
    if (!targetPrompt.trim()) return;

    setIsCompiling(true);
    setCompileResult(null);
    setCompilationProgress([]);

    if (demoMode) {
      // Choose which mock schema to load based on keywords in prompt
      const pLower = targetPrompt.toLowerCase();
      let selectedMock = mockCrmSchema;
      let mockName = "Enterprise CRM";
      if (pLower.includes('book') || pLower.includes('shelf') || pLower.includes('read')) {
        selectedMock = mockBooksSchema;
        mockName = "Bookshelf & Reviews";
      } else if (pLower.includes('expense') || pLower.includes('receipt') || pLower.includes('payout')) {
        selectedMock = mockExpenseSchema;
        mockName = "Corporate Expenses";
      }

      // Simulate step-by-step pipeline logging
      const stages: { stage: CompilationStepLog['stage']; msg: string; successMsg: string }[] = [
        { stage: 'INTENT', msg: 'Parsing user prompt for intents and roles...', successMsg: 'Extracted high-level metadata and user roles successfully.' },
        { stage: 'DESIGN', msg: 'Designing application entities and database relations...', successMsg: 'Designed tables, pages, and API routing schemas.' },
        { stage: 'SCHEMA', msg: 'Generating strict UI components and JSON configurations...', successMsg: 'UI/API/DB/Auth schemas successfully generated.' },
        { stage: 'VALIDATION', msg: 'Verifying cross-layer dependencies and validation rules...', successMsg: 'Validation passed successfully. No anomalies found.' }
      ];

      let currentLogs: CompilationStepLog[] = [];
      
      for (let i = 0; i < stages.length; i++) {
        const step = stages[i];
        // 1. Log Pending
        currentLogs = [
          ...currentLogs,
          { stage: step.stage, status: 'PENDING', message: step.msg, timestamp: new Date().toISOString() }
        ];
        setCompilationProgress(currentLogs);
        
        // Wait 800ms
        await new Promise((r) => setTimeout(r, 800));
        
        // 2. Log Success
        currentLogs = currentLogs.map((l) => 
          l.stage === step.stage 
            ? { ...l, status: 'SUCCESS', message: step.successMsg } 
            : l
        );
        setCompilationProgress(currentLogs);
      }

      // Final completed log
      currentLogs = [
        ...currentLogs,
        { stage: 'COMPLETE', status: 'SUCCESS', message: `Compilation successfully completed for ${mockName}!`, timestamp: new Date().toISOString() }
      ];
      setCompilationProgress(currentLogs);

      // Construct Mock Compilation Result
      const mockResult: CompilationResult = {
        success: true,
        metadata: selectedMock.metadata,
        systemDesign: {
          entities: selectedMock.database.tables.map(t => ({ name: t.name, fields: t.fields })),
          pages: selectedMock.ui.pages.map(p => ({ id: p.id, title: p.title, roles: p.roles })),
          endpoints: selectedMock.api.endpoints
        },
        config: selectedMock,
        errors: [],
        repairAttempts: 0,
        logs: currentLogs,
        latency: 3200
      };

      setCompileResult(mockResult);
      setIsCompiling(false);
      return;
    }

    // Local simulated logging before API completes
    const addLocalLog = (stage: CompilationStepLog['stage'], status: CompilationStepLog['status'], message: string) => {
      setCompilationProgress((prev) => [
        ...prev,
        { stage, status, message, timestamp: new Date().toISOString() },
      ]);
    };

    addLocalLog('INTENT', 'PENDING', 'Contacting Gemini API...');

    try {
      const res = await fetch('/api/compile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: targetPrompt,
          apiKey,
          modelName,
          maxRepairs,
        }),
      });

      const data: CompilationResult = await res.json();
      setCompileResult(data);
      if (data.logs) {
        setCompilationProgress(data.logs);
      }
      if (!data.success) {
        setSchemaTab('logs');
      }
    } catch (err: any) {
      addLocalLog('COMPLETE', 'FAILED', 'Pipeline halted with unexpected error: ' + err.message);
    } finally {
      setIsCompiling(false);
    }
  };

  // --- Trigger Full Evaluation ---
  const handleEvaluate = async () => {
    setIsEvaluating(true);
    setEvalReport(null);
    setEvalProgress({ current: 0, total: EVALUATION_DATASET.length });

    try {
      const res = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey, modelName }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Evaluation failed.');
      }

      const report: EvalReport = await res.json();
      setEvalReport(report);
    } catch (err: any) {
      alert('Evaluation failed: ' + err.message);
    } finally {
      setIsEvaluating(false);
      setEvalProgress(null);
    }
  };

  // --- Prepopulate Example Prompts ---
  const loadExample = (exPrompt: string) => {
    setPrompt(exPrompt);
    setActiveMode('sandbox');
  };

  // --- Stepper rendering ---
  const renderStepper = () => {
    const steps = [
      { id: 'INTENT', label: 'Intent Extraction', desc: 'Parse user requirements' },
      { id: 'DESIGN', label: 'System Design', desc: 'App architecture outline' },
      { id: 'SCHEMA', label: 'Schema Generation', desc: 'Synthesize DB, API, UI, Auth schemas' },
      { id: 'VALIDATION', label: 'Verification & Refinement', desc: 'Rule check & semantic links' },
      { id: 'REPAIR', label: 'Repair Engine', desc: 'Intelligent correction loop' },
    ];

    return (
      <div className="space-y-4">
        <h3 className="text-xs uppercase font-bold tracking-wider text-slate-550 flex items-center gap-1.5 mb-3">
          <Terminal className="w-3.5 h-3.5 text-indigo-400" />
          Pipeline Stage Progression
        </h3>
        <div className="relative border-l border-slate-800 ml-3.5 pl-5 space-y-5">
          {steps.map((step) => {
            const logs = compilationProgress.filter((l) => l.stage === step.id);
            const isCompleted = logs.some((l) => l.status === 'SUCCESS');
            const isFailed = logs.some((l) => l.status === 'FAILED');
            const isPending = logs.some((l) => l.status === 'PENDING' || l.status === 'REPAIRING');

            let dotColor = 'bg-slate-800 border-slate-700';
            let titleColor = 'text-slate-500';
            let shadowClass = '';

            if (isCompleted) {
              dotColor = 'bg-emerald-500 border-emerald-450';
              titleColor = 'text-slate-200';
            } else if (isFailed) {
              dotColor = 'bg-rose-500 border-rose-450';
              titleColor = 'text-rose-400';
            } else if (isPending) {
              dotColor = 'bg-indigo-500 border-indigo-450 active-step-glow';
              titleColor = 'text-indigo-400';
            }

            return (
              <div key={step.id} className="relative group">
                {/* Stepper bullet */}
                <span className={`absolute -left-[27px] top-1 w-3 h-3 rounded-full border-2 ${dotColor} ${shadowClass}`} />
                <div>
                  <h4 className={`text-xs font-bold ${titleColor} transition-colors`}>{step.label}</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">{step.desc}</p>
                  
                  {/* Local log messages */}
                  {logs.length > 0 && (
                    <div className="mt-2 p-2.5 rounded-lg bg-slate-950/80 border border-slate-900 font-mono text-[10px] text-slate-400 space-y-1 max-h-32 overflow-y-auto">
                      {logs.map((log, idx) => (
                        <div key={idx} className="flex gap-2">
                          <span className={`font-bold ${
                            log.status === 'SUCCESS' ? 'text-emerald-500' :
                            log.status === 'FAILED' ? 'text-rose-500' :
                            'text-indigo-400'
                          }`}>
                            [{log.status}]
                          </span>
                          <span className="text-slate-350">{log.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans selection:bg-indigo-500/35 selection:text-white">
      {/* 1. Header Navigation */}
      <header className="px-6 py-4 border-b border-slate-900 bg-slate-950/60 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-indigo-500 to-cyan-500 rounded-xl shadow-lg shadow-indigo-500/10 text-white">
            <Cpu className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h1 className="text-md font-bold text-white tracking-tight flex items-center gap-1.5">
              AI Software Compiler
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[9px] font-bold text-indigo-450 tracking-normal uppercase">
                v1.2
              </span>
            </h1>
            <p className="text-xs text-slate-500">Natural Language &rarr; Executable App Spec</p>
          </div>
        </div>

        {/* Tab switchers */}
        <div className="flex gap-2 bg-slate-900/60 border border-slate-850 p-1 rounded-xl">
          <button
            onClick={() => setActiveMode('sandbox')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeMode === 'sandbox'
                ? 'bg-indigo-650/20 border border-indigo-500/20 text-indigo-450'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Sandbox Playground
          </button>
          <button
            onClick={() => setActiveMode('evaluator')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeMode === 'evaluator'
                ? 'bg-indigo-650/20 border border-indigo-500/20 text-indigo-450'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Evaluator Board
          </button>
        </div>
      </header>

      {/* 2. Main Dashboard Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[300px_1fr] h-[calc(100vh-68px)] overflow-hidden">
        {/* Left Settings Sidebar */}
        <aside className="border-r border-slate-900 bg-slate-950 p-6 flex flex-col gap-6 overflow-y-auto shrink-0 select-none">
          {/* Settings Section */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-550 flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-slate-500" />
              Settings
            </h3>

            {/* Demo Mode Toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-indigo-400">Offline Demo Mode</span>
                <span className="text-[9px] text-slate-500">No API Key required</span>
              </div>
              <input
                type="checkbox"
                checked={demoMode}
                onChange={(e) => setDemoMode(e.target.checked)}
                className="rounded border-slate-700 bg-slate-900 text-indigo-650 focus:ring-indigo-500 h-4 w-4 cursor-pointer"
              />
            </div>
            
            {/* API Key */}
            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1.5 flex justify-between">
                <span>Gemini API Key</span>
                {apiKey ? (
                  <span className="text-emerald-500 font-bold lowercase flex items-center gap-0.5">
                    ● loaded
                  </span>
                ) : (
                  <span className="text-rose-500 font-bold lowercase flex items-center gap-0.5">
                    ● missing
                  </span>
                )}
              </label>
              <div className="relative rounded-lg overflow-hidden border border-slate-800 bg-slate-900/50">
                <input
                  type="password"
                  placeholder="Paste AI key..."
                  value={apiKey}
                  onChange={(e) => saveApiKey(e.target.value)}
                  className="w-full bg-transparent px-3 py-2 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
                />
                <Key className="absolute right-2.5 top-2.5 w-3.5 h-3.5 text-slate-650 pointer-events-none" />
              </div>
              <p className="text-[9px] text-slate-500 mt-1 flex items-center gap-1">
                <Info className="w-2.5 h-2.5 text-indigo-400" />
                Key is stored locally in browser session storage.
              </p>
            </div>

            {/* Model configuration */}
            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1.5">Model Engine</label>
              <select
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                className="w-full bg-slate-900/50 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="gemini-2.0-flash">Gemini 2.0 Flash (Recommended)</option>
                <option value="gemini-2.0-pro-exp">Gemini 2.0 Pro Experimental</option>
                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
              </select>
            </div>

            {/* Max repairs */}
            <div>
              <label className="block text-[10px] font-bold text-slate-450 uppercase mb-1.5">Max Repair Loops</label>
              <input
                type="number"
                min="0"
                max="5"
                value={maxRepairs}
                onChange={(e) => setMaxRepairs(Number(e.target.value))}
                className="w-full bg-slate-900/50 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Quick Sandbox Templates */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-550 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-slate-500" />
              Task Templates
            </h3>
            
            <button
              onClick={() => loadExample('Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics.')}
              className="w-full text-left p-3 rounded-xl bg-slate-900/40 hover:bg-slate-900 border border-slate-850 hover:border-slate-750 transition-all text-xs flex flex-col gap-1 cursor-pointer group"
            >
              <span className="font-bold text-slate-300 group-hover:text-indigo-400 transition-colors">Enterprise CRM</span>
              <span className="text-[10px] text-slate-500 line-clamp-2">Contacts, payments, role gates, analytics.</span>
            </button>
            <button
              onClick={() => loadExample('Build a digital bookshelf where users catalog books, write reviews, mark reading status, and see visual charts of genres read.')}
              className="w-full text-left p-3 rounded-xl bg-slate-900/40 hover:bg-slate-900 border border-slate-850 hover:border-slate-750 transition-all text-xs flex flex-col gap-1 cursor-pointer group"
            >
              <span className="font-bold text-slate-300 group-hover:text-indigo-400 transition-colors">Book Reviews Manager</span>
              <span className="text-[10px] text-slate-500 line-clamp-2">Shelves, read statuses, ratings, genre pie chart.</span>
            </button>
            <button
              onClick={() => loadExample('Build an expense tracker for corporate employees to submit receipts, managers to approve expenses, and finance teams to trigger payouts.')}
              className="w-full text-left p-3 rounded-xl bg-slate-900/40 hover:bg-slate-900 border border-slate-850 hover:border-slate-750 transition-all text-xs flex flex-col gap-1 cursor-pointer group"
            >
              <span className="font-bold text-slate-300 group-hover:text-indigo-400 transition-colors">Corp Expense Approvals</span>
              <span className="text-[10px] text-slate-500 line-clamp-2">Receipt logs, approval flows, payouts, roles.</span>
            </button>
          </div>
        </aside>

        {/* Right Dashboard Workspace */}
        <main className="overflow-y-auto flex flex-col bg-slate-950">
          
          {/* MODE 1: SANDBOX PLAYGROUND */}
          {activeMode === 'sandbox' && (
            <div className="p-6 flex-1 flex flex-col gap-6 max-w-7xl mx-auto w-full">
              {/* Prompt Input Box */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-850 shadow-xl space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Code className="w-4 h-4 text-indigo-400" />
                    Application Compiler Prompt
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">Describe the application you want to compile. The system will build full databases, API end-points, forms, and permission models.</p>
                </div>
                <textarea
                  placeholder="e.g. Build a CRM with login, contacts, dashboard, role-based access, and premium plan with payments. Admins can see analytics."
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  disabled={isCompiling}
                  className="w-full h-24 bg-slate-950/60 border border-slate-800 rounded-xl p-4 text-sm text-slate-100 placeholder-slate-650 focus:outline-none focus:border-indigo-500/80 resize-none transition-colors"
                />
                
                <div className="flex justify-between items-center gap-3">
                  {demoMode ? (
                    <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1.5 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-lg">
                      <CheckCircle2 className="w-3.5 h-3.5 animate-pulse" />
                      Offline Demo Mode Active (No API Key Required)
                    </span>
                  ) : !apiKey ? (
                    <span className="text-[10px] text-amber-500 font-semibold flex items-center gap-1 bg-amber-500/10 border border-amber-500/20 px-3 py-1.5 rounded-lg">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Gemini API Key missing! Check settings.
                    </span>
                  ) : null}
                  <div className="flex-1" />
                  <button
                    onClick={() => handleCompile()}
                    disabled={isCompiling || (!demoMode && !apiKey)}
                    className="px-5 py-2 rounded-xl bg-indigo-650 hover:bg-indigo-600 disabled:bg-slate-900 text-white disabled:text-slate-500 text-xs font-semibold border border-indigo-550 disabled:border-slate-800 shadow transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    {isCompiling ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Compiling Pipeline...
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Compile App
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Progress and Results Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-6 items-start">
                
                {/* Stepper column (always active if compiling or has compile results) */}
                {(isCompiling || compileResult) && (
                  <div className="p-6 rounded-2xl bg-slate-900/30 border border-slate-850/80 backdrop-blur-md space-y-6">
                    {renderStepper()}
                  </div>
                )}

                {/* Compiler Output Section */}
                {compileResult && (
                  <div className="space-y-6">
                    {/* Compilation status alert */}
                    {compileResult.success ? (
                      <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex gap-3 text-emerald-400">
                        <CheckCircle2 className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="text-xs font-bold">Successfully Compiled!</p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            Latency: {(compileResult.latency / 1000).toFixed(2)}s | 
                            Repairs needed: {compileResult.repairAttempts}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 flex gap-3 text-rose-450">
                        <XCircle className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="text-xs font-bold">Compilation Failed</p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            Failed to resolve validation checks within {maxRepairs} repair attempt(s).
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Tabs area */}
                    <div className="flex flex-col gap-6">
                      
                      {/* Sub-schemas view */}
                      <div className="flex-1 p-5 rounded-2xl bg-slate-900/30 border border-slate-850 flex flex-col h-[520px]">
                        <div className="flex bg-slate-950 border border-slate-850 p-0.5 rounded-lg mb-4">
                          <button
                            onClick={() => setSchemaTab('ui')}
                            className={`flex-1 py-1 rounded text-[10px] font-semibold transition-colors ${schemaTab === 'ui' ? 'bg-slate-850 text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`}
                          >
                            UI Schema
                          </button>
                          <button
                            onClick={() => setSchemaTab('api')}
                            className={`flex-1 py-1 rounded text-[10px] font-semibold transition-colors ${schemaTab === 'api' ? 'bg-slate-850 text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`}
                          >
                            API Schema
                          </button>
                          <button
                            onClick={() => setSchemaTab('db')}
                            className={`flex-1 py-1 rounded text-[10px] font-semibold transition-colors ${schemaTab === 'db' ? 'bg-slate-850 text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`}
                          >
                            DB Schema
                          </button>
                          <button
                            onClick={() => setSchemaTab('auth')}
                            className={`flex-1 py-1 rounded text-[10px] font-semibold transition-colors ${schemaTab === 'auth' ? 'bg-slate-850 text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`}
                          >
                            Auth Rules
                          </button>
                          <button
                            onClick={() => setSchemaTab('logs')}
                            className={`flex-1 py-1 rounded text-[10px] font-semibold transition-colors ${schemaTab === 'logs' ? 'bg-slate-850 text-indigo-400' : 'text-slate-400 hover:text-slate-200'}`}
                          >
                            Validators ({compileResult.errors.length})
                          </button>
                        </div>

                        <div className="flex-1 overflow-auto rounded-xl bg-slate-950/80 border border-slate-900/60 p-4 font-mono text-[10px] text-slate-400">
                          {schemaTab === 'ui' && <pre>{JSON.stringify(compileResult.config?.ui, null, 2)}</pre>}
                          {schemaTab === 'api' && <pre>{JSON.stringify(compileResult.config?.api, null, 2)}</pre>}
                          {schemaTab === 'db' && <pre>{JSON.stringify(compileResult.config?.database, null, 2)}</pre>}
                          {schemaTab === 'auth' && <pre>{JSON.stringify(compileResult.config?.auth, null, 2)}</pre>}
                          {schemaTab === 'logs' && (
                            <div className="space-y-4">
                              <span className="font-bold text-slate-200 uppercase tracking-wider text-xs block">Compiler Validation Report</span>
                              {compileResult.errors.length === 0 ? (
                                <div className="text-emerald-450 flex items-center gap-1.5">
                                  <CheckCircle2 className="w-4 h-4" />
                                  Semantics match perfectly! Cross-layer fields aligned.
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {compileResult.errors.map((e, idx) => (
                                    <div key={idx} className="p-3 bg-rose-500/5 rounded-lg border border-rose-500/10 flex flex-col gap-1">
                                      <div className="flex items-center justify-between text-rose-400 font-bold uppercase text-[9px]">
                                        <span>{e.layer} &middot; {e.type}</span>
                                        <span className="text-slate-500 font-normal">path: {e.path}</span>
                                      </div>
                                      <p className="text-[10px] text-slate-350">{e.message}</p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Interactive Runtime View */}
                      {compileResult.success && compileResult.config && (
                        <div className="flex-1 h-[520px]">
                          <AppRuntime config={compileResult.config} />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MODE 2: SYSTEM EVALUATOR */}
          {activeMode === 'evaluator' && (
            <div className="p-6 flex-1 flex flex-col gap-6 max-w-7xl mx-auto w-full">
              
              {/* Evaluator dashboard header */}
              <div className="p-6 rounded-2xl bg-slate-900/30 border border-slate-850 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-indigo-400" />
                    System Evaluation Framework
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">Benchmarking the compiler's resilience, accuracy, and latency metrics against a 20-prompt dataset.</p>
                </div>
                <button
                  onClick={handleEvaluate}
                  disabled={isEvaluating || !apiKey}
                  className="px-5 py-2.5 bg-indigo-650 hover:bg-indigo-600 disabled:bg-slate-900 border border-indigo-550 disabled:border-slate-850 text-white disabled:text-slate-550 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  {isEvaluating ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Running Benchmark...
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      Run 20-Prompt Suite
                    </>
                  )}
                </button>
              </div>

              {/* Progress status */}
              {isEvaluating && evalProgress && (
                <div className="p-5 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 flex flex-col gap-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-indigo-450">Compiling dataset...</span>
                    <span className="text-slate-400">{evalProgress.current} / {evalProgress.total}</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                    <div 
                      style={{ width: `${(evalProgress.current / evalProgress.total) * 100}%` }}
                      className="bg-indigo-500 h-full transition-all duration-300"
                    />
                  </div>
                  <p className="text-[10px] text-slate-550">Please do not close this tab. Evaluator is triggering the pipeline for each prompt.</p>
                </div>
              )}

              {/* Report Summary Cards */}
              {evalReport && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="p-5 rounded-2xl bg-slate-900/30 border border-slate-850 text-center flex flex-col items-center justify-center">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Success Rate</p>
                    <p className="text-4xl font-extrabold text-white mt-2">{evalReport.overallSuccessRate.toFixed(0)}%</p>
                    <p className="text-[10px] text-slate-450 mt-1">Passing validation &amp; repairs</p>
                  </div>
                  <div className="p-5 rounded-2xl bg-slate-900/30 border border-slate-850 text-center flex flex-col items-center justify-center">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Average Latency</p>
                    <p className="text-4xl font-extrabold text-white mt-2">{(evalReport.averageLatency / 1000).toFixed(1)}s</p>
                    <p className="text-[10px] text-slate-450 mt-1">Total compiler runtime</p>
                  </div>
                  <div className="p-5 rounded-2xl bg-slate-900/30 border border-slate-850 text-center flex flex-col items-center justify-center">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Average repairs</p>
                    <p className="text-4xl font-extrabold text-white mt-2">{evalReport.averageRepairs.toFixed(1)}</p>
                    <p className="text-[10px] text-slate-450 mt-1">Localized corrections per prompt</p>
                  </div>
                </div>
              )}

              {/* Dataset listing */}
              <div className="rounded-2xl border border-slate-850 bg-slate-900/20 overflow-hidden shadow-xl">
                <div className="px-5 py-4 border-b border-slate-850 bg-slate-900/40">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Evaluation Dataset &amp; Results</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-900/40 text-slate-500 border-b border-slate-850 uppercase font-semibold text-[10px]">
                        <th className="px-5 py-3 w-12">ID</th>
                        <th className="px-5 py-3 w-28">Category</th>
                        <th className="px-5 py-3">Prompt</th>
                        <th className="px-5 py-3 text-center w-24">Status</th>
                        <th className="px-5 py-3 text-right w-24">Latency</th>
                        <th className="px-5 py-3 text-right w-24">Repairs</th>
                        <th className="px-5 py-3 text-center w-28">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-850/60 text-slate-300">
                      {EVALUATION_DATASET.map((scenario) => {
                        const result = evalReport?.results?.find(r => r.scenario.id === scenario.id);
                        return (
                          <tr key={scenario.id} className="hover:bg-slate-900/10 transition-colors">
                            <td className="px-5 py-4 font-mono font-bold text-slate-500">{scenario.id}</td>
                            <td className="px-5 py-4">
                              <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                scenario.category === 'REAL' ? 'bg-indigo-950 text-indigo-400 border border-indigo-900/40' :
                                scenario.category === 'VAGUE' ? 'bg-amber-950 text-amber-400 border border-amber-900/40' :
                                scenario.category === 'CONFLICTING' ? 'bg-rose-950 text-rose-450 border border-rose-900/40' :
                                'bg-cyan-950 text-cyan-400 border border-cyan-900/40'
                              }`}>
                                {scenario.category}
                              </span>
                            </td>
                            <td className="px-5 py-4 max-w-sm truncate">{scenario.prompt}</td>
                            <td className="px-5 py-4 text-center">
                              {result ? (
                                result.success ? (
                                  <span className="text-emerald-500 font-semibold flex items-center justify-center gap-1">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Passed
                                  </span>
                                ) : (
                                  <span className="text-rose-500 font-semibold flex items-center justify-center gap-1">
                                    <XCircle className="w-3.5 h-3.5" />
                                    Failed
                                  </span>
                                )
                              ) : (
                                <span className="text-slate-650">Untested</span>
                              )}
                            </td>
                            <td className="px-5 py-4 text-right font-mono text-slate-400">
                              {result ? `${(result.latency / 1000).toFixed(1)}s` : '-'}
                            </td>
                            <td className="px-5 py-4 text-right font-mono text-slate-400">
                              {result ? result.repairAttempts : '-'}
                            </td>
                            <td className="px-5 py-4 text-center">
                              <button
                                onClick={() => {
                                  setPrompt(scenario.prompt);
                                  setActiveMode('sandbox');
                                  handleCompile(scenario.prompt);
                                }}
                                className="px-2.5 py-1 text-[10px] font-semibold bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/25 rounded-md transition-colors cursor-pointer"
                              >
                                Run Sandbox
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

        </main>
      </div>
    </div>
  );
}
