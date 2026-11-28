import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  or,
  sql,
} from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  activityLogs,
  comments,
  consultationRequests,
  departments,
  developerApplications,
  platformSettings,
  projectLikes,
  projectMedia,
  projects,
  users,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  AuthRequest,
  optionalAuth,
  requireAdmin,
  requireAuth,
  requireDeveloper,
} from './src/middleware/auth.ts';
import { createMediaViewToken, verifyMediaViewToken } from './src/lib/mediaTokens.ts';
import { ThinkingLevel } from '@google/genai';
import { getGeminiClient } from './src/lib/gemini.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '6mb' }));

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function logActivity(
  actorName: string,
  action: string,
  target: string,
  category: 'project' | 'user' | 'application' | 'consultation' | 'comment'
) {
  try {
    await db.insert(activityLogs).values({ actorName, action, target, category });
  } catch (err) {
    console.warn('Activity log insert skipped:', (err as Error).message);
  }
}

async function enrichProjects(
  projectRows: (typeof projects.$inferSelect)[],
  currentUserId?: number
) {
  if (projectRows.length === 0) return [];

  const projectIds = projectRows.map((p) => p.id);
  const authorIds = [...new Set(projectRows.map((p) => p.authorId))];
  const deptIds = [...new Set(projectRows.map((p) => p.departmentId))];

  const [authorsList, deptsList, likesCounts, commentsCounts, userLikes] =
    await Promise.all([
      db.select().from(users).where(inArray(users.id, authorIds)),
      db.select().from(departments).where(inArray(departments.id, deptIds)),
      db
        .select({
          projectId: projectLikes.projectId,
          total: count(),
        })
        .from(projectLikes)
        .where(inArray(projectLikes.projectId, projectIds))
        .groupBy(projectLikes.projectId),
      db
        .select({
          projectId: comments.projectId,
          total: count(),
        })
        .from(comments)
        .where(inArray(comments.projectId, projectIds))
        .groupBy(comments.projectId),
      currentUserId
        ? db
            .select({ projectId: projectLikes.projectId })
            .from(projectLikes)
            .where(
              and(
                inArray(projectLikes.projectId, projectIds),
                eq(projectLikes.userId, currentUserId)
              )
            )
        : Promise.resolve([]),
    ]);

  const authorMap = new Map(authorsList.map((a) => [a.id, a]));
  const deptMap = new Map(deptsList.map((d) => [d.id, d]));
  const likeCountMap = new Map(likesCounts.map((l) => [l.projectId, Number(l.total)]));
  const commentCountMap = new Map(
    commentsCounts.map((c) => [c.projectId, Number(c.total)])
  );
  const likedSet = new Set(userLikes.map((l) => l.projectId));

  return projectRows.map((p) => {
    const author = authorMap.get(p.authorId);
    const department = deptMap.get(p.departmentId);
    const coverToken = p.coverImage
      ? createMediaViewToken({ projectId: p.id, kind: 'cover' })
      : null;

    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      summary: p.summary,
      description: p.description,
      collaborators: p.collaborators,
      objectives: p.objectives,
      methodology: p.methodology,
      tools: p.tools,
      results: p.results,
      status: p.status,
      coverTheme: p.coverTheme,
      coverViewUrl: coverToken ? `/api/media/view/${coverToken}` : null,
      viewsCount: p.viewsCount,
      featured: p.featured,
      isDemo: p.isDemo,
      publishedAt: p.publishedAt,
      likesCount: likeCountMap.get(p.id) ?? 0,
      commentsCount: commentCountMap.get(p.id) ?? 0,
      hasLiked: likedSet.has(p.id),
      department: department
        ? {
            id: department.id,
            slug: department.slug,
            name: department.name,
            shortName: department.shortName,
            accentColor: department.accentColor,
            coverTheme: department.coverTheme,
          }
        : null,
      author: author
        ? {
            id: author.id,
            name: author.name,
            slug: author.slug,
            avatarUrl: author.avatarUrl,
            specialization: author.specialization,
            isDemo: author.isDemo,
          }
        : null,
    };
  });
}

// ============================================================================
// BOOTSTRAP & STATS
// ============================================================================
app.get('/api/bootstrap', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();

    const [
      allDepts,
      allProjects,
      allDevs,
      totalUsersRes,
      totalLikesRes,
      totalCommentsRes,
      viewsSumRes,
      settingsRows,
    ] = await Promise.all([
      db.select().from(departments).orderBy(departments.id),
      db.select().from(projects).orderBy(desc(projects.featured), desc(projects.publishedAt)),
      db
        .select()
        .from(users)
        .where(or(eq(users.role, 'developer'), eq(users.role, 'admin')))
        .orderBy(users.id),
      db.select({ total: count() }).from(users),
      db.select({ total: count() }).from(projectLikes),
      db.select({ total: count() }).from(comments),
      db.select({ total: sql<number>`coalesce(sum(${projects.viewsCount}), 0)` }).from(projects),
      db.select().from(platformSettings),
    ]);

    const enrichedProjects = await enrichProjects(allProjects, req.dbUser?.id);

    const deptCounts = new Map<number, number>();
    for (const p of allProjects) {
      deptCounts.set(p.departmentId, (deptCounts.get(p.departmentId) ?? 0) + 1);
    }

    const enrichedDepts = allDepts.map((d) => ({
      ...d,
      projectCount: deptCounts.get(d.id) ?? 0,
    }));

    const developersSafe = allDevs.map((u) => ({
      id: u.id,
      name: u.name,
      slug: u.slug,
      role: u.role,
      avatarUrl: u.avatarUrl,
      bio: u.bio,
      specialization: u.specialization,
      departmentSlug: u.departmentSlug,
      skills: u.skills,
      location: u.location,
      isDemo: u.isDemo,
      projectsCount: allProjects.filter((p) => p.authorId === u.id).length,
    }));

    const settingsMap: Record<string, string> = {};
    for (const s of settingsRows) {
      settingsMap[s.key] = s.value;
    }

    res.json({
      user: req.dbUser || null,
      departments: enrichedDepts,
      projects: enrichedProjects,
      developers: developersSafe,
      stats: {
        totalProjects: allProjects.length,
        activeDevelopers: allDevs.length,
        totalUsers: Number(totalUsersRes[0]?.total ?? 0),
        totalLikes: Number(totalLikesRes[0]?.total ?? 0),
        totalComments: Number(totalCommentsRes[0]?.total ?? 0),
        totalViews: Number(viewsSumRes[0]?.total ?? 0),
        hasDemoData: allProjects.some((p) => p.isDemo),
      },
      settings: settingsMap,
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Erro ao carregar dados iniciais da plataforma.' });
  }
});

