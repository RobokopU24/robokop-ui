import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();

interface Citation {
  citingPaper: {
    paperId?: string;
    externalIds: object;
    url: string;
    title: string;
    authors: object[];
    year: number;
    venue: string;
  };
}

export async function getPaperID(doi: string) {
  const response = await axios.get(
    `https://api.semanticscholar.org/graph/v1/paper/${doi}?fields=paperId,title`,
  );
  return response.data.paperId;
}

export async function getAllCitations(paperId: string) {
  const citations = await axios.get(
    `https://api.semanticscholar.org/graph/v1/paper/${paperId}/citations?fields=citingPaper.title,citingPaper.authors,citingPaper.year,citingPaper.venue,citingPaper.externalIds,citingPaper.url`,
  );
  const validCitationList = citations.data.data.map((citation: Citation) => citation.citingPaper);
  return validCitationList;
}

export async function cacheCitations() {
  try {
    const DOIs = ['DOI:10.1021/acs.jcim.9b00683', 'DOI:10.1093/bioinformatics/btz604'];
    const paperIds = await Promise.all(DOIs.map(getPaperID));
    const allCitations = (await Promise.all(paperIds.map(getAllCitations)))
      .flat()
      .sort((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity));
    const uniqueCitationsMap: Record<string, Citation['citingPaper']> = {};
    allCitations.forEach((citation) => {
      uniqueCitationsMap[citation.paperId] = citation;
    });
    const uniqueCitations = Object.values(uniqueCitationsMap);
    const deleteAllCitations = await prisma.citation.deleteMany({});
    const createCitations = await prisma.citation.createMany({ data: uniqueCitations });
    const cacheEntry = await prisma.citationCache.findUnique({ where: { id: 1 } });
    if (!cacheEntry) {
      await prisma.citationCache.create({
        data: {
          id: 1,
          lastCachedAt: new Date(),
          source: 'Semantic Scholar',
          recordCount: uniqueCitations.length,
        },
      });
    } else {
      await prisma.citationCache.update({
        where: { id: 1 },
        data: { lastCachedAt: new Date(), recordCount: uniqueCitations.length },
      });
    }
    return {
      deleted: deleteAllCitations.count,
      created: createCitations.count,
      citations: uniqueCitations,
    };
  } catch (err) {
    console.error('Error caching citations:', err);
    throw new Error('Failed to cache citations');
  }
}

export async function getLastCacheDate() {
  const cacheEntry = (await prisma.citationCache.findUnique({ where: { id: 1 } })) || null;
  return cacheEntry?.lastCachedAt;
}

export async function getCachedCitations() {
  const citations = await prisma.citation.findMany({ orderBy: { year: 'desc' } });
  return citations;
}
