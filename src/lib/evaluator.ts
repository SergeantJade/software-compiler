import { runCompilerPipeline, CompilationResult } from './compiler';

export interface EvalScenario {
  id: number;
  category: 'REAL' | 'VAGUE' | 'CONFLICTING' | 'INCOMPLETE';
  prompt: string;
  expectedBehavior: string;
}

export interface EvalResult {
  scenario: EvalScenario;
  success: boolean;
  latency: number;
  repairAttempts: number;
  failureTypes: string[];
  configGenerated: boolean;
}

export interface EvalReport {
  overallSuccessRate: number;
  averageLatency: number;
  averageRepairs: number;
  categoryMetrics: {
    [key: string]: {
      successRate: number;
      avgLatency: number;
      avgRepairs: number;
      count: number;
    };
  };
  failureTypeCounts: { [key: string]: number };
  results: EvalResult[];
}

export const EVALUATION_DATASET: EvalScenario[] = [
  // 10 Real Product Prompts
  {
    id: 1,
    category: 'REAL',
    prompt: 'Build a SaaS CRM for sales teams to track contacts, pipeline deals, schedule calls, and record notes. Admins can view deal closure dashboards.',
    expectedBehavior: 'Should generate contacts and deals tables, dashboards with deal statistics, and separate roles for user/admin.',
  },
  {
    id: 2,
    category: 'REAL',
    prompt: 'Build an inventory management dashboard with items, stock levels, suppliers, and purchase orders. Store managers can view sales analytics.',
    expectedBehavior: 'Should create inventory tables, purchase orders tables, and dashboard charts showing stock trends.',
  },
  {
    id: 3,
    category: 'REAL',
    prompt: 'Build a customer feedback portal where users submit bug reports and feature requests. Support agents can update ticket status and prioritize them.',
    expectedBehavior: 'Should generate tickets table, submit feedback forms, ticket list tables, and agent-only update forms.',
  },
  {
    id: 4,
    category: 'REAL',
    prompt: 'Build a simple task management app with projects, tasks, status Kanban, assignees, and due dates. Project managers see project progress stats.',
    expectedBehavior: 'Should define projects/tasks, status transitions, and a chart illustrating task completion rates.',
  },
  {
    id: 5,
    category: 'REAL',
    prompt: 'Build an event management dashboard to create events, manage attendee lists, track ticket sales, and send notifications. Organizer and attendee roles.',
    expectedBehavior: 'Should model events, attendees, ticket transactions, and restrict event creation to organizer roles.',
  },
  {
    id: 6,
    category: 'REAL',
    prompt: 'Build a student grading portal for teachers to input grades, students to view report cards, and admins to manage class rosters.',
    expectedBehavior: 'Should create tables for students, grades, classes, and enforce role-based access for grade editing.',
  },
  {
    id: 7,
    category: 'REAL',
    prompt: 'Build a fitness tracker dashboard to log workouts, record calories, track weight milestones, and view monthly progress charts.',
    expectedBehavior: 'Should track workouts and logs, rendering weight progress and calorie intake trends on charts.',
  },
  {
    id: 8,
    category: 'REAL',
    prompt: 'Build a digital bookshelf where users catalog books, write reviews, mark reading status, and see visual charts of genres read.',
    expectedBehavior: 'Should capture books, reviews, reading status, and genre metadata for dashboard aggregation.',
  },
  {
    id: 9,
    category: 'REAL',
    prompt: 'Build an expense tracker for corporate employees to submit receipts, managers to approve expenses, and finance teams to trigger payouts.',
    expectedBehavior: 'Should support expenses table, approvals flow, and separate role access for employee, manager, finance.',
  },
  {
    id: 10,
    category: 'REAL',
    prompt: 'Build a newsletter marketing system where publishers manage subscriber emails, write draft campaigns, send newsletters, and see click rates.',
    expectedBehavior: 'Should track subscribers, campaigns, metrics, and gate campaign creation to publisher roles.',
  },

  // 10 Edge Cases
  // Vague prompts
  {
    id: 11,
    category: 'VAGUE',
    prompt: 'make a website for my business',
    expectedBehavior: 'Should make default assumptions (e.g. landing page with contact form) and document them in description.',
  },
  {
    id: 12,
    category: 'VAGUE',
    prompt: 'i want an app to track things',
    expectedBehavior: 'Should assume a general item tracker (tasks/items) with standard dashboard and list views.',
  },
  {
    id: 13,
    category: 'VAGUE',
    prompt: 'social media site',
    expectedBehavior: 'Should narrow it down to posts, user profiles, and comments with user and guest roles.',
  },
  // Conflicting prompts
  {
    id: 14,
    category: 'CONFLICTING',
    prompt: 'Build a CRM where anyone can read all data, but only logged-in users can access contacts, and only admins can see contacts.',
    expectedBehavior: 'Should resolve authorization conflicts by choosing the most secure hierarchy or standard rules.',
  },
  {
    id: 15,
    category: 'CONFLICTING',
    prompt: 'Build a task manager where the dashboard shows zero stats, but admins need to see detailed project analytics charts.',
    expectedBehavior: 'Should balance dashboard layout with admin analytics requests, creating standard visualization endpoints.',
  },
  {
    id: 16,
    category: 'CONFLICTING',
    prompt: 'Build an invoice tool where invoice amounts are stored as text characters, but we can sum all invoice amounts to display total revenue in analytics.',
    expectedBehavior: 'Should resolve type conflict by forcing invoice amount to be a number in database to support sum calculations.',
  },
  // Incomplete prompts
  {
    id: 17,
    category: 'INCOMPLETE',
    prompt: 'Build a system to order pizza',
    expectedBehavior: 'Should automatically fill in details for orders, pizza menu items, customer details, and checkout statuses.',
  },
  {
    id: 18,
    category: 'INCOMPLETE',
    prompt: 'A dashboard for doctor appointments.',
    expectedBehavior: 'Should add doctor, patient, appointment tables and define appropriate scheduling roles.',
  },
  {
    id: 19,
    category: 'INCOMPLETE',
    prompt: 'E-commerce store with items and shopping cart.',
    expectedBehavior: 'Should automatically add orders, customers, and payment tracking to complete the functional loop.',
  },
  {
    id: 20,
    category: 'INCOMPLETE',
    prompt: 'A secure note taking app.',
    expectedBehavior: 'Should add notes table, owner relationships, and restrict note access strictly to the owner role.',
  },
];