// ============================================================================
// AUTH & PROFILE
// ============================================================================
app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const user = req.dbUser!;

    const [myProjects, myApps, myLikesCount] = await Promise.all([
      db.select().from(projects).where(eq(projects.authorId, user.id)).orderBy(desc(projects.publishedAt)),
      db
        .select()
        .from(developerApplications)
        .where(
          or(
            eq(developerApplications.userId, user.id),
            eq(developerApplications.email, user.email)
          )
        )
        .orderBy(desc(developerApplications.createdAt))
        .limit(1),
      db
        .select({ total: count() })
        .from(projectLikes)
        .innerJoin(projects, eq(projectLikes.projectId, projects.id))
        .where(eq(projects.authorId, user.id)),
    ]);

    const totalViews = myProjects.reduce((acc, p) => acc + p.viewsCount, 0);

    res.json({
      user,
      application: myApps[0] || null,
      stats: {
        publishedProjects: myProjects.length,
        totalViews,
        totalLikesReceived: Number(myLikesCount[0]?.total ?? 0),
      },
    });
  } catch (err) {
    console.error('Auth me error:', err);
    res.status(500).json({ error: 'Erro ao obter perfil autenticado.' });
  }
});

app.put('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.dbUser!;
    const {
      name,
      bio,
      specialization,
      departmentSlug,
      skills,
      education,
      experience,
      location,
      phone,
      website,
      linkedin,
      github,
      avatarUrl,
    } = req.body || {};

    if (name !== undefined && (typeof name !== 'string' || name.trim().length < 2)) {
      return res.status(400).json({ error: 'O nome deve ter pelo menos 2 caracteres.' });
    }

    const safeUrl = (val: unknown): string | null => {
      if (typeof val !== 'string' || !val.trim()) return null;
      const trimmed = val.trim();
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      return `https://${trimmed}`;
    };

    const safeAvatar =
      typeof avatarUrl === 'string' &&
      (avatarUrl.startsWith('data:image/') || /^https?:\/\//i.test(avatarUrl))
        ? avatarUrl
        : user.avatarUrl;

    const cleanSkills = Array.isArray(skills)
      ? skills
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .map((s) => s.trim())
          .slice(0, 20)
      : user.skills;

    const [updated] = await db
      .update(users)
      .set({
        name: typeof name === 'string' ? name.trim() : user.name,
        bio: typeof bio === 'string' ? bio.trim() : user.bio,
        specialization:
          typeof specialization === 'string' ? specialization.trim() : user.specialization,
        departmentSlug:
          typeof departmentSlug === 'string' ? departmentSlug.trim() : user.departmentSlug,
        skills: cleanSkills,
        education: typeof education === 'string' ? education.trim() : user.education,
        experience: typeof experience === 'string' ? experience.trim() : user.experience,
        location: typeof location === 'string' ? location.trim() : user.location,
        phone: typeof phone === 'string' ? phone.trim() : user.phone,
        website: website !== undefined ? safeUrl(website) : user.website,
        linkedin: linkedin !== undefined ? safeUrl(linkedin) : user.linkedin,
        github: github !== undefined ? safeUrl(github) : user.github,
        avatarUrl: safeAvatar,
      })
      .where(eq(users.id, user.id))
      .returning();

    res.json({ user: updated });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Erro ao atualizar perfil.' });
  }
});

// ============================================================================
// DEPARTMENTS
// ============================================================================
app.get('/api/departments', async (_req, res) => {
  try {
    await ensureSeeded();
    const [depts, allProjects, allDevs] = await Promise.all([
      db.select().from(departments).orderBy(departments.id),
      db.select({ id: projects.id, departmentId: projects.departmentId }).from(projects),
      db
        .select({ id: users.id, departmentSlug: users.departmentSlug })
        .from(users)
        .where(or(eq(users.role, 'developer'), eq(users.role, 'admin'))),
    ]);

    const result = depts.map((d) => ({
      ...d,
      projectCount: allProjects.filter((p) => p.departmentId === d.id).length,
      developerCount: allDevs.filter((u) => u.departmentSlug === d.slug).length,
    }));

    res.json({ departments: result });
  } catch (err) {
    console.error('Departments list error:', err);
    res.status(500).json({ error: 'Erro ao carregar departamentos.' });
  }
});

app.get('/api/departments/:slug', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const slug = String(req.params.slug || '');
    const deptRows = await db
      .select()
      .from(departments)
      .where(eq(departments.slug, slug))
      .limit(1);

    if (deptRows.length === 0) {
      return res.status(404).json({ error: 'Departamento não encontrado.' });
    }
    const department = deptRows[0];

    const [deptProjects, deptDevs] = await Promise.all([
      db
        .select()
        .from(projects)
        .where(eq(projects.departmentId, department.id))
        .orderBy(desc(projects.publishedAt)),
      db
        .select()
        .from(users)
        .where(
          and(
            eq(users.departmentSlug, department.slug),
            or(eq(users.role, 'developer'), eq(users.role, 'admin'))
          )
        ),
    ]);

    const enriched = await enrichProjects(deptProjects, req.dbUser?.id);
    const popularProjects = [...enriched].sort(
      (a, b) => b.likesCount + b.viewsCount - (a.likesCount + a.viewsCount)
    );

    res.json({
      department,
      projects: enriched,
      popularProjects: popularProjects.slice(0, 4),
      recentProjects: enriched.slice(0, 4),
      developers: deptDevs.map((u) => ({
        id: u.id,
        name: u.name,
        slug: u.slug,
        avatarUrl: u.avatarUrl,
        specialization: u.specialization,
        skills: u.skills,
        location: u.location,
        isDemo: u.isDemo,
      })),
    });
  } catch (err) {
    console.error('Department detail error:', err);
    res.status(500).json({ error: 'Erro ao carregar departamento.' });
  }
});

