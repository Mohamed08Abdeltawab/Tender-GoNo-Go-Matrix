import { z } from "zod";

// ---------------------------------------------------------------------------
// Limits & Constants (Single Source of Truth from plan.md)
// ---------------------------------------------------------------------------

export const TENDER_LIMITS = {
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024, // 10 MB
  MAX_PAGES: 50,
  MIN_AVG_CHARS_PER_PAGE: 100, // Scanned-PDF guard
  MAX_COMPANY_PROFILE_CHARS: 10_000,
  MAX_TITLE_CHARS: 300,
  MAX_PAGE_TEXT_CHARS: 50_000,
  NOT_MENTIONED_QUOTE: "غير مذكور في المستند",
} as const;

// ---------------------------------------------------------------------------
// The 10 Fixed Evaluation Criteria (Section 7)
// ---------------------------------------------------------------------------

export const CRITERION_CODES = [
  "EXP_SIMILAR",
  "LEGAL_REG",
  "FIN_CAP",
  "BID_BOND",
  "PERF_BOND",
  "TIMELINE",
  "PENALTIES",
  "PAYMENT_TERMS",
  "TECH_SCOPE",
  "DISQUALIFIERS",
] as const;

export const CriterionCodeSchema = z.enum(CRITERION_CODES);
export type CriterionCode = z.infer<typeof CriterionCodeSchema>;

export interface CriterionDefinition {
  readonly code: CriterionCode;
  readonly nameAr: string;
  readonly nameEn: string;
}

export const CRITERIA_DEFINITIONS: readonly CriterionDefinition[] = [
  {
    code: "EXP_SIMILAR",
    nameAr: "الخبرة والمشاريع المماثلة",
    nameEn: "Similar Experience & Past Projects",
  },
  {
    code: "LEGAL_REG",
    nameAr: "التصنيفات والتراخيص القانونية",
    nameEn: "Legal Registrations, Classifications, Licenses",
  },
  {
    code: "FIN_CAP",
    nameAr: "الملاءة المالية ورأس المال",
    nameEn: "Financial Capacity & Audited Statements",
  },
  {
    code: "BID_BOND",
    nameAr: "الضمان الابتدائي (Bid Bond)",
    nameEn: "Initial Guarantee % / Value",
  },
  {
    code: "PERF_BOND",
    nameAr: "الضمان النهائي (Performance Bond)",
    nameEn: "Final Guarantee % / Value",
  },
  {
    code: "TIMELINE",
    nameAr: "مدة التنفيذ ومواعيد التسليم",
    nameEn: "Execution Duration & Delivery Deadlines",
  },
  {
    code: "PENALTIES",
    nameAr: "غرامات التأخير والشرط الجزائي",
    nameEn: "Delay Penalties & Liquidated Damages",
  },
  {
    code: "PAYMENT_TERMS",
    nameAr: "شروط الدفع والمستخلصات",
    nameEn: "Payment Terms & Advance Payment",
  },
  {
    code: "TECH_SCOPE",
    nameAr: "الشروط الفنية والمواصفات الأساسية",
    nameEn: "Core Technical Specs, ISO, Key Personnel",
  },
  {
    code: "DISQUALIFIERS",
    nameAr: "شروط الإقصاء والاستبعاد المباشر",
    nameEn: "Direct Disqualification Clauses",
  },
] as const;

// ---------------------------------------------------------------------------
// API Request Schema: POST /api/analyze
// ---------------------------------------------------------------------------

export const TenderPageSchema = z.object({
  pageNumber: z.number().int().min(1).max(TENDER_LIMITS.MAX_PAGES),
  text: z.string().max(TENDER_LIMITS.MAX_PAGE_TEXT_CHARS),
});

export type TenderPage = z.infer<typeof TenderPageSchema>;

export const AnalyzeRequestSchema = z.object({
  fileHash: z
    .string()
    .regex(/^[a-f0-9]{64}$/i, "fileHash must be a valid SHA-256 hex digest"),
  title: z.string().trim().max(TENDER_LIMITS.MAX_TITLE_CHARS).optional(),
  pageCount: z.number().int().min(1).max(TENDER_LIMITS.MAX_PAGES),
  pages: z
    .array(TenderPageSchema)
    .min(1)
    .max(TENDER_LIMITS.MAX_PAGES),
  companyProfile: z
    .string()
    .trim()
    .min(10, "ملف تعريف الشركة قصير جداً")
    .max(TENDER_LIMITS.MAX_COMPANY_PROFILE_CHARS),
});

export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;

// ---------------------------------------------------------------------------
// Strict Output JSON Schema (Section 8)
// ---------------------------------------------------------------------------

export const OverallDecisionSchema = z.enum(["GO", "CONDITIONAL_GO", "NO_GO"]);
export type OverallDecision = z.infer<typeof OverallDecisionSchema>;

export const MatrixStatusSchema = z.enum([
  "MET",
  "MISSING",
  "RISK",
  "NOT_MENTIONED",
]);
export type MatrixStatus = z.infer<typeof MatrixStatusSchema>;

export const SeveritySchema = z.enum(["BLOCKER", "HIGH", "MEDIUM", "LOW"]);
export type Severity = z.infer<typeof SeveritySchema>;

export const DocumentSummarySchema = z
  .object({
    tender_title: z.string(),
    issuing_entity: z.string(),
    page_count: z.number().int().min(1).max(TENDER_LIMITS.MAX_PAGES),
    submission_deadline: z.string(),
  })
  .strict();

export type DocumentSummary = z.infer<typeof DocumentSummarySchema>;

export const MatrixItemSchema = z
  .object({
    criterion_code: CriterionCodeSchema,
    criterion_name: z.string(),
    requirement_summary: z.string(),
    company_profile_match: z.string(),
    status: MatrixStatusSchema,
    severity: SeveritySchema,
    evidence_quote: z.string(),
    page_number: z.number().int().min(1).max(TENDER_LIMITS.MAX_PAGES).nullable(),
  })
  .strict();

export type MatrixItem = z.infer<typeof MatrixItemSchema>;

export const ResponseMetaSchema = z
  .object({
    cache_hit: z.boolean(),
    model_used: z.string(),
    processing_ms: z.number().int().min(0),
    disclaimer: z.string(),
  })
  .strict();

export type ResponseMeta = z.infer<typeof ResponseMetaSchema>;

export const TenderGoNoGoMatrixSchema = z
  .object({
    document_summary: DocumentSummarySchema,
    overall_decision: OverallDecisionSchema,
    decision_reason: z.string(),
    matrix: z.array(MatrixItemSchema).length(10),
    meta: ResponseMetaSchema,
  })
  .strict();

export type TenderGoNoGoMatrix = z.infer<typeof TenderGoNoGoMatrixSchema>;

// ---------------------------------------------------------------------------
// Health Check Response Schema
// ---------------------------------------------------------------------------

export const HealthResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  service: z.literal("tender-go-no-go-api"),
  timestamp: z.string(),
  db: z.object({
    configured: z.boolean(),
    connected: z.boolean(),
    pgvector: z.boolean(),
    error: z.string().optional(),
  }),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