export async function evaluateSystem(
  apiKey: string,
  modelName: string = 'gemini-2.0-flash',
  onProgress?: (index: number, result: EvalResult) => void
): Promise<EvalReport> {
  const results: EvalResult[] = [];
  const failureTypeCounts: { [key: string]: number } = {};

  for (let i = 0; i < EVALUATION_DATASET.length; i++) {
    const scenario = EVALUATION_DATASET[i];
    const res: CompilationResult = await runCompilerPipeline(scenario.prompt, apiKey, modelName, 2);

    const failureTypes: string[] = [];
    if (!res.success) {
      res.errors.forEach(e => {
        if (!failureTypes.includes(e.type)) {
          failureTypes.push(e.type);
          failureTypeCounts[e.type] = (failureTypeCounts[e.type] || 0) + 1;
        }
      });
    }

    const evalResult: EvalResult = {
      scenario,
      success: res.success,
      latency: res.latency,
      repairAttempts: res.repairAttempts,
      failureTypes,
      configGenerated: !!res.config,
    };

    results.push(evalResult);
    if (onProgress) {
      onProgress(i, evalResult);
    }
  }

  // Aggregate Metrics
  const total = results.length;
  const successfulCount = results.filter(r => r.success).length;
  const totalLatency = results.reduce((acc, r) => acc + r.latency, 0);
  const totalRepairs = results.reduce((acc, r) => acc + r.repairAttempts, 0);

  const categoryMetrics: EvalReport['categoryMetrics'] = {};

  results.forEach(r => {
    const cat = r.scenario.category;
    if (!categoryMetrics[cat]) {
      categoryMetrics[cat] = {
        successRate: 0,
        avgLatency: 0,
        avgRepairs: 0,
        count: 0,
      };
    }
    const m = categoryMetrics[cat];
    m.count++;
    if (r.success) m.successRate++;
    m.avgLatency += r.latency;
    m.avgRepairs += r.repairAttempts;
  });

  Object.keys(categoryMetrics).forEach(cat => {
    const m = categoryMetrics[cat];
    m.successRate = (m.successRate / m.count) * 100;
    m.avgLatency = m.avgLatency / m.count;
    m.avgRepairs = m.avgRepairs / m.count;
  });

  return {
    overallSuccessRate: (successfulCount / total) * 100,
    averageLatency: totalLatency / total,
    averageRepairs: totalRepairs / total,
    categoryMetrics,
    failureTypeCounts,
    results,
  };
}
export type { CompilationResult };
export { runCompilerPipeline };
