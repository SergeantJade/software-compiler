import { AppConfig } from './schemas';

// ==========================================
// 1. Enterprise CRM Mock Schema
// ==========================================
export const mockCrmSchema: AppConfig = {
  metadata: {
    name: "Enterprise CRM",
    description: "A complete CRM suite for sales teams to track contacts, deals, and dashboard analytics, gated by user roles.",
    roles: ["user", "premium_user", "admin"],
    features: ["Contacts Tracking", "Deals Pipeline", "Analytics Dashboard", "Admin Controls"]
  },
  database: {
    tables: [
      {
        name: "contacts",
        fields: [
          { name: "id", type: "number", required: true, isPrimaryKey: true },
          { name: "name", type: "string", required: true },
          { name: "email", type: "string", required: true },
          { name: "company", type: "string", required: true },
          { name: "status", type: "string", required: true }
        ],
        initialData: [
          { id: 1, name: "Alice Johnson", email: "alice@google.com", company: "Google", status: "Lead" },
          { id: 2, name: "Bob Smith", email: "bob@microsoft.com", company: "Microsoft", status: "Contacted" },
          { id: 3, name: "Charlie Brown", email: "charlie@apple.com", company: "Apple", status: "Closed" }
        ]
      },
      {
        name: "deals",
        fields: [
          { name: "id", type: "number", required: true, isPrimaryKey: true },
          { name: "title", type: "string", required: true },
          { name: "value", type: "number", required: true },
          { name: "stage", type: "string", required: true }
        ],
        initialData: [
          { id: 1, title: "Google Cloud Migration", value: 45000, stage: "Proposal" },
          { id: 2, title: "Microsoft Teams Integration", value: 12000, stage: "Negotiation" },
          { id: 3, title: "Apple hardware lease", value: 85000, stage: "Closed Won" }
        ]
      }
    ]
  },
  api: {
    endpoints: [
      {
        id: "get_contacts",
        path: "/api/contacts",
        method: "GET",
        description: "Fetch list of contacts",
        roles: ["user", "premium_user", "admin"],
        response: {
          type: "array",
          fields: [
            { name: "id", type: "number" },
            { name: "name", type: "string" },
            { name: "email", type: "string" },
            { name: "company", type: "string" },
            { name: "status", type: "string" }
          ]
        },
        dbOperation: { type: "read_all", table: "contacts" }
      },
      {
        id: "create_contact",
        path: "/api/contacts",
        method: "POST",
        description: "Add a new contact to database",
        roles: ["premium_user", "admin"],
        requestBody: [
          { name: "name", type: "string", required: true },
          { name: "email", type: "string", required: true },
          { name: "company", type: "string", required: true },
          { name: "status", type: "string", required: true }
        ],
        response: {
          type: "object",
          fields: [
            { name: "id", type: "number" },
            { name: "name", type: "string" },
            { name: "email", type: "string" }
          ]
        },
        dbOperation: { type: "create", table: "contacts" }
      },
      {
        id: "get_deals",
        path: "/api/deals",
        method: "GET",
        description: "Fetch all deals",
        roles: ["premium_user", "admin"],
        response: {
          type: "array",
          fields: [
            { name: "id", type: "number" },
            { name: "title", type: "string" },
            { name: "value", type: "number" },
            { name: "stage", type: "string" }
          ]
        },
        dbOperation: { type: "read_all", table: "deals" }
      },
      {
        id: "create_deal",
        path: "/api/deals",
        method: "POST",
        description: "Create a new deal record",
        roles: ["admin"],
        requestBody: [
          { name: "title", type: "string", required: true },
          { name: "value", type: "number", required: true },
          { name: "stage", type: "string", required: true }
        ],
        response: {
          type: "object",
          fields: [
            { name: "id", type: "number" },
            { name: "title", type: "string" },
            { name: "value", type: "number" }
          ]
        },
        dbOperation: { type: "create", table: "deals" }
      }
    ]
  },
  ui: {
    layout: {
      title: "CRM Portal",
      navigation: [
        { label: "Dashboard", pageId: "dashboard", roles: ["user", "premium_user", "admin"] },
        { label: "Contacts Directory", pageId: "contacts", roles: ["user", "premium_user", "admin"] },
        { label: "Deals Tracker", pageId: "deals", roles: ["premium_user", "admin"] }
      ]
    },
    pages: [
      {
        id: "dashboard",
        title: "Sales Operations Dashboard",
        roles: ["user", "premium_user", "admin"],
        layout: "dashboard",
        components: [
          {
            id: "stats",
            type: "stats_grid",
            title: "Performance Metrics",
            props: {
              stats: [
                { label: "Total Leads", valueKey: "count", icon: "Users", apiEndpoint: "get_contacts" },
                { label: "Active Deals", valueKey: "count", icon: "TrendingUp", apiEndpoint: "get_deals" }
              ]
            }
          },
          {
            id: "deals_chart",
            type: "chart",
            title: "Deals Value Comparison",
            props: {
              chartType: "bar",
              dataKeyX: "title",
              dataKeyY: "value",
              apiEndpoint: "get_deals"
            }
          }
        ]
      },
      {
        id: "contacts",
        title: "Contacts Management",
        roles: ["user", "premium_user", "admin"],
        layout: "grid",
        components: [
          {
            id: "contacts_list",
            type: "table",
            title: "Leads and Contacts",
            props: {
              apiEndpoint: "get_contacts",
              columns: [
                { label: "Name", key: "name" },
                { label: "Email", key: "email" },
                { label: "Company", key: "company" },
                { label: "Status", key: "status" }
              ]
            }
          },
          {
            id: "add_contact_form",
            type: "form",
            title: "Add New Lead",
            props: {
              apiEndpoint: "create_contact",
              submitLabel: "Add Lead",
              fields: [
                { name: "name", label: "Full Name", type: "text", required: true, placeholder: "e.g. John Doe" },
                { name: "email", label: "Email Address", type: "text", required: true, placeholder: "e.g. john@doe.com" },
                { name: "company", label: "Company Name", type: "text", required: true, placeholder: "e.g. Acme Corp" },
                { name: "status", label: "Lead Status", type: "select", required: true, options: ["Lead", "Contacted", "Closed"] }
              ]
            }
          }
        ]
      },
      {
        id: "deals",
        title: "Pipeline Deals",
        roles: ["premium_user", "admin"],
        layout: "grid",
        components: [
          {
            id: "deals_list",
            type: "table",
            title: "Active Deals",
            props: {
              apiEndpoint: "get_deals",
              columns: [
                { label: "Title", key: "title" },
                { label: "Value ($)", key: "value" },
                { label: "Stage", key: "stage" }
              ]
            }
          },
          {
            id: "add_deal_form",
            type: "form",
            title: "Register New Deal",
            props: {
              apiEndpoint: "create_deal",
              submitLabel: "Create Deal",
              fields: [
                { name: "title", label: "Deal Title", type: "text", required: true, placeholder: "e.g. License purchase" },
                { name: "value", label: "Deal Value (USD)", type: "number", required: true, placeholder: "e.g. 50000" },
                { name: "stage", label: "Sales Stage", type: "select", required: true, options: ["Proposal", "Negotiation", "Closed Won"] }
              ]
            }
          }
        ]
      }
    ]
  },
  auth: {
    roles: ["user", "premium_user", "admin"],
    permissions: [
      {
        role: "user",
        canAccessPages: ["dashboard", "contacts"],
        canCallApis: ["get_contacts"],
        featuresGated: []
      },
      {
        role: "premium_user",
        canAccessPages: ["dashboard", "contacts", "deals"],
        canCallApis: ["get_contacts", "create_contact", "get_deals"],
        featuresGated: []
      },
      {
        role: "admin",
        canAccessPages: ["dashboard", "contacts", "deals"],
        canCallApis: ["get_contacts", "create_contact", "get_deals", "create_deal"],
        featuresGated: []
      }
    ]
  }
};