app.post('/api/departments', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const { name, shortName, description, iconName, accentColor, coverTheme } = req.body || {};
    if (!name || typeof name !== 'string' || name.trim().length < 3) {
      return res.status(400).json({ error: 'Nome do departamento inválido.' });
    }
    if (!description || typeof description !== 'string' || description.trim().length < 10) {
      return res.status(400).json({ error: 'Descrição do departamento demasiado curta.' });
    }

    const baseSlug = slugify(name.trim());
    const slug = baseSlug || `dep-${Date.now()}`;

    const [created] = await db
      .insert(departments)
      .values({
        slug,
        name: name.trim(),
        shortName: typeof shortName === 'string' && shortName.trim() ? shortName.trim() : name.trim(),
        description: description.trim(),
        iconName: typeof iconName === 'string' ? iconName : 'Layers',
        accentColor: typeof accentColor === 'string' ? accentColor : '#A3F45B',
        coverTheme: typeof coverTheme === 'string' ? coverTheme : 'tech',
      })
      .returning();

    await logActivity(req.dbUser!.name, 'Criou categoria', created.name, 'project');
    res.status(201).json({ department: created });
  } catch (err) {
    console.error('Create department error:', err);
    res.status(500).json({ error: 'Erro ao criar nova categoria (verifique se já existe).' });
  }
});

// ============================================================================
// PROJECTS & INTERACTIONS
// ============================================================================
app.get('/api/projects', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const deptSlug = typeof req.query.department === 'string' ? req.query.department.trim() : '';
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'recent';

    const conditions = [];
    if (deptSlug) {
      const dept = await db
        .select()
        .from(departments)
        .where(eq(departments.slug, deptSlug))
        .limit(1);
      if (dept.length > 0) {
        conditions.push(eq(projects.departmentId, dept[0].id));
      }
    }
    if (status) {
      conditions.push(eq(projects.status, status));
    }
    if (q) {
      conditions.push(
        or(
          ilike(projects.title, `%${q}%`),
          ilike(projects.summary, `%${q}%`),
          ilike(projects.description, `%${q}%`)
        )
      );
    }

    const rows =
      conditions.length > 0
        ? await db
            .select()
            .from(projects)
            .where(and(...conditions))
            .orderBy(desc(projects.publishedAt))
        : await db.select().from(projects).orderBy(desc(projects.publishedAt));

    let enriched = await enrichProjects(rows, req.dbUser?.id);

    if (sort === 'popular') {
      enriched = enriched.sort((a, b) => b.likesCount - a.likesCount);
    } else if (sort === 'views') {
      enriched = enriched.sort((a, b) => b.viewsCount - a.viewsCount);
    }

    res.json({ projects: enriched });
  } catch (err) {
    console.error('Projects list error:', err);
    res.status(500).json({ error: 'Erro ao listar projetos.' });
  }
});

app.get('/api/projects/:slug', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const slug = String(req.params.slug || '');
    const projRows = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, slug))
      .limit(1);

    if (projRows.length === 0) {
      return res.status(404).json({ error: 'Projeto não encontrado.' });
    }
    const proj = projRows[0];

    // Increment real view counter in database
    await db
      .update(projects)
      .set({ viewsCount: sql`${projects.viewsCount} + 1` })
      .where(eq(projects.id, proj.id));

    const updatedProj = { ...proj, viewsCount: proj.viewsCount + 1 };
    const [enriched] = await enrichProjects([updatedProj], req.dbUser?.id);

    const [mediaRows, commentRows] = await Promise.all([
      db
        .select()
        .from(projectMedia)
        .where(eq(projectMedia.projectId, proj.id))
        .orderBy(projectMedia.sortOrder),
      db
        .select()
        .from(comments)
        .where(eq(comments.projectId, proj.id))
        .orderBy(comments.createdAt),
    ]);

    const commentAuthorIds = [...new Set(commentRows.map((c) => c.userId))];
    const commentAuthors =
      commentAuthorIds.length > 0
        ? await db.select().from(users).where(inArray(users.id, commentAuthorIds))
        : [];
    const commentAuthorMap = new Map(commentAuthors.map((u) => [u.id, u]));

    const formattedComments = commentRows.map((c) => {
      const u = commentAuthorMap.get(c.userId);
      return {
        id: c.id,
        projectId: c.projectId,
        parentId: c.parentId,
        content: c.content,
        createdAt: c.createdAt,
        author: u
          ? {
              id: u.id,
              name: u.name,
              slug: u.slug,
              role: u.role,
              avatarUrl: u.avatarUrl,
            }
          : { id: 0, name: 'Utilizador', slug: '', role: 'visitor', avatarUrl: null },
      };
    });

    // Protected viewer media — only expose signed temporary view tokens, never raw base64/downloads
    const protectedMedia = mediaRows.map((m) => {
      const token = createMediaViewToken({ mediaId: m.id, projectId: proj.id, kind: 'plate' });
      return {
        id: m.id,
        title: m.title,
        mediaType: m.mediaType,
        contentPages: m.contentPages,
        protectedViewUrl: m.imageData ? `/api/media/view/${token}` : null,
      };
    });

    res.json({
      project: enriched,
      media: protectedMedia,
      comments: formattedComments,
    });
  } catch (err) {
    console.error('Project detail error:', err);
    res.status(500).json({ error: 'Erro ao carregar detalhes do projeto.' });
  }
});

