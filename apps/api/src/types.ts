export interface AppBindings {
  DATABASE_URL?: string;
  GEMINI_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
  ALLOWED_ORIGINS?: string;
}

export interface AppEnv {
  Bindings: AppBindings;
}