// ==========================================
// 2. Book Reviews Manager Mock Schema
// ==========================================
export const mockBooksSchema: AppConfig = {
  metadata: {
    name: "Bookshelf & Reviews",
    description: "A simple cataloging tool for readers to review books, record read status, and view reading counts.",
    roles: ["user", "admin"],
    features: ["Bookshelf", "Reviews Log", "Rating Graphs"]
  },
  database: {
    tables: [
      {
        name: "books",
        fields: [
          { name: "id", type: "number", required: true, isPrimaryKey: true },
          { name: "title", type: "string", required: true },
          { name: "author", type: "string", required: true },
          { name: "genre", type: "string", required: true },
          { name: "status", type: "string", required: true }
        ],
        initialData: [
          { id: 1, title: "To Kill a Mockingbird", author: "Harper Lee", genre: "Fiction", status: "Read" },
          { id: 2, title: "1984", author: "George Orwell", genre: "Sci-Fi", status: "Reading" },
          { id: 3, title: "Sapiens", author: "Yuval Noah Harari", genre: "History", status: "Want to Read" }
        ]
      }
    ]
  },
  api: {
    endpoints: [
      {
        id: "get_books",
        path: "/api/books",
        method: "GET",
        description: "Fetch list of books",
        roles: ["user", "admin"],
        response: {
          type: "array",
          fields: [
            { name: "id", type: "number" },
            { name: "title", type: "string" },
            { name: "author", type: "string" },
            { name: "genre", type: "string" },
            { name: "status", type: "string" }
          ]
        },
        dbOperation: { type: "read_all", table: "books" }
      },
      {
        id: "add_book",
        path: "/api/books",
        method: "POST",
        description: "Add a book to catalog",
        roles: ["user", "admin"],
        requestBody: [
          { name: "title", type: "string", required: true },
          { name: "author", type: "string", required: true },
          { name: "genre", type: "string", required: true },
          { name: "status", type: "string", required: true }
        ],
        response: {
          type: "object",
          fields: [
            { name: "id", type: "number" },
            { name: "title", type: "string" }
          ]
        },
        dbOperation: { type: "create", table: "books" }
      }
    ]
  },
  ui: {
    layout: {
      title: "My Bookshelf",
      navigation: [
        { label: "My Library", pageId: "library", roles: ["user", "admin"] }
      ]
    },
    pages: [
      {
        id: "library",
        title: "Personal Library Catalog",
        roles: ["user", "admin"],
        layout: "grid",
        components: [
          {
            id: "books_list",
            type: "table",
            title: "Books Collection",
            props: {
              apiEndpoint: "get_books",
              columns: [
                { label: "Title", key: "title" },
                { label: "Author", key: "author" },
                { label: "Genre", key: "genre" },
                { label: "Reading Status", key: "status" }
              ]
            }
          },
          {
            id: "add_book_form",
            type: "form",
            title: "Add Book to Library",
            props: {
              apiEndpoint: "add_book",
              submitLabel: "Add Book",
              fields: [
                { name: "title", label: "Book Title", type: "text", required: true, placeholder: "e.g. Brave New World" },
                { name: "author", label: "Author", type: "text", required: true, placeholder: "e.g. Aldous Huxley" },
                { name: "genre", label: "Genre", type: "select", required: true, options: ["Fiction", "Sci-Fi", "History", "Biography"] },
                { name: "status", label: "Status", type: "select", required: true, options: ["Read", "Reading", "Want to Read"] }
              ]
            }
          }
        ]
      }
    ]
  },
  auth: {
    roles: ["user", "admin"],
    permissions: [
      {
        role: "user",
        canAccessPages: ["library"],
        canCallApis: ["get_books", "add_book"],
        featuresGated: []
      },
      {
        role: "admin",
        canAccessPages: ["library"],
        canCallApis: ["get_books", "add_book"],
        featuresGated: []
      }
    ]
  }
};

