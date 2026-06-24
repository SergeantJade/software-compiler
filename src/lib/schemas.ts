import { z } from 'zod';

// ==========================================
// 1. Zod Struct Definitions for Compiler Configs
// ==========================================

export const AppMetadataSchema = z.object({
  name: z.string().min(1),
  description: z.string(),
  roles: z.array(z.string()).min(1),
  features: z.array(z.string()),
});

export type AppMetadata = z.infer<typeof AppMetadataSchema>;

export const DbFieldType = z.enum(['string', 'number', 'boolean', 'datetime', 'relation']);
export type DbFieldType = z.infer<typeof DbFieldType>;

export const DbFieldRelationSchema = z.object({
  targetTable: z.string(),
  targetField: z.string(),
  relationType: z.enum(['one-to-many', 'many-to-one', 'one-to-one']),
});

export const DbFieldSchema = z.object({
  name: z.string().min(1),
  type: DbFieldType,
  required: z.boolean(),
  isPrimaryKey: z.boolean().optional(),
  relation: DbFieldRelationSchema.optional(),
});

export type DbField = z.infer<typeof DbFieldSchema>;

export const DbTableSchema = z.object({
  name: z.string().min(1),
  fields: z.array(DbFieldSchema).min(1),
  initialData: z.array(z.record(z.string(), z.any())).optional().default([]),
});

export type DbTable = z.infer<typeof DbTableSchema>;

export const DatabaseSchema = z.object({
  tables: z.array(DbTableSchema).min(1),
});

export type DatabaseConfig = z.infer<typeof DatabaseSchema>;

export const ApiFieldSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['string', 'number', 'boolean', 'datetime']),
  required: z.boolean(),
});

export const ApiEndpointSchema = z.object({
  id: z.string().min(1),
  path: z.string().min(1),
  method: z.enum(['GET', 'POST', 'PUT', 'DELETE']),
  description: z.string(),
  roles: z.array(z.string()),
  requestBody: z.array(ApiFieldSchema).optional(),
  queryParams: z.array(ApiFieldSchema).optional(),
  response: z.object({
    type: z.enum(['object', 'array']),
    fields: z.array(z.object({ name: z.string(), type: z.string() })),
  }),
  dbOperation: z.object({
    type: z.enum(['read_all', 'read_one', 'create', 'update', 'delete']),
    table: z.string(),
  }).optional(),
});

export type ApiEndpoint = z.infer<typeof ApiEndpointSchema>;

export const ApiSchema = z.object({
  endpoints: z.array(ApiEndpointSchema),
});

export type ApiConfig = z.infer<typeof ApiSchema>;

export const UiComponentType = z.enum([
  'navbar',
  'stats_grid',
  'table',
  'form',
  'chart',
  'card',
  'button',
  'text',
]);

export const UiComponentActionSchema = z.object({
  type: z.enum(['navigate', 'api_call', 'modal']),
  target: z.string(), // pageId, apiEndpointId, or componentId
  successMessage: z.string().optional(),
  onSuccess: z.enum(['refresh', 'navigate', 'none']).optional(),
  onSuccessTarget: z.string().optional(),
});

export const UiComponentSchema = z.object({
  id: z.string().min(1),
  type: UiComponentType,
  title: z.string(),
  props: z.object({
    columns: z.array(z.object({ label: z.string(), key: z.string() })).optional(),
    fields: z.array(z.object({
      name: z.string(),
      label: z.string(),
      type: z.enum(['text', 'number', 'date', 'select', 'checkbox', 'password']),
      required: z.boolean(),
      placeholder: z.string().optional(),
      options: z.array(z.string()).optional(), // for select
    })).optional(),
    chartType: z.enum(['bar', 'line', 'pie']).optional(),
    dataKeyX: z.string().optional(),
    dataKeyY: z.string().optional(),
    apiEndpoint: z.string().optional(), // references ApiEndpoint.id
    submitLabel: z.string().optional(),
    content: z.string().optional(),
    stats: z.array(z.object({
      label: z.string(),
      valueKey: z.string(),
      icon: z.string(),
      apiEndpoint: z.string(),
    })).optional(),
    actions: z.array(UiComponentActionSchema).optional(),
  }).optional().default({}),
});

