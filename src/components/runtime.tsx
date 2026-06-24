'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { AppConfig, UiComponent, ValidationError } from '../lib/schemas';
import { 
  Database, 
  Terminal, 
  Shield, 
  Play, 
  Plus, 
  AlertTriangle, 
  RefreshCw,
  TrendingUp,
  FileText,
  Layers
} from 'lucide-react';

interface RuntimeProps {
  config: AppConfig;
  onValidationError?: (errors: ValidationError[]) => void;
}

interface ApiLog {
  id: string;
  method: string;
  path: string;
  status: number;
  request: any;
  response: any;
  latency: number;
  timestamp: string;
}

interface SubComponentProps {
  currentUserRole: string;
  refreshTrigger: number;
  db: any;
  callSimulatedApi: (endpointId: string, payload?: any) => Promise<any>;
  setRefreshTrigger: React.Dispatch<React.SetStateAction<number>>;
}

// ====================================================
// Top-Level Custom Hook to Fetch Component Data
// ====================================================
function useComponentData(
  apiEndpointId: string | undefined,
  currentUserRole: string,
  refreshTrigger: number,
  db: any,
  callSimulatedApi: (endpointId: string, payload?: any) => Promise<any>
) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!apiEndpointId) return;
      setLoading(true);
      setError(null);
      try {
        const res = await callSimulatedApi(apiEndpointId);
        setData(res);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [apiEndpointId, currentUserRole, refreshTrigger, db]);

  return { data, loading, error };
}

// ====================================================
// Sub-Components for Safe Hooks Rendering
// ====================================================

// 1. Stats Card component
function StatsCardComponent({ st, subProps }: { st: any; subProps: SubComponentProps }) {
  const { data, loading } = useComponentData(
    st.apiEndpoint,
    subProps.currentUserRole,
    subProps.refreshTrigger,
    subProps.db,
    subProps.callSimulatedApi
  );

  let val = loading ? '...' : '0';
  if (data) {
    if (Array.isArray(data)) {
      val = String(data.length);
    } else if (typeof data === 'object') {
      val = String(data[st.valueKey] ?? '0');
    } else {
      val = String(data);
    }
  }

  return (
    <div className="p-4 rounded-xl bg-gradient-to-br from-slate-800/60 to-slate-900/60 border border-slate-700/60 flex items-center justify-between shadow-lg">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{st.label}</p>
        <p className="text-2xl font-bold text-white mt-1">{val}</p>
      </div>
      <div className="p-3 bg-indigo-500/10 rounded-lg text-indigo-400">
        <TrendingUp className="w-5 h-5" />
      </div>
    </div>
  );
}

// 2. Stats Grid component
function StatsGridComponent({ comp, subProps }: { comp: UiComponent; subProps: SubComponentProps }) {
  const stats = comp.props?.stats || [];
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {stats.map((st, idx) => (
        <StatsCardComponent key={idx} st={st} subProps={subProps} />
      ))}
    </div>
  );
}