app.post('/api/projects', requireAuth, requireDeveloper, async (req: AuthRequest, res) => {
  try {
    const user = req.dbUser!;
    const {
      title,
      summary,
      description,
      departmentId,
      collaborators,
      objectives,
      methodology,
      tools,
      results,
      status,
      coverTheme,
      coverImage,
      documentPages,
      plateImage,
      plateTitle,
    } = req.body || {};

    if (!title || typeof title !== 'string' || title.trim().length < 4) {
      return res.status(400).json({ error: 'Título do projeto deve ter pelo menos 4 caracteres.' });
    }
    if (!summary || typeof summary !== 'string' || summary.trim().length < 15) {
      return res.status(400).json({ error: 'Resumo do projeto demasiado curto.' });
    }
    if (!departmentId || typeof Number(departmentId) !== 'number') {
      return res.status(400).json({ error: 'Selecione um departamento válido.' });
    }

    const deptCheck = await db
      .select()
      .from(departments)
      .where(eq(departments.id, Number(departmentId)))
      .limit(1);
    if (deptCheck.length === 0) {
      return res.status(400).json({ error: 'Departamento selecionado não existe.' });
    }

    const slug = `${slugify(title)}-${Date.now().toString(36)}`;
    const safeCoverImage =
      typeof coverImage === 'string' && coverImage.startsWith('data:image/')
        ? coverImage
        : null;

    const [created] = await db
      .insert(projects)
      .values({
        slug,
        title: title.trim(),
        summary: summary.trim(),
        description:
          typeof description === 'string' && description.trim()
            ? description.trim()
            : summary.trim(),
        departmentId: Number(departmentId),
        authorId: user.id,
        collaborators: Array.isArray(collaborators)
          ? collaborators.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
          : [],
        objectives:
          typeof objectives === 'string' && objectives.trim()
            ? objectives.trim()
            : 'Definido na documentação do projeto.',
        methodology:
          typeof methodology === 'string' && methodology.trim()
            ? methodology.trim()
            : 'Metodologia aplicada pela equipa multidisciplinar.',
        tools: Array.isArray(tools)
          ? tools.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
          : [],
        results:
          typeof results === 'string' && results.trim()
            ? results.trim()
            : 'Em validação contínua.',
        status: typeof status === 'string' && status.trim() ? status.trim() : 'Em Curso',
        coverTheme:
          typeof coverTheme === 'string' && coverTheme.trim()
            ? coverTheme.trim()
            : deptCheck[0].coverTheme,
        coverImage: safeCoverImage,
        isDemo: false,
      })
      .returning();

    // Create protected online document dossier
    const pages =
      Array.isArray(documentPages) && documentPages.length > 0
        ? documentPages
        : [
            {
              heading: '1. Resumo Técnico e Objetivos',
              body: created.objectives,
              metrics: [`Estado: ${created.status}`, `Departamento: ${deptCheck[0].name}`],
            },
            {
              heading: '2. Metodologia e Resultados',
              body: `${created.methodology}\n\nResultados: ${created.results}`,
            },
          ];

    await db.insert(projectMedia).values({
      projectId: created.id,
      title: 'Documento Técnico Online',
      mediaType: 'document_pages',
      contentPages: pages,
      sortOrder: 0,
    });

    if (typeof plateImage === 'string' && plateImage.startsWith('data:image/')) {
      await db.insert(projectMedia).values({
        projectId: created.id,
        title: typeof plateTitle === 'string' && plateTitle.trim() ? plateTitle.trim() : 'Prancha Visual do Projeto',
        mediaType: 'visual_plate',
        contentPages: [],
        imageData: plateImage,
        sortOrder: 1,
      });
    }

    await logActivity(user.name, 'Publicou projeto', created.title, 'project');

    const [enriched] = await enrichProjects([created], user.id);
    res.status(201).json({ project: enriched });
  } catch (err) {
    console.error('Create project error:', err);
    res.status(500).json({ error: 'Erro ao publicar projeto.' });
  }
});

app.put('/api/projects/:id', requireAuth, requireDeveloper, async (req: AuthRequest, res) => {
  try {
    const projectId = Number(req.params.id);
    const user = req.dbUser!;

    const existing = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Projeto não encontrado.' });
    }
    const current = existing[0];

    if (current.authorId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Sem permissão para editar este projeto.' });
    }

    const {
      title,
      summary,
      description,
      objectives,
      methodology,
      results,
      status,
      tools,
      collaborators,
      featured,
    } = req.body || {};

    const [updated] = await db
      .update(projects)
      .set({
        title: typeof title === 'string' && title.trim() ? title.trim() : current.title,
        summary: typeof summary === 'string' && summary.trim() ? summary.trim() : current.summary,
        description:
          typeof description === 'string' && description.trim()
            ? description.trim()
            : current.description,
        objectives:
          typeof objectives === 'string' && objectives.trim()
            ? objectives.trim()
            : current.objectives,
        methodology:
          typeof methodology === 'string' && methodology.trim()
            ? methodology.trim()
            : current.methodology,
        results: typeof results === 'string' && results.trim() ? results.trim() : current.results,
        status: typeof status === 'string' && status.trim() ? status.trim() : current.status,
        tools: Array.isArray(tools) ? tools : current.tools,
        collaborators: Array.isArray(collaborators) ? collaborators : current.collaborators,
        featured:
          user.role === 'admin' && typeof featured === 'boolean'
            ? featured
            : current.featured,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, projectId))
      .returning();

    const [enriched] = await enrichProjects([updated], user.id);
    res.json({ project: enriched });
  } catch (err) {
    console.error('Update project error:', err);
    res.status(500).json({ error: 'Erro ao atualizar projeto.' });
  }
});

app.delete('/api/projects/:id', requireAuth, requireDeveloper, async (req: AuthRequest, res) => {
  try {
    const projectId = Number(req.params.id);
    const user = req.dbUser!;

    const existing = await db
      .select()
      .from(projects)
      .where(eq(projects.id, projectId))
      .limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Projeto não encontrado.' });
    }
    const current = existing[0];

    if (current.authorId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Sem permissão para eliminar este projeto.' });
    }

    await db.delete(projects).where(eq(projects.id, projectId));
    await logActivity(user.name, 'Eliminou projeto', current.title, 'project');

    res.json({ deleted: true });
  } catch (err) {
    console.error('Delete project error:', err);
    res.status(500).json({ error: 'Erro ao eliminar projeto.' });
  }
});

app.post('/api/projects/:id/like', requireAuth, async (req: AuthRequest, res) => {
  try {
    const projectId = Number(req.params.id);
    const user = req.dbUser!;

    const existingLike = await db
      .select()
      .from(projectLikes)
      .where(and(eq(projectLikes.projectId, projectId), eq(projectLikes.userId, user.id)))
      .limit(1);

    let liked = false;
    if (existingLike.length > 0) {
      await db
        .delete(projectLikes)
        .where(eq(projectLikes.id, existingLike[0].id));
      liked = false;
    } else {
      await db
        .insert(projectLikes)
        .values({ projectId, userId: user.id })
        .onConflictDoNothing();
      liked = true;
    }

    const [{ total }] = await db
      .select({ total: count() })
      .from(projectLikes)
      .where(eq(projectLikes.projectId, projectId));

    res.json({ liked, likesCount: Number(total) });
  } catch (err) {
    console.error('Like error:', err);
    res.status(500).json({ error: 'Erro ao registar gosto.' });
  }
});

