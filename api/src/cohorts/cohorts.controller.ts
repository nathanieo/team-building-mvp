import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, UseGuards } from "@nestjs/common";
import { normalizeEmail, validateAddClassListRequest, validateCreateCohortRequest } from "@team-building-mvp/contracts";
import type { ClassStudentsResponse, CohortListResponse, CohortResponse, Facilitator } from "@team-building-mvp/contracts";
import { CurrentFacilitator, FacilitatorGuard } from "../auth/facilitator.guard.js";
import { apiError, validationError } from "../http/errors.js";
import { CohortsService } from "./cohorts.service.js";

/** Turns a class ID that isn't a UUID into the same 404 as a missing class. */
const cohortIdPipe = new ParseUUIDPipe({ exceptionFactory: () => apiError(HttpStatus.NOT_FOUND, "Class not found.") });

/** Facilitator-only class management. Every query is scoped to the logged-in facilitator. */
@Controller("cohorts")
@UseGuards(FacilitatorGuard)
export class CohortsController {
  constructor(private readonly cohorts: CohortsService) {}

  @Get()
  async list(@CurrentFacilitator() facilitator: Facilitator): Promise<CohortListResponse> {
    return { cohorts: await this.cohorts.listForFacilitator(facilitator.id) };
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentFacilitator() facilitator: Facilitator,
    @Body() body: unknown,
  ): Promise<CohortResponse> {
    const validation = validateCreateCohortRequest(body);
    if (!validation.ok) throw validationError(validation.errors);
    return { cohort: await this.cohorts.create(facilitator.id, validation.value) };
  }

  @Get(":cohortId")
  async get(
    @CurrentFacilitator() facilitator: Facilitator,
    @Param("cohortId", cohortIdPipe) cohortId: string,
  ): Promise<CohortResponse> {
    return { cohort: await this.cohorts.getForFacilitator(facilitator.id, cohortId) };
  }

  @Get(":cohortId/students")
  async students(
    @CurrentFacilitator() facilitator: Facilitator,
    @Param("cohortId", cohortIdPipe) cohortId: string,
  ): Promise<ClassStudentsResponse> {
    return { students: await this.cohorts.listStudents(facilitator.id, cohortId) };
  }

  @Post(":cohortId/class-list")
  @HttpCode(HttpStatus.OK)
  async addClassList(
    @CurrentFacilitator() facilitator: Facilitator,
    @Param("cohortId", cohortIdPipe) cohortId: string,
    @Body() body: unknown,
  ): Promise<ClassStudentsResponse> {
    const validation = validateAddClassListRequest(body);
    if (!validation.ok) throw validationError(validation.errors);
    return { students: await this.cohorts.addToClassList(facilitator.id, cohortId, validation.value.emails) };
  }

  @Delete(":cohortId/students/:email")
  async removeStudent(
    @CurrentFacilitator() facilitator: Facilitator,
    @Param("cohortId", cohortIdPipe) cohortId: string,
    @Param("email") email: string,
  ): Promise<ClassStudentsResponse> {
    return { students: await this.cohorts.removeStudent(facilitator.id, cohortId, normalizeEmail(email)) };
  }
}
