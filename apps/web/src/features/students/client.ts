"use client";

/**
 * Client-safe entry point for Students UI components.
 * Prevents importing server-only repositories/services into Client Component bundles.
 */
export {
  PublicRegistrationWizard,
  type PublicRegistrationWizardProps,
} from "./components/public-registration-wizard";

