import { isRecord, readString } from "./validation.js";
import type { FieldErrors, Validation } from "./validation.js";

export const PROJECT_LIMITS = {
  titleMaximumLength: 120,
  descriptionMaximumLength: 2000,
} as const;

/** One project in a class. Students rank their top 3. */
export interface ProjectSummary {
  id: string;
  title: string;
  description: string;
}

export interface ProjectListResponse {
  projects: ProjectSummary[];
}

export interface ProjectResponse {
  project: ProjectSummary;
}

/** Adds or edits a project. The description can be empty. */
export interface SaveProjectRequest {
  title: string;
  description: string;
}

export type SaveProjectField = "title" | "description";

export function validateSaveProjectRequest(body: unknown): Validation<SaveProjectRequest, SaveProjectField> {
  const source = isRecord(body) ? body : {};
  const title = readString(source, "title");
  const description = readString(source, "description");
  const errors: FieldErrors<SaveProjectField> = {};

  if (!title) {
    errors.title = "Give the project a title.";
  } else if (title.length > PROJECT_LIMITS.titleMaximumLength) {
    errors.title = `Use ${PROJECT_LIMITS.titleMaximumLength} characters or fewer.`;
  }

  if (description.length > PROJECT_LIMITS.descriptionMaximumLength) {
    errors.description = `Use ${PROJECT_LIMITS.descriptionMaximumLength} characters or fewer.`;
  }

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value: { title, description } };
}