// 3. Table component
function TableComponent({ comp, subProps }: { comp: UiComponent; subProps: SubComponentProps }) {
  const props = comp.props || {};
  const { data, loading, error } = useComponentData(
    props.apiEndpoint,
    subProps.currentUserRole,
    subProps.refreshTrigger,
    subProps.db,
    subProps.callSimulatedApi
  );
  const columns = props.columns || [];

  return (
    <div className="mb-6 rounded-xl bg-slate-850 border border-slate-750/70 overflow-hidden shadow-xl">
      <div className="px-5 py-4 border-b border-slate-750/70 bg-slate-800/30 flex justify-between items-center">
        <h3 className="text-md font-semibold text-slate-100">{comp.title}</h3>
        {loading && <RefreshCw className="w-4 h-4 text-slate-400 animate-spin" />}
      </div>
      <div className="overflow-x-auto">
        {error ? (
          <div className="p-5 text-center text-rose-400 text-sm flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Failed to fetch data: {error}
          </div>
        ) : !data || data.length === 0 ? (
          <div className="p-8 text-center text-slate-500 text-sm">
            No data available.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/40 text-slate-400 text-xs font-semibold uppercase border-b border-slate-750/60">
                {columns.map((c) => (
                  <th key={c.key} className="px-5 py-3">{c.label}</th>
                ))}
                {props.actions && <th className="px-5 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-750/50 text-sm text-slate-300">
              {data.map((row: any, idx: number) => (
                <tr key={row.id || idx} className="hover:bg-slate-800/20 transition-colors">
                  {columns.map((c) => (
                    <td key={c.key} className="px-5 py-4 font-mono text-xs max-w-xs truncate">
                      {typeof row[c.key] === 'boolean' 
                        ? (row[c.key] ? 'Yes' : 'No') 
                        : String(row[c.key] ?? '')}
                    </td>
                  ))}
                  {props.actions && (
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        {props.actions.map((act, actIdx) => (
                          <button
                            key={actIdx}
                            onClick={async () => {
                              if (act.type === 'api_call') {
                                try {
                                  await subProps.callSimulatedApi(act.target, { id: row.id });
                                  if (act.successMessage) alert(act.successMessage);
                                  if (act.onSuccess === 'refresh') subProps.setRefreshTrigger(t => t + 1);
                                } catch (err: any) {
                                  alert('Action failed: ' + err.message);
                                }
                              }
                            }}
                            className="px-2.5 py-1 text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded-md transition-colors"
                          >
                            {act.target.toLowerCase().includes('delete') ? 'Delete' : 'Execute'}
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// 4. Form component
function FormComponent({ comp, subProps }: { comp: UiComponent; subProps: SubComponentProps }) {
  const props = comp.props || {};
  const fields = props.fields || [];
  const [inputs, setInputs] = useState<{ [key: string]: any }>({});

  const handleInputChange = (fieldName: string, value: any) => {
    setInputs((prev) => ({
      ...prev,
      [fieldName]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!props.apiEndpoint) return;
    try {
      await subProps.callSimulatedApi(props.apiEndpoint, inputs);
      alert(props.submitLabel || 'Form submitted successfully!');
      setInputs({});
      if (props.actions?.[0]) {
        const act = props.actions[0];
        if (act.onSuccess === 'refresh') subProps.setRefreshTrigger(t => t + 1);
      } else {
        subProps.setRefreshTrigger(t => t + 1);
      }
    } catch (err: any) {
      alert('Form submission failed: ' + err.message);
    }
  };

  return (
    <div className="p-5 rounded-xl bg-slate-800/40 border border-slate-700/50 shadow-xl mb-6">
      <h3 className="text-md font-semibold text-slate-100 mb-4">{comp.title}</h3>
      <form onSubmit={handleSubmit} className="space-y-4">
        {fields.map((f) => (
          <div key={f.name}>
            <label className="block text-xs font-semibold text-slate-400 mb-1">
              {f.label} {f.required && <span className="text-rose-400">*</span>}
            </label>
            {f.type === 'select' ? (
              <select
                value={inputs[f.name] ?? ''}
                onChange={(e) => handleInputChange(f.name, e.target.value)}
                required={f.required}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
              >
                <option value="">Select Option</option>
                {f.options?.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
            ) : f.type === 'checkbox' ? (
              <input
                type="checkbox"
                checked={!!inputs[f.name]}
                onChange={(e) => handleInputChange(f.name, e.target.checked)}
                className="rounded border-slate-700 bg-slate-900 text-indigo-650 focus:ring-indigo-500"
              />
            ) : (
              <input
                type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                placeholder={f.placeholder}
                value={inputs[f.name] ?? ''}
                onChange={(e) => handleInputChange(f.name, f.type === 'number' ? Number(e.target.value) : e.target.value)}
                required={f.required}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
              />
            )}
          </div>
        ))}
        <button
          type="submit"
          className="w-full py-2 bg-indigo-650 hover:bg-indigo-600 border border-indigo-550 text-white text-sm font-semibold rounded-lg shadow transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {props.submitLabel || 'Submit'}
        </button>
      </form>
    </div>
  );
}

// 5. Chart component
function ChartComponent({ comp, subProps }: { comp: UiComponent; subProps: SubComponentProps }) {
  const props = comp.props || {};
  const { data, loading } = useComponentData(
    props.apiEndpoint,
    subProps.currentUserRole,
    subProps.refreshTrigger,
    subProps.db,
    subProps.callSimulatedApi
  );
  const keyX = props.dataKeyX || 'name';
  const keyY = props.dataKeyY || 'value';

  return (
    <div className="p-5 rounded-xl bg-slate-800/40 border border-slate-700/50 shadow-xl mb-6 flex flex-col h-72">
      <h3 className="text-md font-semibold text-slate-100 mb-2">{comp.title}</h3>
      {loading ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-400">Loading chart...</div>
      ) : !data || !Array.isArray(data) || data.length === 0 ? (
        <div className="flex-1 flex items-center justify-center text-sm text-slate-500">No chart data available</div>
      ) : (
        <div className="flex-1 w-full relative flex items-end justify-between px-4 pb-6 pt-2 border-b border-l border-slate-700">
          {data.map((item, idx) => {
            const val = Number(item[keyY] || 0);
            const label = String(item[keyX] || '');
            const vals = data.map(d => Number(d[keyY] || 0));
            const maxVal = Math.max(...vals, 1);
            const pct = Math.min((val / maxVal) * 100, 100);

            return (
              <div key={idx} className="flex flex-col items-center flex-1 mx-2 h-full justify-end group relative">
                <div className="absolute bottom-full mb-2 bg-slate-900 border border-indigo-500/30 text-white text-xs px-2 py-1 rounded shadow-lg opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none">
                  {val}
                </div>
                <div 
                  style={{ height: `${pct * 0.8}%` }}
                  className="w-full bg-gradient-to-t from-indigo-650 to-indigo-550 rounded-t-md hover:from-indigo-600 hover:to-indigo-500 transition-all cursor-pointer shadow-md"
                />
                <span className="absolute top-full mt-2 text-[10px] text-slate-400 max-w-[50px] truncate select-none">
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ====================================================
// Main Runtime Orchestrator
// ====================================================
export default function AppRuntime({ config }: RuntimeProps) {
  // --- Simulated Database State ---
  const [db, setDb] = useState<{ [tableName: string]: any[] }>(() => {
    const initialDb: { [tableName: string]: any[] } = {};
    if (config?.database?.tables) {
      config.database.tables.forEach((t) => {
        initialDb[t.name] = [...(t.initialData || [])];
      });
    }
    return initialDb;
  });

  // Re-initialize DB if config changes
  useEffect(() => {
    const initialDb: { [tableName: string]: any[] } = {};
    if (config?.database?.tables) {
      config.database.tables.forEach((t) => {
        initialDb[t.name] = [...(t.initialData || [])];
      });
    }
    setDb(initialDb);
    setApiLogs([]);
  }, [config]);

  // --- Session State ---
  const [currentUserRole, setCurrentUserRole] = useState<string>(
    config?.metadata?.roles?.[0] || 'user'
  );
  const [activePageId, setActivePageId] = useState<string>(
    config?.ui?.layout?.navigation?.[0]?.pageId || 'dashboard'
  );
  
  // --- Logs & Debug State ---
  const [apiLogs, setApiLogs] = useState<ApiLog[]>([]);
  const [activeTab, setActiveTab] = useState<'preview' | 'db' | 'network'>('preview');

  // --- Interaction State ---
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  // --- API Call Simulator ---
  const callSimulatedApi = async (endpointId: string, payload?: any): Promise<any> => {
    const start = Date.now();
    const endpoint = config.api.endpoints.find((e) => e.id === endpointId);
    
    // Simulate natural latency
    const latency = Math.floor(Math.random() * 150) + 50;
    await new Promise((r) => setTimeout(r, latency));

    const logEntry = (status: number, response: any) => {
      const log: ApiLog = {
        id: Math.random().toString(36).substring(7),
        method: endpoint?.method || 'GET',
        path: endpoint?.path || `/api/${endpointId}`,
        status,
        request: payload || null,
        response,
        latency,
        timestamp: new Date().toLocaleTimeString(),
      };
      setApiLogs((prev) => [log, ...prev]);
    };

    if (!endpoint) {
      const err = { error: `Endpoint ${endpointId} not found.` };
      logEntry(404, err);
      throw new Error(err.error);
    }

    // Role-based authorization gate
    if (!endpoint.roles.includes(currentUserRole)) {
      const err = { error: `Forbidden: Role '${currentUserRole}' is unauthorized for this endpoint.` };
      logEntry(403, err);
      throw new Error(err.error);
    }

    // DB Operation simulation
    if (endpoint.dbOperation) {
      const { type, table } = endpoint.dbOperation;
      const tableData = db[table] || [];

      if (type === 'read_all') {
        logEntry(200, tableData);
        return tableData;
      }

      if (type === 'read_one') {
        const id = payload?.id || payload?.queryParams?.id;
        const item = tableData.find((row) => row.id === id || String(row.id) === String(id));
        if (!item) {
          logEntry(404, { error: 'Record not found.' });
          throw new Error('Record not found.');
        }
        logEntry(200, item);
        return item;
      }

      if (type === 'create') {
        const newRecord = {
          id: Math.floor(Math.random() * 1000) + 100,
          ...payload,
          createdAt: new Date().toISOString(),
        };
        setDb((prev) => ({
          ...prev,
          [table]: [...(prev[table] || []), newRecord],
        }));
        logEntry(201, newRecord);
        return newRecord;
      }

      if (type === 'update') {
        const id = payload?.id;
        let updatedRecord = null;
        setDb((prev) => {
          const list = prev[table] || [];
          const newList = list.map((item) => {
            if (item.id === id || String(item.id) === String(id)) {
              updatedRecord = { ...item, ...payload };
              return updatedRecord;
            }
            return item;
          });
          return { ...prev, [table]: newList };
        });
        if (!updatedRecord) {
          logEntry(404, { error: 'Record not found.' });
          throw new Error('Record not found.');
        }
        logEntry(200, updatedRecord);
        return updatedRecord;
      }

      if (type === 'delete') {
        const id = payload?.id;
        setDb((prev) => ({
          ...prev,
          [table]: (prev[table] || []).filter((item) => item.id !== id && String(item.id) !== String(id)),
        }));
        logEntry(200, { success: true });
        return { success: true };
      }
    }

    // Default mock success fallback if no database operations
    const mockResponse = endpoint.response.type === 'array' ? [] : {};
    logEntry(200, mockResponse);
    return mockResponse;
  };

  // Bind props for sub-components
  const subProps: SubComponentProps = useMemo(() => ({
    currentUserRole,
    refreshTrigger,
    db,
    callSimulatedApi,
    setRefreshTrigger
  }), [currentUserRole, refreshTrigger, db]);

  // --- Navigation Gating ---
  const filteredNavigation = useMemo(() => {
    return (config?.ui?.layout?.navigation || []).filter((nav) =>
      nav.roles.includes(currentUserRole)
    );
  }, [config, currentUserRole]);

  // Adjust active page if current role cannot access it
  useEffect(() => {
    const activePageSpec = config?.ui?.pages?.find((p) => p.id === activePageId);
    if (activePageSpec && !activePageSpec.roles.includes(currentUserRole)) {
      const availablePage = config?.ui?.pages?.find((p) => p.roles.includes(currentUserRole));
      if (availablePage) {
        setActivePageId(availablePage.id);
      }
    }
  }, [currentUserRole, config, activePageId]);

  const activePage = useMemo(() => {
    return config?.ui?.pages?.find((p) => p.id === activePageId);
  }, [config, activePageId]);

  // Safe Render Switch for Sub-Components
  const renderComponent = (comp: UiComponent) => {
    const props = comp.props || {};

    switch (comp.type) {
      case 'text':
        return (
          <div key={comp.id} className="mb-4 text-slate-300">
            <h3 className="text-lg font-semibold text-slate-200 mb-1">{comp.title}</h3>
            <p className="text-sm text-slate-400">{props.content}</p>
          </div>
        );

      case 'card':
        return (
          <div key={comp.id} className="p-5 rounded-xl bg-slate-800/40 border border-slate-700/50 backdrop-blur-md">
            <h3 className="text-md font-semibold text-slate-200 mb-2">{comp.title}</h3>
            <p className="text-sm text-slate-400">{props.content}</p>
          </div>
        );

      case 'stats_grid':
        return <StatsGridComponent key={comp.id} comp={comp} subProps={subProps} />;

      case 'table':
        return <TableComponent key={comp.id} comp={comp} subProps={subProps} />;

      case 'form':
        return <FormComponent key={comp.id} comp={comp} subProps={subProps} />;

      case 'chart':
        return <ChartComponent key={comp.id} comp={comp} subProps={subProps} />;

      default:
        return <div key={comp.id} className="text-sm text-slate-400 mb-4">Unsupported component type: {comp.type}</div>;
    }
  };

  // Render Page Content
  const renderActivePage = () => {
    if (!activePage) {
      return (
        <div className="p-8 text-center text-slate-500">
          <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          No pages found or role unauthorized to access.
        </div>
      );
    }

    if (activePage.layout === 'grid') {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activePage.components.map(renderComponent)}
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {activePage.components.map(renderComponent)}
      </div>
    );
  };

  return (
    <div className="w-full h-full flex flex-col bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden min-h-[500px]">
      {/* Simulation Header */}
      <div className="px-6 py-4 bg-slate-900/80 border-b border-slate-800 flex flex-wrap gap-4 items-center justify-between z-10">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-indigo-500/10 rounded-lg text-indigo-400">
            <Play className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h2 className="text-md font-semibold text-white">Live Application Runtime</h2>
            <p className="text-xs text-slate-400">Interact with the dynamically compiled system</p>
          </div>
        </div>

        {/* Runtime Controller Panels */}
        <div className="flex items-center gap-3">
          {/* Role switcher */}
          <div className="flex items-center gap-1.5 bg-slate-850 px-3 py-1.5 rounded-lg border border-slate-750">
            <Shield className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-xs text-slate-400 font-semibold uppercase">Role:</span>
            <select
              value={currentUserRole}
              onChange={(e) => setCurrentUserRole(e.target.value)}
              className="bg-transparent text-xs text-slate-200 border-none outline-none focus:ring-0 cursor-pointer font-semibold uppercase"
            >
              {config?.metadata?.roles?.map((r) => (
                <option key={r} value={r} className="bg-slate-900 text-slate-200 uppercase">
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Tabs selector */}
      <div className="flex bg-slate-900/30 border-b border-slate-850 px-4">
        <button
          onClick={() => setActiveTab('preview')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'preview'
              ? 'border-indigo-550 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          App Preview
        </button>
        <button
          onClick={() => setActiveTab('db')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'db'
              ? 'border-indigo-550 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          Database Inspector
        </button>
        <button
          onClick={() => setActiveTab('network')}
          className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === 'network'
              ? 'border-indigo-550 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          API Logs ({apiLogs.length})
        </button>
      </div>

      {/* Main Sandbox Area */}
      <div className="flex-1 overflow-y-auto p-6 bg-slate-900/10">
        {activeTab === 'preview' && (
          <div className="flex gap-6 h-full">
            {/* Sidebar navigation */}
            <div className="w-56 shrink-0 flex flex-col gap-1 pr-4 border-r border-slate-850/60 hidden sm:flex">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-600 mb-2 pl-2">Navigation</span>
              {filteredNavigation.map((nav) => (
                <button
                  key={nav.pageId}
                  onClick={() => setActivePageId(nav.pageId)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition-all flex items-center gap-2 ${
                    activePageId === nav.pageId
                      ? 'bg-indigo-650/15 border border-indigo-500/20 text-indigo-400'
                      : 'hover:bg-slate-850/50 text-slate-500 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  {nav.label}
                </button>
              ))}
            </div>

            {/* Simulated Page viewport */}
            <div className="flex-1">
              <div className="mb-6 flex justify-between items-center">
                <div>
                  <h1 className="text-xl font-bold text-white">
                    {activePage?.title || 'Not Found'}
                  </h1>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {config?.metadata?.name || 'SaaS Portal'}
                  </p>
                </div>
              </div>
              {renderActivePage()}
            </div>
          </div>
        )}

        {/* Database Inspector Tab */}
        {activeTab === 'db' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Simulated Database Tables</h3>
                <p className="text-xs text-slate-400">View rows populated and modified in mock DB</p>
              </div>
              <button 
                onClick={() => {
                  const initialDb: { [tableName: string]: any[] } = {};
                  config.database.tables.forEach((t) => {
                    initialDb[t.name] = [...(t.initialData || [])];
                  });
                  setDb(initialDb);
                }}
                className="px-3 py-1 text-xs bg-slate-850 border border-slate-750 text-slate-300 rounded hover:bg-slate-800 transition-colors"
              >
                Reset Tables
              </button>
            </div>
            
            {config?.database?.tables?.map((table) => {
              const rows = db[table.name] || [];
              return (
                <div key={table.name} className="rounded-xl border border-slate-800 bg-slate-900/30 overflow-hidden">
                  <div className="px-4 py-3 bg-slate-900/70 border-b border-slate-800 flex justify-between items-center">
                    <span className="font-mono text-xs text-indigo-400 font-bold uppercase">{table.name}</span>
                    <span className="text-[10px] text-slate-500 font-semibold">{rows.length} row(s)</span>
                  </div>
                  <div className="overflow-x-auto">
                    {rows.length === 0 ? (
                      <div className="p-6 text-center text-slate-655 text-xs">Table is empty</div>
                    ) : (
                      <table className="w-full text-left font-mono text-[11px] text-slate-400 divide-y divide-slate-800">
                        <thead>
                          <tr className="bg-slate-900/20 text-slate-500 border-b border-slate-800">
                            {table.fields.map(f => (
                              <th key={f.name} className="px-4 py-2 font-bold">{f.name} ({f.type})</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/50">
                          {rows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-900/40">
                              {table.fields.map(f => (
                                <td key={f.name} className="px-4 py-2 text-slate-300">
                                  {typeof row[f.name] === 'object' ? JSON.stringify(row[f.name]) : String(row[f.name] ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Network API logs Tab */}
        {activeTab === 'network' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white">Simulated Request/Response Network Logs</h3>
                <p className="text-xs text-slate-400">HTTP requests triggered by UI components and gated by Auth Schema</p>
              </div>
              <button 
                onClick={() => setApiLogs([])}
                className="px-3 py-1 text-xs bg-slate-850 border border-slate-750 text-slate-300 rounded hover:bg-slate-800 transition-colors pointer-events-auto"
              >
                Clear Logs
              </button>
            </div>

            {apiLogs.length === 0 ? (
              <div className="p-8 text-center text-slate-600 text-xs">No HTTP logs captured yet. Interact with forms/buttons to see network activity.</div>
            ) : (
              <div className="space-y-3">
                {apiLogs.map((log) => (
                  <div key={log.id} className={`rounded-xl border p-4 bg-slate-900/40 flex flex-col gap-3 font-mono text-xs ${
                    log.status >= 400 ? 'border-rose-900/60' : log.status >= 201 ? 'border-emerald-900/60' : 'border-slate-800'
                  }`}>
                    <div className="flex justify-between items-center flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          log.method === 'GET' ? 'bg-indigo-900/35 text-indigo-400' :
                          log.method === 'POST' ? 'bg-emerald-900/35 text-emerald-400' :
                          'bg-amber-900/35 text-amber-400'
                        }`}>
                          {log.method}
                        </span>
                        <span className="font-semibold text-slate-200">{log.path}</span>
                      </div>
                      <div className="flex items-center gap-3 text-slate-500">
                        <span>{log.latency}ms</span>
                        <span>{log.timestamp}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          log.status >= 400 ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'
                        }`}>
                          {log.status}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-850 pt-3">
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase font-bold mb-1">Request Payload</span>
                        <pre className="p-2 bg-slate-950 rounded text-[10px] text-slate-400 overflow-x-auto max-h-32">
                          {log.request ? JSON.stringify(log.request, null, 2) : 'No request body'}
                        </pre>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 block uppercase font-bold mb-1">Response JSON</span>
                        <pre className="p-2 bg-slate-950 rounded text-[10px] text-slate-400 overflow-x-auto max-h-32">
                          {JSON.stringify(log.response, null, 2)}
                        </pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
