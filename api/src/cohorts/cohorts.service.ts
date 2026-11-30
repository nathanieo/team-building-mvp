import { HttpStatus, Injectable } from "@nestjs/common";
import { COHORT_STATUSES } from "@team-building-mvp/contracts";
import type { ClassStudent, CohortStatus, CohortSummary, CreateCohortRequest } from "@team-building-mvp/contracts";
import { Prisma } from "../generated/prisma/client.js";
import { apiError } from "../http/errors.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { generateJoinCode } from "./join-code.js";

const summaryInclude = {
  _count: { select: { students: true, projects: true, teams: true } },
} satisfies Prisma.CohortInclude;

type CohortWithCounts = Prisma.CohortGetPayload<{ include: typeof summaryInclude }>;

function toStatus(value: string): CohortStatus {
  return (COHORT_STATUSES as readonly string[]).includes(value) ? (value as CohortStatus) : "collecting";
}

function toSummary(cohort: CohortWithCounts, completedCount: number): CohortSummary {
  return {
    id: cohort.id,
    name: cohort.name,
    term: cohort.term,
    joinCode: cohort.joinCode,
    teamSize: cohort.teamSize,
    teamSizeMax: cohort.teamSizeMax,
    status: toStatus(cohort.status),
    studentCount: cohort._count.students,
    completedCount,
    projectCount: cohort._count.projects,
    teamCount: cohort._count.teams,
    createdAt: cohort.createdAt.toISOString(),
  };
}

@Injectable()
export class CohortsService {
  constructor(private readonly prisma: PrismaService) {}

  private async completedCounts(cohortIds: string[]): Promise<Map<string, number>> {
    if (cohortIds.length === 0) return new Map();
    const rows = await this.prisma.student.groupBy({
      by: ["cohortId"],
      where: { cohortId: { in: cohortIds }, completedAt: { not: null } },
      _count: { _all: true },
    });
    return new Map(rows.map((row) => [row.cohortId, row._count._all]));
  }

  async listForFacilitator(facilitatorId: string): Promise<CohortSummary[]> {
    const cohorts = await this.prisma.cohort.findMany({
      where: { facilitatorId },
      include: summaryInclude,
      orderBy: { createdAt: "desc" },
    });
    const completed = await this.completedCounts(cohorts.map((cohort) => cohort.id));
    return cohorts.map((cohort) => toSummary(cohort, completed.get(cohort.id) ?? 0));
  }

  /** Returns 404 for classes owned by someone else, so IDs can't be probed. */
  async getForFacilitator(facilitatorId: string, cohortId: string): Promise<CohortSummary> {
    const cohort = await this.prisma.cohort.findFirst({
      where: { id: cohortId, facilitatorId },
      include: summaryInclude,
    });
    if (!cohort) throw apiError(HttpStatus.NOT_FOUND, "Class not found.");
    const completed = await this.completedCounts([cohort.id]);
    return toSummary(cohort, completed.get(cohort.id) ?? 0);
  }

  /** Joined students A to Z, then listed emails that haven't joined. 404 for a class owned by someone else. */
  async listStudents(facilitatorId: string, cohortId: string): Promise<ClassStudent[]> {
    const cohort = await this.prisma.cohort.findFirst({
      where: { id: cohortId, facilitatorId },
      select: {
        students: {
          select: { email: true, displayName: true, schoolId: true, completedAt: true },
          orderBy: { displayName: "asc" },
        },
        classList: { select: { email: true }, orderBy: { email: "asc" } },
      },
    });
    if (!cohort) throw apiError(HttpStatus.NOT_FOUND, "Class not found.");

    const joined: ClassStudent[] = cohort.students.map((student) => ({
      email: student.email,
      displayName: student.displayName,
      studentId: student.schoolId,
      joined: true,
      finished: student.completedAt !== null,
    }));
    const joinedEmails = new Set(cohort.students.map((student) => student.email));
    const notJoined: ClassStudent[] = cohort.classList
      .filter((entry) => !joinedEmails.has(entry.email))
      .map((entry) => ({ email: entry.email, displayName: null, studentId: null, joined: false, finished: false }));

    return [...joined, ...notJoined];
  }

  /** Throws 404 unless this facilitator owns the class. */
  private async assertOwnsCohort(facilitatorId: string, cohortId: string): Promise<void> {
    const cohort = await this.prisma.cohort.findFirst({ where: { id: cohortId, facilitatorId }, select: { id: true } });
    if (!cohort) throw apiError(HttpStatus.NOT_FOUND, "Class not found.");
  }

  /** Adds emails to the class list; ones already on it are skipped. */
  async addToClassList(facilitatorId: string, cohortId: string, emails: string[]): Promise<ClassStudent[]> {
    await this.assertOwnsCohort(facilitatorId, cohortId);
    await this.prisma.classListEntry.createMany({
      data: emails.map((email) => ({ cohortId, email })),
      skipDuplicates: true,
    });
    return this.listStudents(facilitatorId, cohortId);
  }

  /** Takes the email off the class list and, if they joined, deletes the student with their answers and logins. */
  async removeStudent(facilitatorId: string, cohortId: string, email: string): Promise<ClassStudent[]> {
    await this.assertOwnsCohort(facilitatorId, cohortId);
    const [listed, joined] = await this.prisma.$transaction([
      this.prisma.classListEntry.deleteMany({ where: { cohortId, email } }),
      this.prisma.student.deleteMany({ where: { cohortId, email } }),
    ]);
    if (listed.count === 0 && joined.count === 0) {
      throw apiError(HttpStatus.NOT_FOUND, "That student isn't in this class.");
    }
    return this.listStudents(facilitatorId, cohortId);
  }

  async create(facilitatorId: string, request: CreateCohortRequest): Promise<CohortSummary> {
    // A collision among 31^6 (~887 million) codes is rare; retry a few times anyway.
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const cohort = await this.prisma.cohort.create({
          data: {
            facilitatorId,
            name: request.name,
            term: request.term,
            teamSize: request.teamSize,
            teamSizeMax: request.teamSizeMax,
            joinCode: generateJoinCode(),
          },
          include: summaryInclude,
        });
        return toSummary(cohort, 0);
      } catch (error) {
        const isJoinCodeCollision =
          error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
        if (!isJoinCodeCollision) throw error;
      }
    }
    throw apiError(HttpStatus.SERVICE_UNAVAILABLE, "Could not create a unique join code. Try again.");
  }
}