app.post('/api/projects/:id/comments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const projectId = Number(req.params.id);
    const user = req.dbUser!;
    const { content, parentId } = req.body || {};

    if (!content || typeof content !== 'string' || content.trim().length < 2) {
      return res.status(400).json({ error: 'O comentário não pode estar vazio.' });
    }

    const [created] = await db
      .insert(comments)
      .values({
        projectId,
        userId: user.id,
        parentId: parentId ? Number(parentId) : null,
        content: content.trim().slice(0, 1500),
      })
      .returning();

    await logActivity(user.name, 'Comentou em projeto', `#${projectId}`, 'comment');

    res.status(201).json({
      comment: {
        id: created.id,
        projectId: created.projectId,
        parentId: created.parentId,
        content: created.content,
        createdAt: created.createdAt,
        author: {
          id: user.id,
          name: user.name,
          slug: user.slug,
          role: user.role,
          avatarUrl: user.avatarUrl,
        },
      },
    });
  } catch (err) {
    console.error('Create comment error:', err);
    res.status(500).json({ error: 'Erro ao publicar comentário.' });
  }
});

app.delete('/api/comments/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const commentId = Number(req.params.id);
    const user = req.dbUser!;

    const existing = await db
      .select()
      .from(comments)
      .where(eq(comments.id, commentId))
      .limit(1);
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Comentário não encontrado.' });
    }

    if (existing[0].userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Sem permissão para remover este comentário.' });
    }

    await db.delete(comments).where(eq(comments.parentId, commentId));
    await db.delete(comments).where(eq(comments.id, commentId));
    res.json({ deleted: true });
  } catch (err) {
    console.error('Delete comment error:', err);
    res.status(500).json({ error: 'Erro ao remover comentário.' });
  }
});

// ============================================================================
// PROTECTED ONLINE MEDIA VIEWER STREAM (NO DOWNLOADS)
// ============================================================================
app.get('/api/media/view/:token', async (req, res) => {
  const payload = verifyMediaViewToken(String(req.params.token || ''));
  if (!payload) {
    return res.status(403).json({ error: 'Ligação de visualização expirada ou inválida.' });
  }

  try {
    let dataUri: string | null = null;
    if (payload.kind === 'cover' && payload.projectId) {
      const [proj] = await db
        .select({ coverImage: projects.coverImage })
        .from(projects)
        .where(eq(projects.id, payload.projectId))
        .limit(1);
      dataUri = proj?.coverImage || null;
    } else if (payload.kind === 'plate' && payload.mediaId) {
      const [med] = await db
        .select({ imageData: projectMedia.imageData })
        .from(projectMedia)
        .where(eq(projectMedia.id, payload.mediaId))
        .limit(1);
      dataUri = med?.imageData || null;
    }

    if (!dataUri) {
      return res.status(404).json({ error: 'Conteúdo visual indisponível.' });
    }

    const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(dataUri);
    if (!match) {
      return res.status(400).json({ error: 'Formato visual não suportado.' });
    }

    const mimeType = match[1];
    const buffer = Buffer.from(match[2], 'base64');

    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Cache-Control', 'no-store, private, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(buffer);
  } catch (err) {
    console.error('Protected media view error:', err);
    res.status(500).json({ error: 'Erro ao renderizar recurso visual.' });
  }
});

// ============================================================================
// DEVELOPERS DIRECTORY & PUBLIC PROFILES
// ============================================================================
app.get('/api/developers', async (_req, res) => {
  try {
    await ensureSeeded();
    const [devs, allProjects] = await Promise.all([
      db
        .select()
        .from(users)
        .where(or(eq(users.role, 'developer'), eq(users.role, 'admin')))
        .orderBy(users.id),
      db.select({ id: projects.id, authorId: projects.authorId, viewsCount: projects.viewsCount }).from(projects),
    ]);

    const result = devs.map((u) => {
      const userProjects = allProjects.filter((p) => p.authorId === u.id);
      return {
        id: u.id,
        name: u.name,
        slug: u.slug,
        role: u.role,
        avatarUrl: u.avatarUrl,
        bio: u.bio,
        specialization: u.specialization,
        departmentSlug: u.departmentSlug,
        skills: u.skills,
        education: u.education,
        experience: u.experience,
        location: u.location,
        isDemo: u.isDemo,
        projectsCount: userProjects.length,
        totalViews: userProjects.reduce((acc, p) => acc + p.viewsCount, 0),
      };
    });

    res.json({ developers: result });
  } catch (err) {
    console.error('Developers list error:', err);
    res.status(500).json({ error: 'Erro ao listar desenvolvedores.' });
  }
});

app.get('/api/developers/:slug', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const slug = String(req.params.slug || '');
    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.slug, slug))
      .limit(1);

    if (userRows.length === 0) {
      return res.status(404).json({ error: 'Perfil não encontrado.' });
    }

    const dev = userRows[0];
    const [authoredProjects, allProjects] = await Promise.all([
      db
        .select()
        .from(projects)
        .where(eq(projects.authorId, dev.id))
        .orderBy(desc(projects.publishedAt)),
      db.select().from(projects).orderBy(desc(projects.publishedAt)),
    ]);

    const collaborations = allProjects.filter(
      (p) =>
        p.authorId !== dev.id &&
        Array.isArray(p.collaborators) &&
        p.collaborators.some((c) => c.toLowerCase().includes(dev.name.toLowerCase()))
    );

    const [enrichedAuthored, enrichedCollabs] = await Promise.all([
      enrichProjects(authoredProjects, req.dbUser?.id),
      enrichProjects(collaborations, req.dbUser?.id),
    ]);

    const totalViews = enrichedAuthored.reduce((acc, p) => acc + p.viewsCount, 0);
    const totalLikes = enrichedAuthored.reduce((acc, p) => acc + p.likesCount, 0);

    res.json({
      developer: {
        id: dev.id,
        name: dev.name,
        slug: dev.slug,
        role: dev.role,
        avatarUrl: dev.avatarUrl,
        bio: dev.bio,
        specialization: dev.specialization,
        departmentSlug: dev.departmentSlug,
        skills: dev.skills,
        education: dev.education,
        experience: dev.experience,
        location: dev.location,
        phone: dev.phone,
        email: dev.email,
        website: dev.website,
        linkedin: dev.linkedin,
        github: dev.github,
        isDemo: dev.isDemo,
        createdAt: dev.createdAt,
      },
      publishedProjects: enrichedAuthored,
      collaborations: enrichedCollabs,
      stats: {
        publishedCount: enrichedAuthored.length,
        collaborationsCount: enrichedCollabs.length,
        totalViews,
        totalLikes,
      },
    });
  } catch (err) {
    console.error('Developer profile error:', err);
    res.status(500).json({ error: 'Erro ao carregar perfil do desenvolvedor.' });
  }
});