// ==========================================
// 3. Corporate Expense Tracker Mock Schema
// ==========================================
export const mockExpenseSchema: AppConfig = {
  metadata: {
    name: "Corporate Expenses",
    description: "Corporate expenses tracking with employee submit logs and manager approval workflows.",
    roles: ["employee", "manager", "finance"],
    features: ["Receipt Logs", "Approvals Pipeline", "Payout Triggers"]
  },
  database: {
    tables: [
      {
        name: "expenses",
        fields: [
          { name: "id", type: "number", required: true, isPrimaryKey: true },
          { name: "item", type: "string", required: true },
          { name: "amount", type: "number", required: true },
          { name: "category", type: "string", required: true },
          { name: "status", type: "string", required: true }
        ],
        initialData: [
          { id: 1, item: "Client Lunch", amount: 120, category: "Meals", status: "Approved" },
          { id: 2, item: "Flights to NYC Office", amount: 450, category: "Travel", status: "Submitted" },
          { id: 3, item: "Keyboard & Mouse", amount: 85, category: "Office Supplies", status: "Pending" }
        ]
      }
    ]
  },
  api: {
    endpoints: [
      {
        id: "get_expenses",
        path: "/api/expenses",
        method: "GET",
        description: "Fetch list of corporate expenses",
        roles: ["employee", "manager", "finance"],
        response: {
          type: "array",
          fields: [
            { name: "id", type: "number" },
            { name: "item", type: "string" },
            { name: "amount", type: "number" },
            { name: "category", type: "string" },
            { name: "status", type: "string" }
          ]
        },
        dbOperation: { type: "read_all", table: "expenses" }
      },
      {
        id: "add_expense",
        path: "/api/expenses",
        method: "POST",
        description: "Submit a new corporate receipt",
        roles: ["employee", "manager"],
        requestBody: [
          { name: "item", type: "string", required: true },
          { name: "amount", type: "number", required: true },
          { name: "category", type: "string", required: true },
          { name: "status", type: "string", required: true }
        ],
        response: {
          type: "object",
          fields: [
            { name: "id", type: "number" },
            { name: "item", type: "string" }
          ]
        },
        dbOperation: { type: "create", table: "expenses" }
      }
    ]
  },
  ui: {
    layout: {
      title: "Expenses Suite",
      navigation: [
        { label: "My Expense Claims", pageId: "claims", roles: ["employee", "manager", "finance"] }
      ]
    },
    pages: [
      {
        id: "claims",
        title: "Corporate Expense Reimbursements",
        roles: ["employee", "manager", "finance"],
        layout: "grid",
        components: [
          {
            id: "expense_claims_list",
            type: "table",
            title: "Expense Claims",
            props: {
              apiEndpoint: "get_expenses",
              columns: [
                { label: "Item Description", key: "item" },
                { label: "Amount ($)", key: "amount" },
                { label: "Category", key: "category" },
                { label: "Approval Status", key: "status" }
              ]
            }
          },
          {
            id: "submit_expense_form",
            type: "form",
            title: "Submit Receipt Claim",
            props: {
              apiEndpoint: "add_expense",
              submitLabel: "Submit Claim",
              fields: [
                { name: "item", label: "Expense Description", type: "text", required: true, placeholder: "e.g. Uber ride" },
                { name: "amount", label: "Total Cost (USD)", type: "number", required: true, placeholder: "e.g. 25" },
                { name: "category", label: "Expense Category", type: "select", required: true, options: ["Meals", "Travel", "Office Supplies"] },
                { name: "status", label: "Status Flag", type: "select", required: true, options: ["Submitted", "Pending"] }
              ]
            }
          }
        ]
      }
    ]
  },
  auth: {
    roles: ["employee", "manager", "finance"],
    permissions: [
      {
        role: "employee",
        canAccessPages: ["claims"],
        canCallApis: ["get_expenses", "add_expense"],
        featuresGated: []
      },
      {
        role: "manager",
        canAccessPages: ["claims"],
        canCallApis: ["get_expenses", "add_expense"],
        featuresGated: []
      },
      {
        role: "finance",
        canAccessPages: ["claims"],
        canCallApis: ["get_expenses"],
        featuresGated: []
      }
    ]
  }
};
