import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Project } from "./projects.schema";
import * as projectsRepository from "./projects.repository";
import * as projectsService from "./projects.service";
import { projectInputSchema } from "./projects.schema";

vi.mock("./projects.repository", () => ({
  createProject: vi.fn(),
  deleteProject: vi.fn(),
  getProjectById: vi.fn(),
  getProjectCount: vi.fn(),
  getProjectUsageCount: vi.fn(),
  listProjects: vi.fn(),
  removeProjectImage: vi.fn(),
  reorderProjects: vi.fn(),
  updateProject: vi.fn(),
}));

const userId = "11111111-1111-4111-8111-111111111111";

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    userId,
    title: "Portfolio",
    description: "",
    liveUrl: "",
    repoUrl: "",
    imagePath: null,
    imageUrl: null,
    usageCount: 0,
    tags: [],
    position: 0,
    createdAt: "2026-12-18T00:00:00.000Z",
    updatedAt: "2026-12-18T00:00:00.000Z",
    ...overrides,
  };
}

describe("projects service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects project image paths owned by another user", async () => {
    const input = projectInputSchema.parse({
      title: "Portfolio",
      imagePath:
        "33333333-3333-4333-8333-333333333333/44444444-4444-4444-8444-444444444444.png",
    });

    const result = await projectsService.saveProject(userId, {
      ...input,
      id: null,
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
    expect(projectsRepository.getProjectCount).not.toHaveBeenCalled();
    expect(projectsRepository.createProject).not.toHaveBeenCalled();
  });

  it("enforces the project limit before creating a row", async () => {
    vi.mocked(projectsRepository.getProjectCount).mockResolvedValue(30);

    const result = await projectsService.saveProject(userId, {
      ...projectInputSchema.parse({ title: "Portfolio" }),
      id: null,
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "LIMIT_REACHED" },
    });
    expect(projectsRepository.createProject).not.toHaveBeenCalled();
  });

  it("maps a concurrent database limit failure to a friendly result", async () => {
    vi.mocked(projectsRepository.getProjectCount).mockResolvedValue(29);
    vi.mocked(projectsRepository.createProject).mockResolvedValue({
      project: null,
      error: {
        code: "23514",
        details: "",
        hint: "",
        message: "Project limit reached",
        name: "PostgrestError",
        toJSON: () => ({
          code: "23514",
          details: "",
          hint: "",
          message: "Project limit reached",
          name: "PostgrestError",
        }),
      },
    });

    const result = await projectsService.saveProject(userId, {
      ...projectInputSchema.parse({ title: "Portfolio" }),
      id: null,
    });

    expect(result).toMatchObject({
      ok: false,
      error: { code: "LIMIT_REACHED" },
    });
  });

  it("rejects reorder requests that omit or duplicate owned projects", async () => {
    const first = makeProject();
    const second = makeProject({
      id: "33333333-3333-4333-8333-333333333333",
    });
    vi.mocked(projectsRepository.listProjects).mockResolvedValue([
      first,
      second,
    ]);

    const missing = await projectsService.reorderProjects(userId, [first.id]);
    const duplicate = await projectsService.reorderProjects(userId, [
      first.id,
      first.id,
    ]);

    expect(missing).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
    expect(duplicate).toMatchObject({
      ok: false,
      error: { code: "VALIDATION" },
    });
    expect(projectsRepository.reorderProjects).not.toHaveBeenCalled();
  });

  it("reports storage cleanup failures after a successful project update", async () => {
    const oldImagePath = `${userId}/44444444-4444-4444-8444-444444444444.jpg`;
    const existing = makeProject({
      imagePath: oldImagePath,
      imageUrl: "https://example.com/old.jpg",
    });
    const updated = makeProject();
    vi.mocked(projectsRepository.getProjectById).mockResolvedValue(existing);
    vi.mocked(projectsRepository.updateProject).mockResolvedValue({
      project: updated,
      error: null,
    });
    vi.mocked(projectsRepository.getProjectUsageCount).mockResolvedValue(2);
    vi.mocked(projectsRepository.removeProjectImage).mockResolvedValue({
      error: new Error("storage unavailable"),
    });

    const result = await projectsService.saveProject(userId, {
      ...projectInputSchema.parse({ title: "Portfolio" }),
      id: existing.id,
    });

    expect(result).toMatchObject({
      ok: true,
      data: {
        project: { ...updated, usageCount: 2 },
        imageCleanupWarning: true,
      },
    });
    expect(projectsRepository.removeProjectImage).toHaveBeenCalledWith(
      oldImagePath,
    );
  });

  it("reports how many portfolios use a project when it is deleted", async () => {
    const project = makeProject();
    vi.mocked(projectsRepository.getProjectById).mockResolvedValue(project);
    vi.mocked(projectsRepository.getProjectUsageCount).mockResolvedValue(3);
    vi.mocked(projectsRepository.deleteProject).mockResolvedValue({
      deleted: true,
      error: null,
    });

    const result = await projectsService.deleteProject(userId, project.id);

    expect(result).toEqual({
      ok: true,
      data: { imageCleanupWarning: false, portfolioUsageCount: 3 },
    });
    expect(projectsRepository.getProjectUsageCount).toHaveBeenCalledWith(
      project.id,
    );
  });
});