// ============================================================================
// APPLICATIONS ("JUNTE-SE À KU TIVA")
// ============================================================================
app.post('/api/applications', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      location,
      specialization,
      education,
      skills,
      experience,
      portfolioUrl,
      motivation,
    } = req.body || {};

    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 3) {
      return res.status(400).json({ error: 'Indique o seu nome completo.' });
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Indique um endereço de email válido.' });
    }
    if (!phone || typeof phone !== 'string' || phone.trim().length < 6) {
      return res.status(400).json({ error: 'Indique um contacto telefónico válido.' });
    }
    if (!location || !specialization || !education || !experience || !motivation) {
      return res.status(400).json({ error: 'Preencha todos os campos obrigatórios da candidatura.' });
    }

    const skillsArray = Array.isArray(skills)
      ? skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : typeof skills === 'string'
      ? skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const [created] = await db
      .insert(developerApplications)
      .values({
        userId: req.dbUser?.id || null,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        location: String(location).trim(),
        specialization: String(specialization).trim(),
        education: String(education).trim(),
        skills: skillsArray,
        experience: String(experience).trim(),
        portfolioUrl: portfolioUrl ? String(portfolioUrl).trim() : null,
        motivation: String(motivation).trim(),
        status: 'pending',
      })
      .returning();

    await logActivity(fullName.trim(), 'Submeteu candidatura', String(specialization).trim(), 'application');

    res.status(201).json({ application: created });
  } catch (err) {
    console.error('Create application error:', err);
    res.status(500).json({ error: 'Erro ao submeter candidatura.' });
  }
});

app.get('/api/applications/mine', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = req.dbUser!;
    const rows = await db
      .select()
      .from(developerApplications)
      .where(
        or(
          eq(developerApplications.userId, user.id),
          eq(developerApplications.email, user.email)
        )
      )
      .orderBy(desc(developerApplications.createdAt));

    res.json({ applications: rows });
  } catch (err) {
    console.error('My applications error:', err);
    res.status(500).json({ error: 'Erro ao consultar candidatura.' });
  }
});

// ============================================================================
// CONSULTATION REQUESTS
// ============================================================================
app.post('/api/consultations', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const {
      clientName,
      organization,
      contact,
      departmentSlug,
      description,
      budget,
      deadline,
    } = req.body || {};

    if (!clientName || typeof clientName !== 'string' || clientName.trim().length < 2) {
      return res.status(400).json({ error: 'Indique o seu nome.' });
    }
    if (!contact || typeof contact !== 'string' || contact.trim().length < 5) {
      return res.status(400).json({ error: 'Indique um email ou telefone para contacto.' });
    }
    if (!departmentSlug || typeof departmentSlug !== 'string') {
      return res.status(400).json({ error: 'Selecione a área pretendida.' });
    }
    if (!description || typeof description !== 'string' || description.trim().length < 15) {
      return res.status(400).json({ error: 'Descreva a necessidade do projeto com mais detalhe.' });
    }
    if (!deadline || typeof deadline !== 'string') {
      return res.status(400).json({ error: 'Indique o prazo pretendido.' });
    }

    const [created] = await db
      .insert(consultationRequests)
      .values({
        userId: req.dbUser?.id || null,
        clientName: clientName.trim(),
        organization: organization ? String(organization).trim() : null,
        contact: contact.trim(),
        departmentSlug: departmentSlug.trim(),
        description: description.trim(),
        budget: budget ? String(budget).trim() : null,
        deadline: deadline.trim(),
        status: 'new',
      })
      .returning();

    await logActivity(
      clientName.trim(),
      'Solicitou consultoria',
      departmentSlug.trim(),
      'consultation'
    );

    res.status(201).json({ consultation: created });
  } catch (err) {
    console.error('Create consultation error:', err);
    res.status(500).json({ error: 'Erro ao submeter pedido de consultoria.' });
  }
});

