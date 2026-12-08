import axios from 'axios';
import { Prisma } from '@prisma/client';
import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

type GitHubRelease = {
  id: number;
  tag_name: string;
  node_id?: string;
  name?: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  immutable?: boolean;
  target_commitish?: string;
  html_url?: string;
  url?: string;
  assets_url?: string;
  upload_url?: string;
  tarball_url?: string;
  zipball_url?: string;
  author?: Prisma.InputJsonValue;
  assets?: Prisma.InputJsonValue;
  mentions_count?: number;
  created_at?: string;
  updated_at?: string;
  published_at?: string;
};

export const generatePastReleases = async (): Promise<Prisma.releasesCreateManyInput[]> => {
  const frontendRepo = 'RobokopU24/robokop-ui';
  const apiUrl = `https://api.github.com/repos/${frontendRepo}/releases`;

  try {
    const response = await axios.get<GitHubRelease[]>(apiUrl);
    return response.data.map((r) => ({
      id: r.id,
      tagName: r.tag_name,
      nodeId: r.node_id,
      name: r.name,
      body: r.body,
      draft: r.draft ?? false,
      prerelease: r.prerelease ?? false,
      immutable: r.immutable,
      targetCommitish: r.target_commitish,
      htmlUrl: r.html_url,
      url: r.url,
      assetsUrl: r.assets_url,
      uploadUrl: r.upload_url,
      tarballUrl: r.tarball_url,
      zipballUrl: r.zipball_url,
      author: r.author,
      assets: r.assets,
      mentionsCount: r.mentions_count,
      createdAt: r.created_at ? new Date(r.created_at) : null,
      updatedAt: r.updated_at ? new Date(r.updated_at) : null,
      publishedAt: r.published_at ? new Date(r.published_at) : null,
    }));
  } catch (error) {
    console.error('Error fetching releases from GitHub:', error);
    return [];
  }
};

export const getReleases = async () => {
  return prisma.releases.findMany({
    orderBy: { publishedAt: 'desc' },
  });
};

export const saveRelease = async (releaseData: Prisma.releasesCreateInput) => {
  return prisma.releases.create({ data: releaseData });
};

export const createRelease = async (data: { name: string; tagName: string; body: string }) => {
  return prisma.releases.create({
    data: {
      tagName: data.tagName,
      name: data.name,
      body: data.body,
      publishedAt: new Date(),
    },
  });
};

export const updateRelease = async (
  id: number,
  data: { name?: string; tagName?: string; body?: string },
) => {
  return prisma.releases.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.tagName !== undefined && { tagName: data.tagName }),
      ...(data.body !== undefined && { body: data.body }),
    },
  });
};

export const deleteRelease = async (id: number) => {
  return prisma.releases.delete({ where: { id } });
};
