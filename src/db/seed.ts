import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  activityLogs,
  departments,
  platformSettings,
  projectMedia,
  projects,
  users,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;
let seeded = false;

export async function ensureSeeded(): Promise<void> {
  if (seeded) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const existingDepts = await db.select({ value: count() }).from(departments);
      if ((existingDepts[0]?.value ?? 0) === 0) {
        const insertedDepts = await db
          .insert(departments)
          .values([
            {
              slug: 'florestal-meio-ambiente',
              name: 'Engenharia Florestal e Meio Ambiente',
              shortName: 'Floresta & Ambiente',
              description:
                'Gestão sustentável de ecossistemas florestais, monitorização ambiental, reflorestamento estratégico e prevenção de incêndios em biomas moçambicanos.',
              iconName: 'Trees',
              accentColor: '#A3F45B',
              coverTheme: 'forest',
            },
            {
              slug: 'agricultura-desenvolvimento-rural',
              name: 'Agricultura e Desenvolvimento Rural',
              shortName: 'Agricultura',
              description:
                'Agricultura de precisão, sistemas de irrigação inteligente, cadeias de valor rurais e resiliência climática para pequenos e médios produtores.',
              iconName: 'Sprout',
              accentColor: '#62C94B',
              coverTheme: 'agriculture',
            },
            {
              slug: 'tecnologia-programacao',
              name: 'Tecnologia e Programação',
              shortName: 'Tecnologia',
              description:
                'Arquitetura de software, inteligência artificial aplicada, sistemas IoT, plataformas digitais escaláveis e automação industrial.',
              iconName: 'Code2',
              accentColor: '#A3F45B',
              coverTheme: 'tech',
            },
            {
              slug: 'geotecnologias-sig',
              name: 'Geotecnologias e SIG',
              shortName: 'Geotecnologias & SIG',
              description:
                'Cartografia digital, teledeteção por satélite e drones, cadastro territorial, análise espacial e modelação geoespacial.',
              iconName: 'MapPin',
              accentColor: '#62C94B',
              coverTheme: 'gis',
            },
            {
              slug: 'engenharia-construcao',
              name: 'Engenharia e Construção',
              shortName: 'Engenharia',
              description:
                'Infraestruturas resilientes, engenharia civil e estrutural, energia renovável, urbanismo sustentável e fiscalização técnica de obras.',
              iconName: 'Compass',
              accentColor: '#A3F45B',
              coverTheme: 'engineering',
            },
            {
              slug: 'ciencia-investigacao',
              name: 'Ciência e Investigação',
              shortName: 'Ciência',
              description:
                'Investigação científica aplicada, biotecnologia, análises laboratoriais, biodiversidade e publicação de conhecimento técnico rigoroso.',
              iconName: 'FlaskConical',
              accentColor: '#62C94B',
              coverTheme: 'science',
            },
            {
              slug: 'consultoria-analise-dados',
              name: 'Consultoria e Análise de Dados',
              shortName: 'Consultoria & Dados',
              description:
                'Estratégia empresarial, ciência de dados, avaliação de impacto ambiental e socioeconómico e assessoria para instituições públicas e privadas.',
              iconName: 'BarChart3',
              accentColor: '#A3F45B',
              coverTheme: 'consulting',
            },
          ])
          .onConflictDoNothing()
          .returning();

        const deptMap = new Map(insertedDepts.map((d) => [d.slug, d.id]));

        // Seed clearly labeled demonstration developer profiles (isDemo: true)
        const existingUsers = await db.select({ value: count() }).from(users);
        if ((existingUsers[0]?.value ?? 0) === 0) {
          const demoDevelopers = await db
            .insert(users)
            .values([
              {
                uid: 'demo-dev-nilton',
                email: 'exemplo.nilton@kutiva.mz',
                name: 'Nilton Carlos Zacarias',
                slug: 'nilton-zacarias-exemplo',
                role: 'developer',
                bio: 'Perfil demonstrativo. Especialista em monitorização florestal por satélite, modelos preditivos de risco de queimadas e gestão de ecossistemas tropicais em Moçambique.',
                specialization: 'Engenharia Florestal e Teledeteção',
                departmentSlug: 'florestal-meio-ambiente',
                skills: ['SIG & Deteção Remota', 'Python Geoespacial', 'Inventário Florestal', 'Google Earth Engine'],
                education: 'Licenciatura em Engenharia Florestal — Universidade Eduardo Mondlane',
                experience: '7 anos em projetos de conservação no Corredor da Beira e Reserva do Niassa.',
                location: 'Maputo, Moçambique',
                phone: '+258 84 000 0101',
                linkedin: 'https://linkedin.com',
                isDemo: true,
              },
              {
                uid: 'demo-dev-joao',
                email: 'exemplo.joao@kutiva.mz',
                name: 'João Manuel Chibanga',
                slug: 'joao-chibanga-exemplo',
                role: 'developer',
                bio: 'Perfil demonstrativo. Engenheiro agrónomo focado em sensores de humidade do solo, irrigação solar automatizada e produtividade agrícola no Vale do Limpopo.',
                specialization: 'Agronomia Digital e Irrigação Inteligente',
                departmentSlug: 'agricultura-desenvolvimento-rural',
                skills: ['Agricultura de Precisão', 'Sensores IoT', 'Gestão Hídrica', 'Extensão Rural'],
                education: 'Mestrado em Desenvolvimento Agrário — UEM / ISPM',
                experience: '6 anos a liderar projetos piloto de agricultura resiliente em Gaza e Manica.',
                location: 'Chimoio, Moçambique',
                phone: '+258 84 000 0102',
                linkedin: 'https://linkedin.com',
                isDemo: true,
              },
              {
                uid: 'demo-dev-carlos',
                email: 'exemplo.carlos@kutiva.mz',
                name: 'Carlos Alberto Nhongo',
                slug: 'carlos-nhongo-exemplo',
                role: 'developer',
                bio: 'Perfil demonstrativo. Arquiteto de sistemas distribuídos, inteligência artificial aplicada e plataformas de dados para infraestruturas críticas em África Austral.',
                specialization: 'Arquitetura de Software e IA Aplicada',
                departmentSlug: 'tecnologia-programacao',
                skills: ['TypeScript', 'Python', 'PostgreSQL', 'Visão Computacional', 'Edge IoT'],
                education: 'Licenciatura em Engenharia Informática — ISUTC Maputo',
                experience: '8 anos no desenvolvimento de plataformas digitais e sistemas de telemetria.',
                location: 'Maputo, Moçambique',
                phone: '+258 84 000 0103',
                github: 'https://github.com',
                linkedin: 'https://linkedin.com',
                isDemo: true,
              },
              {
                uid: 'demo-dev-amalia',
                email: 'exemplo.amalia@kutiva.mz',
                name: 'Amélia Sebastião Mondlane',
                slug: 'amelia-mondlane-exemplo',
                role: 'developer',
                bio: 'Perfil demonstrativo. Engenheira civil e consultora em análises geoespaciais aplicadas a infraestruturas costeiras resilientes e planeamento urbano.',
                specialization: 'Engenharia Civil Resiliente e Análise SIG',
                departmentSlug: 'engenharia-construcao',
                skills: ['Modelação Hidrológica', 'QGIS', 'BIM & Estruturas', 'Análise de Risco Climático'],
                education: 'Mestrado em Engenharia Civil e Hidráulica',
                experience: '5 anos em projetos de drenagem urbana e infraestruturas costeiras na Beira.',
                location: 'Beira, Moçambique',
                phone: '+258 84 000 0104',
                linkedin: 'https://linkedin.com',
                isDemo: true,
              },
            ])
            .onConflictDoNothing()
            .returning();

          const userMap = new Map(demoDevelopers.map((u) => [u.uid, u.id]));

          const existingProjects = await db.select({ value: count() }).from(projects);
          if ((existingProjects[0]?.value ?? 0) === 0 && deptMap.size > 0 && userMap.size > 0) {
            const sampleProjects = [
              {
                slug: 'fireguard-sentinel-previsao-incendios-exemplo',
                title: 'FireGuard Sentinel: Monitorização e Previsão de Incêndios Florestais',
                summary:
                  'Projeto demonstrativo de sistema integrado de alerta precoce combinando índices espectrais de satélite, sensores térmicos e modelação meteorológica para reservas florestais.',
                description:
                  'Este projeto demonstrativo ilustra como a KU TIVA integra Engenharia Florestal, Geotecnologias e Inteligência Artificial para reduzir o tempo de deteção de focos de calor em zonas florestais vulneráveis em Moçambique.',
                departmentId: deptMap.get('florestal-meio-ambiente')!,
                authorId: userMap.get('demo-dev-nilton')!,
                collaborators: ['Carlos Alberto Nhongo', 'Amélia Sebastião Mondlane'],
                objectives:
                  'Mapear corredores críticos de propagação de fogo, gerar alertas georreferenciados em tempo quase real e apoiar brigadas comunitárias de prevenção.',
                methodology:
                  'Cruzamento de séries temporais Sentinel-2 e MODIS com dados de humidade relativa, velocidade do vento e densidade de biomassa combustível.',
                tools: ['Google Earth Engine', 'QGIS', 'Python', 'Sentinel-2', 'PostgreSQL/PostGIS'],
                results:
                  'Exemplo técnico: protótipo validado em área piloto simulada com geração automatizada de boletins de risco diários e cartografia de aceiros prioritários.',
                status: 'Investigação',
                coverTheme: 'forest',
                viewsCount: 0,
                featured: true,
                isDemo: true,
                pages: [
                  {
                    heading: '1. Enquadramento e Área Piloto (Exemplo)',
                    body: 'As florestas de miombo enfrentam pressão sazonal elevada entre agosto e novembro. Este dossiê demonstrativo detalha a arquitetura de monitorização contínua para apoio à decisão territorial.',
                    metrics: ['Cobertura: Blocos florestais de referência', 'Frequência orbital: 5 dias (Sentinel-2)', 'Formato: Visualização Online Protegida'],
                  },
                  {
                    heading: '2. Pipeline de Índices Espectrais',
                    body: 'Cálculo automatizado dos índices NDVI e NBR para identificar stress hídrico na vegetação antes da ocorrência de ignições, priorizando patrulhas preventivas.',
                    metrics: ['Índices: NDVI, NDWI, dNBR', 'Resolução espacial: 10m a 20m'],
                  },
                ],
              },
              {
                slug: 'agricultura-inteligente-sensoriamento-limpopo-exemplo',
                title: 'Sistema de Irrigação Inteligente e Sensoriamento Rural',
                summary:
                  'Projeto demonstrativo de agricultura de precisão utilizando estações meteorológicas compactas e mapeamento multiespectral para otimizar o uso de água.',
                description:
                  'Exemplo multidisciplinar desenvolvido para demonstrar soluções de baixa manutenção energética adaptadas a associações agrícolas rurais.',
                departmentId: deptMap.get('agricultura-desenvolvimento-rural')!,
                authorId: userMap.get('demo-dev-joao')!,
                collaborators: ['Carlos Alberto Nhongo'],
                objectives:
                  'Reduzir o desperdício hídrico na rega por gravidade e gotejamento, fornecendo recomendações práticas baseadas na humidade efetiva do solo.',
                methodology:
                  'Instalação de nós sensores alimentados a energia solar conectados via LoRaWAN a um painel central de análise agronómica.',
                tools: ['LoRaWAN', 'Sensores Capacitivos', 'Drone Multiespectral', 'TypeScript'],
                results:
                  'Exemplo técnico: arquitetura de referência completa para cooperativas hortícolas com calendário dinâmico de rega.',
                status: 'Em Curso',
                coverTheme: 'agriculture',
                viewsCount: 0,
                featured: true,
                isDemo: true,
                pages: [
                  {
                    heading: '1. Arquitetura Hídrica e Energia Solar (Exemplo)',
                    body: 'O sistema combina bombagem fotovoltaica com válvulas acionadas por limiares de tensão matricial do solo, evitando excesso de lixiviação de nutrientes.',
                    metrics: ['Autonomia: Painel 120W + LiFePO4', 'Comunicação: LoRaWAN até 8 km'],
                  },
                ],
              },
              {
                slug: 'plataforma-telemetria-industrial-kutiva-exemplo',
                title: 'Arquitetura Digital para Infraestruturas e Telemetria Distribuída',
                summary:
                  'Projeto demonstrativo de engenharia de software orientada a dispositivos de campo, monitorização energética e análise de séries temporais.',
                description:
                  'Modelo demonstrativo de plataforma web e API resiliente concebida para operar em redes com largura de banda intermitente.',
                departmentId: deptMap.get('tecnologia-programacao')!,
                authorId: userMap.get('demo-dev-carlos')!,
                collaborators: ['Nilton Carlos Zacarias'],
                objectives:
                  'Assegurar recolha fiável de telemetria em zonas remotas com armazenamento local temporário e sincronização encriptada.',
                methodology:
                  'Desenvolvimento modular em TypeScript e PostgreSQL com filas assíncronas e painéis analíticos acessíveis em dispositivos móveis.',
                tools: ['TypeScript', 'React', 'PostgreSQL', 'Node.js', 'MQTT'],
                results:
                  'Exemplo técnico: especificação funcional e protótipo de visualização contínua de ativos distribuídos.',
                status: 'Implementado',
                coverTheme: 'tech',
                viewsCount: 0,
                featured: true,
                isDemo: true,
                pages: [
                  {
                    heading: '1. Topologia de Rede e Tolerância a Falhas (Exemplo)',
                    body: 'Cada gateway de campo armazena leituras em buffer circular criptografado e sincroniza em lotes comprimidos assim que deteta conectividade GSM/LTE.',
                  },
                ],
              },
              {
                slug: 'mapeamento-sig-drenagem-costeira-exemplo',
                title: 'Modelação Geoespacial para Drenagem Urbana e Resiliência Costeira',
                summary:
                  'Projeto demonstrativo de SIG e hidrologia aplicada para planeamento de canais de drenagem e mitigação de cheias urbanas.',
                description:
                  'Estudo técnico demonstrativo que articula Levantamento Topográfico por Drone (RTK) com simulações hidráulicas para municípios costeiros.',
                departmentId: deptMap.get('geotecnologias-sig')!,
                authorId: userMap.get('demo-dev-amalia')!,
                collaborators: ['Nilton Carlos Zacarias'],
                objectives:
                  'Identificar pontos críticos de acumulação pluvial e dimensionar bacias de retenção com base em modelos digitais de elevação de alta precisão.',
                methodology:
                  'Aerofotogrametria RTK, geração de ortomosaicos, extração de curvas de nível e modelação de escoamento superficial.',
                tools: ['QGIS', 'HEC-RAS', 'Drone RTK', 'PostGIS'],
                results:
                  'Exemplo técnico: mapa de suscetibilidade a inundações e caderno de especificações de drenagem sustentável.',
                status: 'Concluído',
                coverTheme: 'gis',
                viewsCount: 0,
                featured: false,
                isDemo: true,
                pages: [
                  {
                    heading: '1. Modelo Digital de Terreno (Exemplo)',
                    body: 'A resolução centimétrica gerada por fotogrametria permite identificar micro-depressões urbanas frequentemente omitidas em cartas convencionais.',
                  },
                ],
              },
              {
                slug: 'habitacao-modular-sustentavel-engenharia-exemplo',
                title: 'Engenharia de Módulos Construtivos Bioclimáticos Locais',
                summary:
                  'Projeto demonstrativo de engenharia civil focado em blocos solo-cimento estabilizados e ventilação passiva para climas tropicais.',
                description:
                  'Proposta técnica demonstrativa para edifícios escolares e centros comunitários com baixo impacto carbónico e elevada durabilidade estrutural.',
                departmentId: deptMap.get('engenharia-construcao')!,
                authorId: userMap.get('demo-dev-amalia')!,
                collaborators: ['João Manuel Chibanga'],
                objectives:
                  'Reduzir a temperatura interior passiva através de geometria de sombreamento e materiais produzidos localmente.',
                methodology:
                  'Ensaios de resistência à compressão de misturas locais, simulação térmica e detalhamento estrutural modular.',
                tools: ['AutoCAD', 'BIM', 'Análise Térmica', 'Ensaios Geotécnicos'],
                results:
                  'Exemplo técnico: caderno construtivo demonstrativo para módulos comunitários de rápida montagem.',
                status: 'Investigação',
                coverTheme: 'engineering',
                viewsCount: 0,
                featured: false,
                isDemo: true,
                pages: [
                  {
                    heading: '1. Desempenho Térmico e Materiais (Exemplo)',
                    body: 'A combinação de cobertura ventilada dupla e blocos de terra comprimida reduz picos de calor interior sem dependência de climatização mecânica.',
                  },
                ],
              },
              {
                slug: 'bioprospeccao-analise-qualidade-aguas-exemplo',
                title: 'Protocolo Científico de Monitorização da Qualidade Hídrica em Bacias',
                summary:
                  'Projeto demonstrativo de investigação científica combinando parâmetros físico-químicos laboratoriais e bioindicadores aquáticos.',
                description:
                  'Guia metodológico demonstrativo para avaliação periódica de bacias hidrográficas sujeitas a pressão agrícola e urbana.',
                departmentId: deptMap.get('ciencia-investigacao')!,
                authorId: userMap.get('demo-dev-nilton')!,
                collaborators: ['João Manuel Chibanga'],
                objectives:
                  'Estabelecer séries de base para turbidez, oxigénio dissolvido, nitratos e biodiversidade bentónica.',
                methodology:
                  'Amostragem estratificada sazonal, espectrofotometria de campo e análise estatística multivariada.',
                tools: ['R Studio', 'Espectrofotómetro Portátil', 'Sondas Multiparamétricas'],
                results:
                  'Exemplo técnico: matriz de indicadores científicos para relatórios ambientais anuais.',
                status: 'Concluído',
                coverTheme: 'science',
                viewsCount: 0,
                featured: false,
                isDemo: true,
                pages: [
                  {
                    heading: '1. Parâmetros Analíticos (Exemplo)',
                    body: 'O protocolo padroniza calibração em campo e cadeia de custódia digital das amostras até ao laboratório.',
                  },
                ],
              },
            ];

            for (const proj of sampleProjects) {
              const [insertedProj] = await db
                .insert(projects)
                .values({
                  slug: proj.slug,
                  title: proj.title,
                  summary: proj.summary,
                  description: proj.description,
                  departmentId: proj.departmentId,
                  authorId: proj.authorId,
                  collaborators: proj.collaborators,
                  objectives: proj.objectives,
                  methodology: proj.methodology,
                  tools: proj.tools,
                  results: proj.results,
                  status: proj.status,
                  coverTheme: proj.coverTheme,
                  viewsCount: proj.viewsCount,
                  featured: proj.featured,
                  isDemo: proj.isDemo,
                })
                .onConflictDoNothing()
                .returning();

              if (insertedProj) {
                await db.insert(projectMedia).values({
                  projectId: insertedProj.id,
                  title: 'Dossiê Técnico Interativo (Exemplo)',
                  mediaType: 'document_pages',
                  contentPages: proj.pages,
                  sortOrder: 0,
                });
              }
            }
          }
        }

        // Initial platform settings
        await db
          .insert(platformSettings)
          .values([
            { key: 'agency_name', value: 'KU TIVA' },
            { key: 'agency_slogan', value: 'Ideias que se encontram. Competências que se unem.' },
            { key: 'contact_email', value: 'contacto@kutiva.mz' },
            { key: 'contact_phone', value: '+258 84 000 0000' },
            { key: 'headquarters', value: 'Maputo, Moçambique' },
            { key: 'applications_open', value: 'true' },
          ])
          .onConflictDoNothing();

        await db.insert(activityLogs).values({
          actorName: 'Sistema KU TIVA',
          action: 'Inicializou',
          target: 'Estrutura base de departamentos e exemplos demonstrativos',
          category: 'project',
        });
      }

      seeded = true;
    } catch (err) {
      seedPromise = null;
      throw err;
    }
  })();

  return seedPromise;
}