// ============================================================================
// GLOBAL SEARCH
// ============================================================================
app.get('/api/search', optionalAuth, async (req: AuthRequest, res) => {
  try {
    await ensureSeeded();
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const type = typeof req.query.type === 'string' ? req.query.type : 'all';
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'relevance';

    const [allProjects, allDevs, allDepts] = await Promise.all([
      db.select().from(projects).orderBy(desc(projects.publishedAt)),
      db
        .select()
        .from(users)
        .where(or(eq(users.role, 'developer'), eq(users.role, 'admin'))),
      db.select().from(departments).orderBy(departments.id),
    ]);

    const enrichedProjects = await enrichProjects(allProjects, req.dbUser?.id);

    const matchedProjects =
      type === 'all' || type === 'projects'
        ? enrichedProjects.filter((p) => {
            if (!q) return true;
            return (
              p.title.toLowerCase().includes(q) ||
              p.summary.toLowerCase().includes(q) ||
              p.description.toLowerCase().includes(q) ||
              p.tools.some((t) => t.toLowerCase().includes(q)) ||
              (p.department?.name.toLowerCase().includes(q) ?? false) ||
              (p.author?.name.toLowerCase().includes(q) ?? false)
            );
          })
        : [];

    if (sort === 'popular') {
      matchedProjects.sort((a, b) => b.likesCount - a.likesCount);
    } else if (sort === 'views') {
      matchedProjects.sort((a, b) => b.viewsCount - a.viewsCount);
    } else if (sort === 'recent') {
      matchedProjects.sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }

    const matchedDevelopers =
      type === 'all' || type === 'developers' || type === 'skills'
        ? allDevs
            .filter((u) => {
              if (!q) return true;
              return (
                u.name.toLowerCase().includes(q) ||
                (u.specialization?.toLowerCase().includes(q) ?? false) ||
                (u.bio?.toLowerCase().includes(q) ?? false) ||
                u.skills.some((s) => s.toLowerCase().includes(q))
              );
            })
            .map((u) => ({
              id: u.id,
              name: u.name,
              slug: u.slug,
              specialization: u.specialization,
              skills: u.skills,
              location: u.location,
              avatarUrl: u.avatarUrl,
              isDemo: u.isDemo,
            }))
        : [];

    const matchedDepartments =
      type === 'all' || type === 'categories' || type === 'services'
        ? allDepts.filter((d) => {
            if (!q) return true;
            return (
              d.name.toLowerCase().includes(q) ||
              d.description.toLowerCase().includes(q)
            );
          })
        : [];

    const allSkills = [...new Set(allDevs.flatMap((d) => d.skills))].filter((s) =>
      q ? s.toLowerCase().includes(q) : true
    );

    const servicesList = allDepts.map((d) => ({
      slug: d.slug,
      title: `Consultoria em ${d.name}`,
      description: d.description,
      departmentSlug: d.slug,
    })).filter((srv) =>
      !q || srv.title.toLowerCase().includes(q) || srv.description.toLowerCase().includes(q)
    );

    res.json({
      projects: matchedProjects,
      developers: matchedDevelopers,
      categories: matchedDepartments,
      skills: allSkills,
      services: type === 'all' || type === 'services' ? servicesList : [],
    });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Erro na pesquisa global.' });
  }
});

// ============================================================================
// ADMIN DASHBOARD & GOVERNANCE ROUTES
// ============================================================================
app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const [
      [usersTotal],
      [devsTotal],
      [projectsTotal],
      [likesTotal],
      [commentsTotal],
      [viewsTotal],
      [pendingAppsTotal],
      [consultationsTotal],
      recentActivity,
      allUsers,
      allApps,
      allConsultations,
      recentComments,
      settingsRows,
    ] = await Promise.all([
      db.select({ total: count() }).from(users),
      db
        .select({ total: count() })
        .from(users)
        .where(or(eq(users.role, 'developer'), eq(users.role, 'admin'))),
      db.select({ total: count() }).from(projects),
      db.select({ total: count() }).from(projectLikes),
      db.select({ total: count() }).from(comments),
      db.select({ total: sql<number>`coalesce(sum(${projects.viewsCount}), 0)` }).from(projects),
      db
        .select({ total: count() })
        .from(developerApplications)
        .where(
          or(
            eq(developerApplications.status, 'pending'),
            eq(developerApplications.status, 'interview'),
            eq(developerApplications.status, 'practical_test')
          )
        ),
      db.select({ total: count() }).from(consultationRequests),
      db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(20),
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(developerApplications).orderBy(desc(developerApplications.createdAt)),
      db.select().from(consultationRequests).orderBy(desc(consultationRequests.createdAt)),
      db.select().from(comments).orderBy(desc(comments.createdAt)).limit(30),
      db.select().from(platformSettings),
    ]);

    const commentAuthorIds = [...new Set(recentComments.map((c) => c.userId))];
    const commentAuthors =
      commentAuthorIds.length > 0
        ? await db.select().from(users).where(inArray(users.id, commentAuthorIds))
        : [];
    const authorMap = new Map(commentAuthors.map((u) => [u.id, u.name]));

    const settingsMap: Record<string, string> = {};
    for (const s of settingsRows) settingsMap[s.key] = s.value;

    res.json({
      metrics: {
        totalUsers: Number(usersTotal?.total ?? 0),
        activeDevelopers: Number(devsTotal?.total ?? 0),
        publishedProjects: Number(projectsTotal?.total ?? 0),
        totalLikes: Number(likesTotal?.total ?? 0),
        totalComments: Number(commentsTotal?.total ?? 0),
        totalViews: Number(viewsTotal?.total ?? 0),
        pendingApplications: Number(pendingAppsTotal?.total ?? 0),
        consultationRequests: Number(consultationsTotal?.total ?? 0),
      },
      recentActivity,
      users: allUsers,
      applications: allApps,
      consultations: allConsultations,
      comments: recentComments.map((c) => ({
        ...c,
        authorName: authorMap.get(c.userId) || 'Utilizador',
      })),
      settings: settingsMap,
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({ error: 'Erro ao carregar painel administrativo.' });
  }
});

app.patch('/api/admin/users/:id/role', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const targetId = Number(req.params.id);
    const { role } = req.body || {};
    if (!['visitor', 'developer', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Nível de acesso inválido.' });
    }

    const [updated] = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, targetId))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Utilizador não encontrado.' });
    }

    await logActivity(req.dbUser!.name, `Alterou papel para ${role}`, updated.name, 'user');
    res.json({ user: updated });
  } catch (err) {
    console.error('Admin role update error:', err);
    res.status(500).json({ error: 'Erro ao atualizar permissões.' });
  }
});