export type UiComponent = z.infer<typeof UiComponentSchema>;

export const UiPageSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  roles: z.array(z.string()),
  layout: z.enum(['grid', 'stack', 'dashboard']),
  components: z.array(UiComponentSchema).min(1),
});

export type UiPage = z.infer<typeof UiPageSchema>;

export const UiSchema = z.object({
  layout: z.object({
    title: z.string(),
    navigation: z.array(z.object({
      label: z.string(),
      pageId: z.string(),
      roles: z.array(z.string()),
    })).min(1),
  }),
  pages: z.array(UiPageSchema).min(1),
});

export type UiConfig = z.infer<typeof UiSchema>;

export const AuthPermissionSchema = z.object({
  role: z.string(),
  canAccessPages: z.array(z.string()),
  canCallApis: z.array(z.string()),
  featuresGated: z.array(z.object({
    feature: z.string(),
    gatedMessage: z.string(),
  })).optional().default([]),
});

export const AuthSchema = z.object({
  roles: z.array(z.string()),
  permissions: z.array(AuthPermissionSchema),
});

export type AuthConfig = z.infer<typeof AuthSchema>;

// Full Compiled App Spec
export const AppConfigSchema = z.object({
  metadata: AppMetadataSchema,
  database: DatabaseSchema,
  api: ApiSchema,
  ui: UiSchema,
  auth: AuthSchema,
});

export type AppConfig = z.infer<typeof AppConfigSchema>;

// ==========================================
// 2. Semantic Cross-Layer Validator
// ==========================================

export interface ValidationError {
  layer: 'UI' | 'API' | 'DB' | 'AUTH' | 'CROSS_LAYER';
  type: string;
  message: string;
  path: string;
}

