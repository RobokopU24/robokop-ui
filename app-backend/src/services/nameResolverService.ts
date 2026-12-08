import axios from 'axios';

export interface NameResolverHit {
  name: string;
  ids: string[];
  categories: string[];
  taxa: string[];
}

interface RawLookupHit {
  curie?: string;
  id?: string;
  label?: string;
  name?: string;
  types?: string[];
  categories?: string[];
  taxa?: string[];
}

function asHit(raw: RawLookupHit): NameResolverHit | null {
  const curie = raw.curie || raw.id;
  const name = raw.label || raw.name;
  if (!curie || !name) return null;
  return {
    name,
    ids: [curie],
    categories: Array.isArray(raw.types)
      ? raw.types
      : Array.isArray(raw.categories)
        ? raw.categories
        : [],
    taxa: Array.isArray(raw.taxa) ? raw.taxa : [],
  };
}

export async function lookupEntities(
  mention: string,
  biolinkType?: string,
  limit = 15,
): Promise<NameResolverHit[]> {
  const response = await axios.get(`${process.env.NAME_RESOLVER}/lookup`, {
    params: {
      string: mention,
      biolink_type: biolinkType && biolinkType !== 'biolink:NamedThing' ? biolinkType : undefined,
      limit,
      autocomplete: true,
    },
    timeout: 15000,
  });

  if (!Array.isArray(response.data)) return [];
  return response.data.map(asHit).filter((hit): hit is NameResolverHit => Boolean(hit));
}