app.patch('/api/admin/applications/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const appId = Number(req.params.id);
    const { status, adminNotes, interviewDate, practicalTestTask } = req.body || {};

    if (!['pending', 'interview', 'practical_test', 'approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Estado de candidatura inválido.' });
    }

    const [updatedApp] = await db
      .update(developerApplications)
      .set({
        status,
        adminNotes: typeof adminNotes === 'string' ? adminNotes : undefined,
        interviewDate: typeof interviewDate === 'string' ? interviewDate : undefined,
        practicalTestTask:
          typeof practicalTestTask === 'string' ? practicalTestTask : undefined,
        reviewedBy: req.dbUser!.id,
        updatedAt: new Date(),
      })
      .where(eq(developerApplications.id, appId))
      .returning();

    if (!updatedApp) {
      return res.status(404).json({ error: 'Candidatura não encontrada.' });
    }

    if (status === 'approved') {
      // Promote matching user account to 'developer'
      if (updatedApp.userId) {
        await db
          .update(users)
          .set({
            role: 'developer',
            specialization: updatedApp.specialization,
            education: updatedApp.education,
            experience: updatedApp.experience,
            location: updatedApp.location,
            skills: updatedApp.skills,
          })
          .where(and(eq(users.id, updatedApp.userId), eq(users.role, 'visitor')));
      } else {
        await db
          .update(users)
          .set({
            role: 'developer',
            specialization: updatedApp.specialization,
            education: updatedApp.education,
            experience: updatedApp.experience,
            location: updatedApp.location,
            skills: updatedApp.skills,
          })
          .where(and(eq(users.email, updatedApp.email), eq(users.role, 'visitor')));
      }
    }

    await logActivity(
      req.dbUser!.name,
      `Atualizou candidatura (${status})`,
      updatedApp.fullName,
      'application'
    );

    res.json({ application: updatedApp });
  } catch (err) {
    console.error('Admin application update error:', err);
    res.status(500).json({ error: 'Erro ao atualizar candidatura.' });
  }
});

app.patch('/api/admin/consultations/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { status, adminNotes } = req.body || {};
    if (!['new', 'in_review', 'proposal_sent', 'completed'].includes(status)) {
      return res.status(400).json({ error: 'Estado de consultoria inválido.' });
    }

    const [updated] = await db
      .update(consultationRequests)
      .set({
        status,
        adminNotes: typeof adminNotes === 'string' ? adminNotes : undefined,
      })
      .where(eq(consultationRequests.id, id))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: 'Pedido não encontrado.' });
    }

    await logActivity(
      req.dbUser!.name,
      `Atualizou consultoria (${status})`,
      updated.clientName,
      'consultation'
    );

    res.json({ consultation: updated });
  } catch (err) {
    console.error('Admin consultation update error:', err);
    res.status(500).json({ error: 'Erro ao atualizar pedido de consultoria.' });
  }
});

app.put('/api/admin/settings', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const entries = Object.entries(req.body || {}).filter(
      ([k, v]) => typeof k === 'string' && typeof v === 'string'
    ) as [string, string][];

    for (const [key, value] of entries) {
      await db
        .insert(platformSettings)
        .values({ key, value, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: platformSettings.key,
          set: { value, updatedAt: new Date() },
        });
    }

    await logActivity(req.dbUser!.name, 'Atualizou configurações gerais', 'KU TIVA', 'user');
    res.json({ updated: true });
  } catch (err) {
    console.error('Admin settings error:', err);
    res.status(500).json({ error: 'Erro ao guardar configurações.' });
  }
});

// ============================================================================
// AI QUICK CONSULTING ASSISTANT (SERVER-SIDE GEMINI API)
// ============================================================================
app.post('/api/ai/consult', async (req, res) => {
  try {
    await ensureSeeded();
    const { messages, departmentSlug } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Envie pelo menos uma pergunta.' });
    }

    const cleanMessages = messages
      .filter(
        (m): m is { role: 'user' | 'model'; text: string } =>
          m &&
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-12);

    if (cleanMessages.length === 0) {
      return res.status(400).json({ error: 'Mensagem inválida.' });
    }

    const depts = await db.select().from(departments).orderBy(departments.id);
    const deptSummary = depts
      .map((d) => `- ${d.name} (slug: ${d.slug}): ${d.description}`)
      .join('\n');

    const selectedDept = departmentSlug
      ? depts.find((d) => d.slug === departmentSlug)
      : null;

    const systemInstruction = `És o Consultor Técnico Rápido da plataforma KU TIVA ("Ideias que se encontram. Competências que se unem."), uma agência multidisciplinar moçambicana dedicada a projetos, inovação, tecnologia, investigação científica, engenharia, agricultura, meio ambiente e consultoria.

Departamentos ativos na KU TIVA:
${deptSummary}
${selectedDept ? `\nContexto atual selecionado pelo utilizador: ${selectedDept.name}.` : ''}

Regras de resposta:
1. Responde sempre em português claro, profissional, objetivo e prestável, adaptado ao contexto de Moçambique quando relevante.
2. Responde diretamente à dúvida do utilizador (seja sobre tecnologia, agricultura, florestas, SIG, engenharia civil, investigação científica, custos orientativos/escopo ou funcionamento da plataforma KU TIVA).
3. Indica qual ou quais departamentos da KU TIVA melhor se adequam ao caso, e sugere 2 a 3 próximos passos práticos.
4. Mantém as respostas concisas (idealmente entre 80 e 220 palavras, bem estruturadas em parágrafos curtos ou pontos simples), sem inventar projetos reais nem estatísticas falsas.
5. Quando o utilizador quiser avançar para um orçamento formal ou equipa dedicada, orienta-o a usar o formulário oficial em "Solicitar Consultoria".`;

    const ai = getGeminiClient();
    const contents = cleanMessages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text.trim() }],
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const replyText = response.text?.trim();
    if (!replyText) {
      return res.status(502).json({ error: 'Não foi possível gerar resposta neste momento.' });
    }

    res.json({ reply: replyText });
  } catch (err: any) {
    console.error('AI consult error:', err?.status, err?.message || err);
    const msg = String(err?.message || '');
    if (
      msg.includes('GEMINI_API_KEY') ||
      msg.includes('API_KEY_INVALID') ||
      err?.status === 400 ||
      err?.status === 403
    ) {
      return res.status(503).json({
        error:
          'Serviço de IA indisponível. Verifique se a chave GEMINI_API_KEY está configurada nas definições do projeto (Settings > Secrets).',
      });
    }
    if (err?.status === 404) {
      return res.status(502).json({
        error: 'Modelo de IA temporariamente indisponível para esta solicitação.',
      });
    }
    if (err?.status === 429) {
      return res.status(429).json({
        error: 'Limite temporário de pedidos atingido. Tente novamente dentro de instantes.',
      });
    }
    res.status(500).json({ error: 'Erro ao consultar o assistente de IA.' });
  }
});

// ============================================================================
// SERVER STARTUP (VITE MIDDLEWARE IN DEV / STATIC DIST IN PROD)
// ============================================================================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KU TIVA server running on http://localhost:${PORT}`);
  });
}

startServer();