export function validateAppConfig(config: any): { valid: boolean; errors: ValidationError[] } {
  const errors: ValidationError[] = [];

  // 1. Zod Structural Validation
  const zodResult = AppConfigSchema.safeParse(config);
  if (!zodResult.success) {
    zodResult.error.issues.forEach((issue) => {
      errors.push({
        layer: 'CROSS_LAYER',
        type: 'SCHEMA_STRUCTURAL_ERROR',
        message: `${issue.path.join('.')}: ${issue.message}`,
        path: issue.path.join('.'),
      });
    });
    return { valid: false, errors };
  }

  const data = zodResult.data;
  const roles = new Set(data.metadata.roles);
  const tableNames = new Set(data.database.tables.map(t => t.name));
  const apiIds = new Set(data.api.endpoints.map(e => e.id));
  const pageIds = new Set(data.ui.pages.map(p => p.id));

  // Build maps of database fields for lookup
  const tableFields = new Map<string, Set<string>>();
  data.database.tables.forEach(t => {
    tableFields.set(t.name, new Set(t.fields.map(f => f.name)));
  });

  // 2. Metadata Roles validation
  data.auth.roles.forEach(r => {
    if (!roles.has(r)) {
      errors.push({
        layer: 'AUTH',
        type: 'INVALID_ROLE',
        message: `Role '${r}' defined in Auth does not exist in Metadata roles.`,
        path: 'auth.roles',
      });
    }
  });

  // 3. Database Schema Cross-References (Relationships)
  data.database.tables.forEach(t => {
    t.fields.forEach(f => {
      if (f.relation) {
        const { targetTable, targetField } = f.relation;
        if (!tableNames.has(targetTable)) {
          errors.push({
            layer: 'DB',
            type: 'INVALID_RELATION_TABLE',
            message: `Table '${t.name}' relation references non-existent table '${targetTable}'`,
            path: `database.tables.${t.name}.fields.${f.name}`,
          });
        } else {
          const fields = tableFields.get(targetTable);
          if (fields && !fields.has(targetField)) {
            errors.push({
              layer: 'DB',
              type: 'INVALID_RELATION_FIELD',
              message: `Table '${t.name}' relation references non-existent field '${targetField}' on table '${targetTable}'`,
              path: `database.tables.${t.name}.fields.${f.name}`,
            });
          }
        }
      }
    });
  });

  // 4. API Schema Database Operations & Field Alignments
  data.api.endpoints.forEach(e => {
    // Role checks
    e.roles.forEach(r => {
      if (!roles.has(r)) {
        errors.push({
          layer: 'API',
          type: 'INVALID_ROLE_REFERENCE',
          message: `Endpoint '${e.id}' references undefined role '${r}'`,
          path: `api.endpoints.${e.id}.roles`,
        });
      }
    });

    if (e.dbOperation) {
      const { type, table } = e.dbOperation;
      if (!tableNames.has(table)) {
        errors.push({
          layer: 'API',
          type: 'INVALID_DB_OPERATION_TABLE',
          message: `Endpoint '${e.id}' references non-existent table '${table}' in dbOperation`,
          path: `api.endpoints.${e.id}.dbOperation.table`,
        });
      } else {
        const fields = tableFields.get(table);
        // If POST/PUT, verify that requestBody fields exist in DB table (except key, auto fields, etc.)
        if ((e.method === 'POST' || e.method === 'PUT') && e.requestBody) {
          e.requestBody.forEach(rf => {
            if (fields && !fields.has(rf.name)) {
              errors.push({
                layer: 'CROSS_LAYER',
                type: 'API_DB_FIELD_MISMATCH',
                message: `API request field '${rf.name}' does not map to any database field in table '${table}'`,
                path: `api.endpoints.${e.id}.requestBody.${rf.name}`,
              });
            }
          });
        }
        
        // If GET, response fields should belong to table or be calculated fields
        if (e.method === 'GET' && e.response && e.response.fields) {
          e.response.fields.forEach(rf => {
            // Allow metadata fields like "id" or relationships
            if (fields && !fields.has(rf.name) && rf.name !== 'id' && rf.name !== 'count') {
              errors.push({
                layer: 'CROSS_LAYER',
                type: 'API_DB_RESPONSE_MISMATCH',
                message: `API response field '${rf.name}' is not in database table '${table}'`,
                path: `api.endpoints.${e.id}.response.fields.${rf.name}`,
              });
            }
          });
        }
      }
    }
  });

  // 5. UI Schema Page & API Links
  data.ui.layout.navigation.forEach(n => {
    if (!pageIds.has(n.pageId)) {
      errors.push({
        layer: 'UI',
        type: 'INVALID_NAVIGATION_TARGET',
        message: `Navigation item '${n.label}' references non-existent page ID '${n.pageId}'`,
        path: `ui.layout.navigation.${n.label}`,
      });
    }
    n.roles.forEach(r => {
      if (!roles.has(r)) {
        errors.push({
          layer: 'UI',
          type: 'INVALID_ROLE_REFERENCE',
          message: `Navigation item '${n.label}' references undefined role '${r}'`,
          path: `ui.layout.navigation.${n.label}.roles`,
        });
      }
    });
  });

  data.ui.pages.forEach(p => {
    // Page roles check
    p.roles.forEach(r => {
      if (!roles.has(r)) {
        errors.push({
          layer: 'UI',
          type: 'INVALID_ROLE_REFERENCE',
          message: `Page '${p.id}' references undefined role '${r}'`,
          path: `ui.pages.${p.id}.roles`,
        });
      }
    });

    p.components.forEach(c => {
      const props = c.props || {};

      // Endpoint check
      if (props.apiEndpoint) {
        if (!apiIds.has(props.apiEndpoint)) {
          errors.push({
            layer: 'CROSS_LAYER',
            type: 'UI_API_ENDPOINT_NOT_FOUND',
            message: `Component '${c.id}' on page '${p.id}' references non-existent API endpoint '${props.apiEndpoint}'`,
            path: `ui.pages.${p.id}.components.${c.id}.props.apiEndpoint`,
          });
        }
      }

      // Stats grid endpoints check
      if (props.stats) {
        props.stats.forEach((st, idx) => {
          if (!apiIds.has(st.apiEndpoint)) {
            errors.push({
              layer: 'CROSS_LAYER',
              type: 'UI_API_ENDPOINT_NOT_FOUND',
              message: `Stats grid item '${st.label}' on page '${p.id}' references non-existent API endpoint '${st.apiEndpoint}'`,
              path: `ui.pages.${p.id}.components.${c.id}.props.stats.${idx}.apiEndpoint`,
            });
          }
        });
      }

      // Table columns/API matching
      if (c.type === 'table' && props.apiEndpoint && props.columns) {
        const ep = data.api.endpoints.find(e => e.id === props.apiEndpoint);
        if (ep && ep.response && ep.response.fields) {
          const respFields = new Set(ep.response.fields.map(f => f.name));
          props.columns.forEach(col => {
            if (!respFields.has(col.key) && col.key !== '_actions' && col.key !== 'id') {
              errors.push({
                layer: 'CROSS_LAYER',
                type: 'UI_API_FIELD_MISMATCH',
                message: `Table component '${c.id}' column key '${col.key}' does not exist in API response fields for endpoint '${props.apiEndpoint}'`,
                path: `ui.pages.${p.id}.components.${c.id}.props.columns.${col.key}`,
              });
            }
          });
        }
      }

      // Form fields/API matching
      if (c.type === 'form' && props.apiEndpoint && props.fields) {
        const ep = data.api.endpoints.find(e => e.id === props.apiEndpoint);
        if (ep && ep.requestBody) {
          const reqFields = new Set(ep.requestBody.map(f => f.name));
          props.fields.forEach(ff => {
            if (!reqFields.has(ff.name)) {
              errors.push({
                layer: 'CROSS_LAYER',
                type: 'UI_API_FIELD_MISMATCH',
                message: `Form field '${ff.name}' in component '${c.id}' is not accepted by API endpoint '${props.apiEndpoint}'`,
                path: `ui.pages.${p.id}.components.${c.id}.props.fields.${ff.name}`,
              });
            }
          });
        }
      }

      // Actions validation
      if (props.actions) {
        props.actions.forEach((act, idx) => {
          if (act.type === 'navigate' && !pageIds.has(act.target)) {
            errors.push({
              layer: 'UI',
              type: 'INVALID_NAVIGATION_TARGET',
              message: `Button/action '${c.id}' references non-existent page target '${act.target}'`,
              path: `ui.pages.${p.id}.components.${c.id}.props.actions.${idx}.target`,
            });
          }
          if (act.type === 'api_call' && !apiIds.has(act.target)) {
            errors.push({
              layer: 'CROSS_LAYER',
              type: 'UI_API_ENDPOINT_NOT_FOUND',
              message: `Button/action '${c.id}' references non-existent API target '${act.target}'`,
              path: `ui.pages.${p.id}.components.${c.id}.props.actions.${idx}.target`,
            });
          }
          if (act.onSuccess === 'navigate' && act.onSuccessTarget && !pageIds.has(act.onSuccessTarget)) {
            errors.push({
              layer: 'UI',
              type: 'INVALID_NAVIGATION_TARGET',
              message: `Button/action '${c.id}' onSuccessTarget references non-existent page target '${act.onSuccessTarget}'`,
              path: `ui.pages.${p.id}.components.${c.id}.props.actions.${idx}.onSuccessTarget`,
            });
          }
        });
      }
    });
  });

  // 6. Auth Schema Permissions validation
  data.auth.permissions.forEach(perm => {
    if (!roles.has(perm.role)) {
      errors.push({
        layer: 'AUTH',
        type: 'INVALID_ROLE',
        message: `Permission set references non-existent role '${perm.role}'`,
        path: `auth.permissions.${perm.role}`,
      });
    }

    perm.canAccessPages.forEach(pid => {
      if (!pageIds.has(pid)) {
        errors.push({
          layer: 'AUTH',
          type: 'INVALID_PAGE_REFERENCE',
          message: `Permission set for role '${perm.role}' references non-existent page ID '${pid}'`,
          path: `auth.permissions.${perm.role}.canAccessPages`,
        });
      }
    });

    perm.canCallApis.forEach(aeid => {
      if (!apiIds.has(aeid)) {
        errors.push({
          layer: 'AUTH',
          type: 'INVALID_API_REFERENCE',
          message: `Permission set for role '${perm.role}' references non-existent API endpoint ID '${aeid}'`,
          path: `auth.permissions.${perm.role}.canCallApis`,
        });
      }
    });
  });

  return {
    valid: errors.length === 0,
    errors,
  };
}
